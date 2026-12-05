import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { buildMetaOAuthUrl, getMetaConfig } from '@/lib/social/meta';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.redirect(`${BRAND.url}/admin`);
  }

  const cfg = getMetaConfig();
  if (!cfg.isConfigured) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'META_APP_ID and META_APP_SECRET must be added in Vercel Environment Variables first.'
      )}`
    );
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const oauthUrl = buildMetaOAuthUrl(state);

  const res = NextResponse.redirect(oauthUrl);
  res.cookies.set('babbal_meta_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });
  return res;
}
