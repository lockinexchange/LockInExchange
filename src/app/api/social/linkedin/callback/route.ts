import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { upsertSocialConnection } from '@/lib/social/connections-store';
import { BRAND } from '@/lib/brand/config';

const DEFAULT_BABBAL_ORG_URN = 'urn:li:organization:144218551';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const errParam = sp.get('error_description') || sp.get('error');
  if (errParam) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(`LinkedIn OAuth: ${errParam}`)}`
    );
  }

  const code = sp.get('code');
  const state = sp.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_linkedin_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'Invalid or expired LinkedIn OAuth state. Please try connecting again.'
      )}`
    );
  }

  const isOrgApp = state.startsWith('org:');
  const clientId =
    (isOrgApp ? process.env.LINKEDIN_ORG_CLIENT_ID?.trim() : null) ||
    process.env.LINKEDIN_CLIENT_ID?.trim() ||
    '';
  const clientSecret =
    (isOrgApp ? process.env.LINKEDIN_ORG_CLIENT_SECRET?.trim() : null) ||
    process.env.LINKEDIN_CLIENT_SECRET?.trim() ||
    '';
  const redirectUri = `${BRAND.url}/api/social/linkedin/callback`;
  const session = await getServerAdminSession();
  if (!session || !hasPermission(session.roles, 'social:manage')) {
    return NextResponse.json({ error: 'Unauthorized or missing social:manage permission.' }, { status: 401 });
  }

  try {
    // 1. Exchange authorization code for OAuth 2.0 access token
    const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_description || tokenData.error || 'LinkedIn token exchange failed.'
      );
    }

    const grantedScopes = typeof tokenData.scope === 'string'
      ? tokenData.scope.split(/[\s,]+/).filter(Boolean)
      : isOrgApp
        ? ['r_organization_social', 'w_organization_social', 'rw_organization_admin']
        : ['openid', 'profile', 'email', 'w_member_social'];

    const expiresAtIso = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
      : null;

    // 2. Company Page identity resolution when w_organization_social / rw_organization_admin is granted
    let orgUrn = DEFAULT_BABBAL_ORG_URN;
    let orgName = 'Babbal Exchange (Company Page)';
    let hasOrgPublish = grantedScopes.includes('w_organization_social');

    if (hasOrgPublish || isOrgApp) {
      const aclRes = await fetch(
        'https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED',
        {
          headers: {
            Authorization: `Bearer ${tokenData.access_token}`,
            'LinkedIn-Version': '202504',
            'X-Restli-Protocol-Version': '2.0.0',
          },
        }
      );
      if (aclRes.ok) {
        const aclData = await aclRes.json().catch(() => ({}));
        const elements = Array.isArray(aclData.elements) ? aclData.elements : [];
        const match =
          elements.find((e: { organization?: string }) => e.organization === DEFAULT_BABBAL_ORG_URN) ||
          elements[0];
        if (match?.organization) {
          orgUrn = match.organization;
          hasOrgPublish = true;
        }
      }
    }

    if (hasOrgPublish) {
      const orgNumericId = orgUrn.split(':').pop();
      if (orgNumericId) {
        const orgInfoRes = await fetch(
          `https://api.linkedin.com/rest/organizations/${encodeURIComponent(orgNumericId)}`,
          {
            headers: {
              Authorization: `Bearer ${tokenData.access_token}`,
              'LinkedIn-Version': '202504',
              'X-Restli-Protocol-Version': '2.0.0',
            },
          }
        );
        if (orgInfoRes.ok) {
          const orgInfo = await orgInfoRes.json().catch(() => ({}));
          if (orgInfo?.localizedName) {
            orgName = `${orgInfo.localizedName} (Company Page)`;
          }
        }
      }

      await upsertSocialConnection({
        platform: 'linkedin',
        displayName: 'LinkedIn Company Page',
        accountHandle: orgName,
        externalAccountId: orgUrn,
        externalPageId: orgUrn,
        rawAccessToken: tokenData.access_token,
        expiresAtIso,
        scopes: grantedScopes,
        connectedByUserId: session?.userId ?? null,
      });

      const res = NextResponse.redirect(
        `${BRAND.url}/admin?tab=social&meta_connected=${encodeURIComponent(
          `Connected LinkedIn Company Page (${orgName})! Ready to post as Babbal Exchange.`
        )}`
      );
      res.cookies.set('babbal_linkedin_oauth_state', '', { maxAge: 0, path: '/' });
      return res;
    }

    // 3. Fallback: Member profile identity (OpenID Connect) — note Company Page posting requires Community Management API
    const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json().catch(() => ({}));
    const memberSub = profile.sub as string | undefined;
    if (!memberSub) {
      throw new Error(
        'LinkedIn did not grant w_organization_social or return a member profile. Ensure Community Management API is approved.'
      );
    }

    const displayName = profile.name || 'Babbal Exchange LinkedIn';
    await upsertSocialConnection({
      platform: 'linkedin',
      displayName: 'LinkedIn (Personal Profile Only)',
      accountHandle: `${displayName} — awaiting Company Page API`,
      externalAccountId: `urn:li:person:${memberSub}`,
      externalPageId: DEFAULT_BABBAL_ORG_URN,
      rawAccessToken: tokenData.access_token,
      expiresAtIso,
      scopes: grantedScopes,
      connectedByUserId: session?.userId ?? null,
    });

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        `Connected as personal profile (${displayName}) ONLY. LinkedIn Company Page posting is paused until LINKEDIN_ORG_CLIENT_ID (Community Management API app) is connected.`
      )}`
    );
    res.cookies.set('babbal_linkedin_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        err instanceof Error ? err.message : 'LinkedIn connection failed.'
      )}`
    );
  }
}
