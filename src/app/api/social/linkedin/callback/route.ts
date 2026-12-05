import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { upsertSocialConnection } from '@/lib/social/connections-store';
import { BRAND } from '@/lib/brand/config';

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

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET?.trim() || '';
  const redirectUri = `${BRAND.url}/api/social/linkedin/callback`;
  const session = await getServerAdminSession();

  try {
    // 1. Exchange code for OAuth 2.0 access token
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

    // 2. Fetch member identity (OpenID Connect userinfo) to get author URN
    const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const profile = await profileRes.json().catch(() => ({}));
    const memberSub = profile.sub as string | undefined;
    if (!memberSub) {
      throw new Error('LinkedIn did not return member sub. Ensure "Sign In with LinkedIn using OpenID Connect" is enabled.');
    }

    const displayName = profile.name || 'Babbal Exchange LinkedIn';
    const expiresAtIso = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
      : null;

    await upsertSocialConnection({
      platform: 'linkedin',
      displayName: 'LinkedIn',
      accountHandle: displayName,
      externalAccountId: `urn:li:person:${memberSub}`,
      externalPageId: 'urn:li:organization:144218551',
      rawAccessToken: tokenData.access_token,
      expiresAtIso,
      scopes: ['openid', 'profile', 'email', 'w_member_social'],
      connectedByUserId: session?.userId ?? null,
    });

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_connected=${encodeURIComponent(
        `Connected LinkedIn (${displayName})! Ready to publish updates.`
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
