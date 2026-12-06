import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { sanitizeAuthRedirectPath } from '@/lib/auth/redirect';

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get('code');
  const nextPath = sanitizeAuthRedirectPath(searchParams.get('next'));
  const errorDesc = searchParams.get('error_description') || searchParams.get('error');

  if (errorDesc) {
    return NextResponse.redirect(
      `${origin}/?auth_error=${encodeURIComponent(errorDesc)}`
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!code || !supabaseUrl || !supabaseAnon) {
    return NextResponse.redirect(`${origin}${nextPath}`);
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options);
        });
      },
    },
  });

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(
      `${origin}/?auth_error=${encodeURIComponent('Sign-in could not be completed. Please try again.')}`
    );
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
