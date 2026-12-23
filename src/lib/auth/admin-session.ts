import crypto from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { AdminRole } from '@/lib/types';
import { hasPermission, Permission } from '@/lib/auth/rbac';
import { sbRest } from '@/lib/supabase/server-rest';

export const ADMIN_COOKIE_NAME = 'babbal_admin_session';

export interface AdminSessionPayload {
  userId: string;
  email: string;
  roles: AdminRole[];
  exp: number; // unix ms
}

function getSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (envSecret) return envSecret;

  if (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true') {
    return 'vitest-only-admin-session-secret-do-not-use-in-prod';
  }
  if (process.env.NODE_ENV === 'development') {
    const devFallback = process.env.GUEST_TOKEN_PEPPER?.trim();
    if (devFallback) return `dev-admin:${devFallback}`;
  }
  throw new Error('ADMIN_SESSION_SECRET is required and not configured.');
}

export function createAdminSessionToken(payload: Omit<AdminSessionPayload, 'exp'>): string {
  const full: AdminSessionPayload = {
    ...payload,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): AdminSessionPayload | null {
  if (!token || !token.includes('.')) return null;
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expected = crypto.createHmac('sha256', getSecret()).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp || !parsed.userId || !Array.isArray(parsed.roles)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Validates the signed admin session cookie AND revalidates active roles + account_status
 * against Supabase when configured, so revoked/suspended admins are locked out immediately.
 */
export async function getServerAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const parsed = verifyAdminSessionToken(token);
  if (!parsed) return null;

  // Revalidate live roles & account status against Supabase when not in isolated test mode
  const roleRes = await sbRest(
    `user_roles?user_id=eq.${encodeURIComponent(parsed.userId)}&select=role`
  );
  if (roleRes) {
    if (!roleRes.ok) return null;
    const roleRows = (await roleRes.json()) as Array<{ role: AdminRole }>;
    if (!Array.isArray(roleRows) || roleRows.length === 0) {
      return null;
    }

    const profRes = await sbRest(
      `profiles?id=eq.${encodeURIComponent(parsed.userId)}&select=account_status&limit=1`
    );
    if (profRes && profRes.ok) {
      const profRows = (await profRes.json()) as Array<{ account_status: string }>;
      if (profRows[0] && profRows[0].account_status !== 'active') {
        return null;
      }
    }

    return {
      ...parsed,
      roles: roleRows.map((r) => r.role),
    };
  }

  return parsed;
}

export async function requireAdminPermission(
  permission: Permission
): Promise<
  | { session: AdminSessionPayload; errorResponse?: never }
  | { session?: never; errorResponse: NextResponse }
> {
  const session = await getServerAdminSession();
  if (!session) {
    return {
      errorResponse: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }
  if (!session.roles.length || !hasPermission(session.roles, permission)) {
    return {
      errorResponse: NextResponse.json(
        { error: `Forbidden: missing required permission "${permission}".` },
        { status: 403 }
      ),
    };
  }
  return { session };
}
