import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { BRAND } from '@/lib/brand/config';

/**
 * Initiates LinkedIn OAuth.
 * Supports Company Page mode via dedicated Community Management API app credentials
 * (`LINKEDIN_ORG_CLIENT_ID` / `LINKEDIN_ORG_CLIENT_SECRET`), or member fallback when explicitly requested.
 */
export async function GET(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.redirect(`${BRAND.url}/admin`);
  }

  const mode = req.nextUrl.searchParams.get('mode') === 'member' ? 'member' : 'org';
  const orgClientId = process.env.LINKEDIN_ORG_CLIENT_ID?.trim();
  const fallbackClientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  const clientId = mode === 'org' ? orgClientId || fallbackClientId : fallbackClientId;

  if (!clientId) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'LINKEDIN_ORG_CLIENT_ID (Community Management API app) or LINKEDIN_CLIENT_ID must be added in Vercel Environment Variables first.'
      )}`
    );
  }

  // Note: Community Management API apps use w_organization_social + rw_organization_admin;
  // Share on LinkedIn apps use openid profile email w_member_social.
  const useOrgScopes = mode === 'org' && Boolean(orgClientId);
  const scope = useOrgScopes
    ? 'r_organization_social w_organization_social rw_organization_admin'
    : 'openid profile email w_member_social';

  const nonce = crypto.randomBytes(24).toString('base64url');
  const state = `${useOrgScopes ? 'org' : 'member'}:${nonce}`;
  const redirectUri = `${BRAND.url}/api/social/linkedin/callback`;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope,
  });

  const res = NextResponse.redirect(
    `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`
  );
  res.cookies.set('babbal_linkedin_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  });
  return res;
}
