import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.redirect(`${BRAND.url}/admin`);
  }

  const clientId = process.env.LINKEDIN_CLIENT_ID?.trim();
  if (!clientId) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET must be added in Vercel Environment Variables first.'
      )}`
    );
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const redirectUri = `${BRAND.url}/api/social/linkedin/callback`;
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
    scope: 'openid profile email w_member_social',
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
