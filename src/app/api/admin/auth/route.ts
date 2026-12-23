import { NextRequest, NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getServerAdminSession,
} from '@/lib/auth/admin-session';
import { getPermissionsForRoles } from '@/lib/auth/rbac';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { AdminRole } from '@/lib/types';

function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anonKey || !serviceKey) {
    throw new Error('Supabase server environment variables are not configured.');
  }
  return { url, anonKey, serviceKey };
}

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, user: null });
  }
  return NextResponse.json({
    authenticated: true,
    user: {
      id: session.userId,
      email: session.email,
      roles: session.roles,
      permissions: getPermissionsForRoles(session.roles),
    },
  });
}

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`admin-auth:${ip}`, 10, 15 * 60_000);
  if (!rl.allowed) {
    await recordSecurityAudit({
      action: 'admin.login.rate_limited',
      targetType: 'admin_session',
      status: 'denied',
      ip,
    });
    return NextResponse.json(
      { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json()) as { email?: string; password?: string };
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 });
    }

    const { url, anonKey, serviceKey } = getSupabaseEnv();

    // 1. Verify email & password directly with Supabase Auth
    const authRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    const authData = await authRes.json();
    if (!authRes.ok || !authData?.user?.id) {
      await recordSecurityAudit({
        actorEmail: email,
        action: 'admin.login.failed',
        targetType: 'admin_session',
        status: 'denied',
        ip,
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const userId = authData.user.id as string;

    // 2. Check account_status in public.profiles
    const profRes = await fetch(
      `${url}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}&select=account_status&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (profRes.ok) {
      const profRows = (await profRes.json()) as Array<{ account_status?: string }>;
      if (profRows[0]?.account_status && profRows[0].account_status !== 'active') {
        await recordSecurityAudit({
          actorId: userId,
          actorEmail: email,
          action: 'admin.login.suspended_blocked',
          targetType: 'admin_session',
          targetId: userId,
          status: 'denied',
          ip,
        });
        return NextResponse.json(
          { error: 'This administrator account is suspended.' },
          { status: 403 }
        );
      }
    }

    // 3. Verify user has at least one admin role in public.user_roles
    const roleRes = await fetch(
      `${url}/rest/v1/user_roles?user_id=eq.${encodeURIComponent(userId)}&select=role`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );

    const roleRows = (await roleRes.json()) as Array<{ role: AdminRole }>;
    if (!roleRes.ok || !Array.isArray(roleRows) || roleRows.length === 0) {
      await recordSecurityAudit({
        actorId: userId,
        actorEmail: email,
        action: 'admin.login.denied_no_role',
        targetType: 'admin_session',
        targetId: userId,
        status: 'denied',
        ip,
      });
      return NextResponse.json(
        { error: 'This account does not have Administrator privileges.' },
        { status: 403 }
      );
    }

    const roles = roleRows.map((r) => r.role);
    const token = createAdminSessionToken({
      userId,
      email: authData.user.email || email,
      roles,
    });

    await recordSecurityAudit({
      actorId: userId,
      actorEmail: authData.user.email || email,
      actorRole: roles[0],
      action: 'admin.login.success',
      targetType: 'admin_session',
      targetId: userId,
      status: 'success',
      ip,
      metadata: { roles },
    });

    const res = NextResponse.json({
      authenticated: true,
      user: {
        id: userId,
        email: authData.user.email || email,
        roles,
        permissions: getPermissionsForRoles(roles),
      },
    });

    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12,
    });

    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Authentication service error.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as { currentPassword?: string; newPassword?: string };
    const currentPassword = body.currentPassword || '';
    const newPassword = (body.newPassword || '').trim();

    if (!currentPassword) {
      return NextResponse.json(
        { error: 'Current password is required to change your password.' },
        { status: 400 }
      );
    }
    if (newPassword.length < 10) {
      return NextResponse.json(
        { error: 'New password must be at least 10 characters long.' },
        { status: 400 }
      );
    }

    const { url, anonKey, serviceKey } = getSupabaseEnv();

    // Verify current password before permitting password change
    const verifyRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: anonKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: session.email, password: currentPassword }),
    });
    if (!verifyRes.ok) {
      await recordSecurityAudit({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.roles[0],
        action: 'admin.password_change.denied',
        targetType: 'admin_user',
        targetId: session.userId,
        status: 'denied',
      });
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 403 });
    }

    const updateRes = await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(session.userId)}`, {
      method: 'PUT',
      headers: {
        apikey: serviceKey,
        Authorization: `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password: newPassword }),
    });

    if (!updateRes.ok) {
      const errData = await updateRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData.msg || errData.message || 'Failed to update password.' },
        { status: 500 }
      );
    }

    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: 'admin.password_changed',
      targetType: 'admin_user',
      targetId: session.userId,
      status: 'success',
    });

    return NextResponse.json({ ok: true, message: 'Password updated successfully.' });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unable to update password.' },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const session = await getServerAdminSession();
  if (session) {
    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: 'admin.logout',
      targetType: 'admin_session',
      targetId: session.userId,
      status: 'success',
    });
  }
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return res;
}
