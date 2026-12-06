import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { BRAND } from '@/lib/brand/config';

/**
 * Admin-only safe diagnostics for Babbal Exchange user authentication providers.
 * NEVER returns secrets, client secrets, or raw tokens.
 */
export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const supabaseRef = supabaseUrl.replace(/^https?:\/\//, '').split('.')[0] || 'unknown';
  const supabaseCallbackUri = supabaseUrl
    ? `${supabaseUrl.replace(/\/$/, '')}/auth/v1/callback`
    : 'Configure NEXT_PUBLIC_SUPABASE_URL first';

  const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === 'true';
  const facebookEnabled = process.env.NEXT_PUBLIC_AUTH_FACEBOOK_ENABLED === 'true';
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );

  return NextResponse.json({
    supabaseProjectRef: supabaseRef,
    productionSiteUrl: BRAND.url,
    appCallbackUri: `${BRAND.url}/auth/callback`,
    supabaseOAuthCallbackUri: supabaseCallbackUri,
    providers: [
      {
        id: 'email',
        name: 'Email & Password (Supabase Auth)',
        configured: supabaseConfigured,
        enabled: supabaseConfigured,
        emailVerificationConfigured: supabaseConfigured,
        passwordRecoveryConfigured: supabaseConfigured,
        scopes: 'Built-in email/password + PKCE recovery',
        statusNote: 'Live & operational for Sign Up, Sign In, Email Verification, and Password Reset.',
      },
      {
        id: 'google',
        name: 'Continue with Google (OAuth 2.0)',
        configured: googleEnabled,
        enabled: googleEnabled,
        scopes: 'openid email profile (minimal identity only — no Drive/Gmail)',
        requiredRedirectUri: `${BRAND.url}/api/auth/google/callback`,
        statusNote: googleEnabled
          ? 'Branded via babbalexchange.com OIDC -> Supabase signInWithIdToken (displays "Babbal Exchange" on Google consent screen, never supabase.co).'
          : 'Hidden from visitors until Google Client ID/Secret are configured and NEXT_PUBLIC_AUTH_GOOGLE_ENABLED=true is set in Vercel.',
      },
      {
        id: 'facebook',
        name: 'Continue with Facebook (Meta OAuth)',
        configured: facebookEnabled,
        enabled: facebookEnabled,
        scopes: 'email public_profile (separate from Meta Page publishing tokens)',
        requiredRedirectUri: supabaseCallbackUri,
        statusNote: facebookEnabled
          ? 'Enabled in Supabase Auth & visible in Sign-In modal.'
          : 'Hidden from visitors until Facebook Login is approved & enabled in Supabase Auth -> Providers -> Facebook and NEXT_PUBLIC_AUTH_FACEBOOK_ENABLED=true is set in Vercel.',
      },
    ],
  });
}
