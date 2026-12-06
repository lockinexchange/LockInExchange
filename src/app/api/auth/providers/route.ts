import { NextResponse } from 'next/server';

/**
 * Returns which user authentication providers are genuinely enabled and ready.
 * Never exposes secrets; prevents showing broken OAuth buttons to visitors.
 */
export async function GET() {
  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const googleEnabled = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === 'true';
  const facebookEnabled = process.env.NEXT_PUBLIC_AUTH_FACEBOOK_ENABLED === 'true';

  return NextResponse.json({
    supabaseConfigured,
    email: supabaseConfigured,
    google: supabaseConfigured && googleEnabled,
    facebook: supabaseConfigured && facebookEnabled,
  });
}
