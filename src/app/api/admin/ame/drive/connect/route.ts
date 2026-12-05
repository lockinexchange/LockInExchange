import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { getGoogleDriveOAuthConfig } from '@/lib/ame/google-drive';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.redirect(`${BRAND.url}/admin`);
  }

  const cfg = getGoogleDriveOAuthConfig();
  if (!cfg.isConfigured) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=ame&meta_error=${encodeURIComponent(
        'Google OAuth Client ID/Secret not configured on server.'
      )}`
    );
  }

  const state = crypto.randomBytes(24).toString('base64url');
  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    access_type: 'offline',
    prompt: 'consent',
    include_granted_scopes: 'true',
    scope: 'https://www.googleapis.com/auth/drive',
    state,
  });

  const res = NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
  res.cookies.set('babbal_drive_oauth_state', state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10,
  });
  return res;
}
