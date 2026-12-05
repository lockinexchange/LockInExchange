import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.redirect(`${BRAND.url}/admin`);
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY?.trim();
  if (!clientKey) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'TIKTOK_CLIENT_KEY is not configured in Vercel Environment Variables.'
      )}`
    );
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const redirectUri = `${BRAND.url}/api/social/tiktok/callback`;
  const params = new URLSearchParams({
    client_key: clientKey,
    scope: 'user.info.basic,video.publish,video.upload',
    response_type: 'code',
    redirect_uri: redirectUri,
    state,
  });

  const res = NextResponse.redirect(`https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`);
  res.cookies.set('babbal_tiktok_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  });
  return res;
}
