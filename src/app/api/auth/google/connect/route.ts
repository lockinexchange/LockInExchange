import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { BRAND } from '@/lib/brand/config';
import { sanitizeAuthRedirectPath } from '@/lib/auth/redirect';

/**
 * Branded Google Sign-In initiation on babbalexchange.com so Google's OAuth consent
 * screen displays "Babbal Exchange" (babbalexchange.com) instead of a raw supabase.co ref.
 * Uses minimal identity scopes ONLY (openid email profile) with CSRF state + OIDC nonce.
 */
export async function GET(req: NextRequest) {
  const clientId = (process.env.GOOGLE_AUTH_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID || '').trim();
  if (!clientId) {
    return NextResponse.redirect(
      `${BRAND.url}/?auth_error=${encodeURIComponent('Google Sign-In is not configured on this server.')}`
    );
  }

  const { searchParams, origin } = new URL(req.url);
  const nextPath = sanitizeAuthRedirectPath(searchParams.get('next'));
  const baseOrigin = origin.includes('localhost') ? origin : BRAND.url;
  const redirectUri = `${baseOrigin}/api/auth/google/callback`;

  const state = crypto.randomBytes(24).toString('hex');
  const rawNonce = crypto.randomBytes(24).toString('hex');
  const hashedNonce = crypto.createHash('sha256').update(rawNonce).digest('hex');

  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('nonce', hashedNonce);
  authUrl.searchParams.set('prompt', 'select_account');

  const res = NextResponse.redirect(authUrl.toString());
  const cookieOpts = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  };
  res.cookies.set('babbal_g_state', state, cookieOpts);
  res.cookies.set('babbal_g_nonce', rawNonce, cookieOpts);
  res.cookies.set('babbal_g_next', nextPath, cookieOpts);
  return res;
}
