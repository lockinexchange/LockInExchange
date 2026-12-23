import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { sbRest } from '@/lib/supabase/server-rest';
import { UserType } from '@/lib/types';

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  userType: UserType;
  accountStatus: 'active' | 'suspended' | 'deleted';
  city: string;
  countryCode: string;
  isFoundingExchanger: boolean;
}

interface ProfileRow {
  id: string;
  display_name: string | null;
  user_type: UserType | null;
  account_status: 'active' | 'suspended' | 'deleted' | null;
  city: string | null;
  country_code: string | null;
  is_founding_exchanger: boolean | null;
}

async function hydrateAuthenticatedUser(userId: string, email: string): Promise<AuthenticatedUser> {
  let profile: ProfileRow | null = null;
  const profRes = await sbRest(
    `profiles?id=eq.${encodeURIComponent(userId)}&select=id,display_name,user_type,account_status,city,country_code,is_founding_exchanger&limit=1`
  );
  if (profRes && profRes.ok) {
    const rows = (await profRes.json()) as ProfileRow[];
    profile = rows[0] || null;
  }

  return {
    id: userId,
    email,
    displayName: profile?.display_name || email.split('@')[0] || 'Babbal Member',
    userType: profile?.user_type || 'individual',
    accountStatus: profile?.account_status || 'active',
    city: profile?.city || 'Kathmandu',
    countryCode: profile?.country_code || 'NP',
    isFoundingExchanger: Boolean(profile?.is_founding_exchanger),
  };
}

export async function getAuthenticatedUser(req?: NextRequest): Promise<AuthenticatedUser | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  try {
    const cookieStore = req ? null : await cookies();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          if (req) {
            return req.cookies.getAll();
          }
          return cookieStore ? cookieStore.getAll() : [];
        },
        setAll() {
          // Read-only in route/server helper; middleware handles cookie refresh
        },
      },
    });

    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user?.id) {
      return null;
    }

    return hydrateAuthenticatedUser(data.user.id, (data.user.email || '').toLowerCase());
  } catch {
    return null;
  }
}

export async function requireAuthenticatedUser(
  req?: NextRequest
): Promise<{ user: AuthenticatedUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }> {
  const user = await getAuthenticatedUser(req);
  if (!user) {
    return {
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Please sign in to continue.' },
        { status: 401 }
      ),
    };
  }
  if (user.accountStatus !== 'active') {
    return {
      errorResponse: NextResponse.json(
        { error: 'Your account is currently suspended or inactive.' },
        { status: 403 }
      ),
    };
  }
  return { user };
}
