import { createServerClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

const NO_STORE_PATHS = ['/admin', '/profile', '/exchange', '/exp', '/guest/manage', '/api/'];

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname;
  let response = NextResponse.next({
    request: { headers: req.headers },
  });

  // 1. Refresh Supabase SSR session cookies on page routes when configured
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (url && anonKey && !pathname.startsWith('/api/')) {
    try {
      const supabase = createServerClient(url, anonKey, {
        cookies: {
          getAll() {
            return req.cookies.getAll();
          },
          setAll(
            cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>
          ) {
            cookiesToSet.forEach(({ name, value }) => req.cookies.set(name, value));
            response = NextResponse.next({
              request: { headers: req.headers },
            });
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            );
          },
        },
      });
      await supabase.auth.getUser();
    } catch {
      // Do not block public navigation if Supabase Auth is temporarily unreachable
    }
  }

  // 2. Edge gate for /api/admin/* (except /api/admin/auth)
  if (pathname.startsWith('/api/admin/') && !pathname.startsWith('/api/admin/auth')) {
    const adminCookie = req.cookies.get('babbal_admin_session')?.value;
    if (!adminCookie || !adminCookie.includes('.')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  // 3. Apply security & cache-control headers on sensitive portals & APIs
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  if (NO_STORE_PATHS.some((p) => pathname.startsWith(p))) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    response.headers.set('X-Frame-Options', 'DENY');
  }

  return response;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/profile/:path*',
    '/exchange/:path*',
    '/exp/:path*',
    '/guest/manage/:path*',
    '/api/:path*',
  ],
};
