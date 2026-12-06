import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { BRAND } from '@/lib/brand/config';
import { sanitizeAuthRedirectPath } from '@/lib/auth/redirect';

/**
 * Branded Google Sign-In callback on babbalexchange.com.
 * Exchanges the Google authorization code for an OIDC id_token and mints a genuine
 * Supabase Auth session via signInWithIdToken (so Google never shows supabase.co).
 */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const baseOrigin = origin.includes('localhost') ? origin : BRAND.url;
  const code = searchParams.get('code');
  const returnedState = searchParams.get('state');
  const errorParam = searchParams.get('error');

  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_g_state')?.value;
  const rawNonce = cookieStore.get('babbal_g_nonce')?.value;
  const nextPath = sanitizeAuthRedirectPath(cookieStore.get('babbal_g_next')?.value);

  const clearTempCookies = (res: NextResponse) => {
    res.cookies.delete('babbal_g_state');
    res.cookies.delete('babbal_g_nonce');
    res.cookies.delete('babbal_g_next');
    return res;
  };

  if (errorParam) {
    return clearTempCookies(
      NextResponse.redirect(
        `${baseOrigin}/?auth_error=${encodeURIComponent('Google sign-in was cancelled.')}`
      )
    );
  }

  if (!code || !returnedState || !expectedState || returnedState !== expectedState) {
    return clearTempCookies(
      NextResponse.redirect(
        `${baseOrigin}/?auth_error=${encodeURIComponent('Sign-in session expired. Please try again.')}`
      )
    );
  }

  const clientId = (process.env.GOOGLE_AUTH_CLIENT_ID || process.env.YOUTUBE_CLIENT_ID || '').trim();
  const clientSecret = (
    process.env.GOOGLE_AUTH_CLIENT_SECRET ||
    process.env.YOUTUBE_CLIENT_SECRET ||
    ''
  ).trim();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!clientId || !clientSecret || !supabaseUrl || !supabaseAnon) {
    return clearTempCookies(
      NextResponse.redirect(
        `${baseOrigin}/?auth_error=${encodeURIComponent('Google Sign-In is not configured on the server.')}`
      )
    );
  }

  try {
    const redirectUri = `${baseOrigin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokenData.id_token) {
      return clearTempCookies(
        NextResponse.redirect(
          `${baseOrigin}/?auth_error=${encodeURIComponent('Could not verify Google account. Please try again.')}`
        )
      );
    }

    const redirectRes = NextResponse.redirect(`${baseOrigin}${nextPath}`);
    const supabase = createServerClient(supabaseUrl, supabaseAnon, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
          cookiesToSet.forEach(({ name, value, options }) => {
            redirectRes.cookies.set(name, value, options);
          });
        },
      },
    });

    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: tokenData.id_token,
      nonce: rawNonce,
    });

    if (error) {
      return clearTempCookies(
        NextResponse.redirect(
          `${baseOrigin}/?auth_error=${encodeURIComponent('Could not complete sign-in. Please try again.')}`
        )
      );
    }

    return clearTempCookies(redirectRes);
  } catch {
    return clearTempCookies(
      NextResponse.redirect(
        `${baseOrigin}/?auth_error=${encodeURIComponent('Unexpected error during Google sign-in.')}`
      )
    );
  }
}
