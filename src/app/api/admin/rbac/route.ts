import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession, requireAdminPermission } from '@/lib/auth/admin-session';
import { ALL_ADMIN_ROLES, getPermissionsForRoles, hasPermission, Permission } from '@/lib/auth/rbac';
import { getInMemorySecurityAudits, recordSecurityAudit } from '@/lib/auth/audit';
import { runCompleteRbacAudit } from '@/lib/auth/rbac-audit-engine';
import { sbRest } from '@/lib/supabase/server-rest';
import { AdminRole } from '@/lib/types';

const PORTAL_POLICIES = [
  {
    portalKey: 'public_discovery',
    portalName: 'Public Discovery & Content Portal',
    routePattern: '/, /explore, /listings/[id], /nearby, /matches, /how-it-works, /about, /legal, /help',
    authMode: 'Public (Anonymous + Authenticated)',
    allowedRoles: ['guest', 'member', 'business', 'school_coordinator', 'super_admin'],
    dataScope: 'Public active listings, approved events, published CMS & CSR',
  },
  {
    portalKey: 'listing_funnel',
    portalName: 'Listing Creation Funnel',
    routePattern: '/list',
    authMode: 'Guest (HMAC Token) or Authenticated Supabase User',
    allowedRoles: ['guest', 'member', 'business', 'school_coordinator'],
    dataScope: 'Own created listing (owner_id bound server-side)',
  },
  {
    portalKey: 'guest_manage',
    portalName: 'Guest Listing Management Portal',
    routePattern: '/guest/manage',
    authMode: 'HMAC-SHA256 Signed Token (GET/PATCH) + Verified Session (POST Claim)',
    allowedRoles: ['guest', 'member'],
    dataScope: 'Single guest listing matching verified token_hash',
  },
  {
    portalKey: 'member_portal',
    portalName: 'Registered Member Portal',
    routePattern: '/profile, /exp, /exchange',
    authMode: 'Authenticated Supabase Session (Sign-In Gate)',
    allowedRoles: ['member', 'business', 'school_coordinator', 'super_admin'],
    dataScope: 'Own profile, own ExP ledger, own proposals/giveaways/chat/vault',
  },
  {
    portalKey: 'admin_portal',
    portalName: 'Admin Operations & Intelligence Portal',
    routePattern: '/admin',
    authMode: 'Verified Admin Session + Active user_roles + Granular Permission',
    allowedRoles: ALL_ADMIN_ROLES,
    dataScope: 'Role-scoped operational tables & security audit logs',
  },
];

const ALL_PERMS: Permission[] = [
  'users:read', 'users:suspend', 'listings:moderate', 'categories:manage',
  'exchanges:investigate', 'communities:manage', 'events:approve', 'vault:review',
  'vault:intake', 'vault:allocate', 'csr:manage', 'giveaways:manage',
  'ex_ledger:adjust', 'business:verify', 'schools:manage', 'analytics:view',
  'social:manage', 'ai_agents:supervise', 'roles:assign', 'audit_logs:read',
];

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasPermission(session.roles, 'roles:assign') && !hasPermission(session.roles, 'audit_logs:read')) {
    return NextResponse.json({ error: 'Forbidden: requires roles:assign or audit_logs:read.' }, { status: 403 });
  }

  const [profilesRes, rolesRes, auditsRes, testAccountsRes] = await Promise.all([
    sbRest('profiles?select=id,display_name,user_type,account_status,city,country_code,created_at&order=created_at.desc&limit=100'),
    sbRest('user_roles?select=user_id,role,created_at'),
    sbRest('audit_logs?select=id,actor_id,actor_role,action,entity_type,entity_id,metadata,created_at&order=created_at.desc&limit=50'),
    sbRest('rbac_test_accounts?select=*&order=created_at.desc&limit=50'),
  ]);

  const profiles = profilesRes && profilesRes.ok ? ((await profilesRes.json()) as Array<Record<string, unknown>>) : [];
  const roleRows = rolesRes && rolesRes.ok ? ((await rolesRes.json()) as Array<{ user_id: string; role: AdminRole }>) : [];
  const dbAudits = auditsRes && auditsRes.ok ? ((await auditsRes.json()) as Array<Record<string, unknown>>) : [];
  const testAccounts = testAccountsRes && testAccountsRes.ok ? ((await testAccountsRes.json()) as Array<Record<string, unknown>>) : [];

  const users = profiles.map((p) => ({
    id: String(p.id),
    displayName: String(p.display_name || 'Babbal User'),
    userType: String(p.user_type || 'individual'),
    accountStatus: String(p.account_status || 'active'),
    city: String(p.city || ''),
    countryCode: String(p.country_code || 'NP'),
    roles: roleRows.filter((r) => r.user_id === p.id).map((r) => r.role),
  }));

  const matrix = ALL_ADMIN_ROLES.map((role) => ({
    role,
    permissions: getPermissionsForRoles([role]),
  }));

  return NextResponse.json({
    users,
    roles: ALL_ADMIN_ROLES,
    permissions: ALL_PERMS,
    matrix,
    portals: PORTAL_POLICIES,
    testAccounts,
    auditLogs: dbAudits.length > 0 ? dbAudits : getInMemorySecurityAudits(),
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action || '');

  if (action === 'run_audit') {
    const auth = await requireAdminPermission('audit_logs:read');
    if (auth.errorResponse) return auth.errorResponse;
    const report = await runCompleteRbacAudit(auth.session.email);
    return NextResponse.json({ report });
  }

  const auth = await requireAdminPermission('roles:assign');
  if (auth.errorResponse) return auth.errorResponse;
  const { session } = auth;

  if (action === 'assign_role') {
    const userId = String(body.userId || '').trim();
    const role = String(body.role || '').trim() as AdminRole;
    if (!userId || !ALL_ADMIN_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Valid userId and role are required.' }, { status: 400 });
    }
    const res = await sbRest('user_roles', {
      method: 'POST',
      headers: { Prefer: 'resolution=ignore-duplicates,return=minimal' },
      body: JSON.stringify({ user_id: userId, role }),
    });
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Failed to assign role in Supabase.' }, { status: 400 });
    }
    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: 'rbac.role_assigned',
      targetType: 'user_roles',
      targetId: userId,
      metadata: { role },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'revoke_role') {
    const userId = String(body.userId || '').trim();
    const role = String(body.role || '').trim() as AdminRole;
    if (!userId || !ALL_ADMIN_ROLES.includes(role)) {
      return NextResponse.json({ error: 'Valid userId and role are required.' }, { status: 400 });
    }

    if (role === 'super_admin') {
      const superRes = await sbRest('user_roles?role=eq.super_admin&select=user_id');
      const supers = superRes && superRes.ok ? ((await superRes.json()) as Array<{ user_id: string }>) : [];
      if (supers.length <= 1 && supers[0]?.user_id === userId) {
        return NextResponse.json(
          { error: 'Self-lockout protection: cannot revoke the last remaining super_admin.' },
          { status: 409 }
        );
      }
    }

    const res = await sbRest(
      `user_roles?user_id=eq.${encodeURIComponent(userId)}&role=eq.${encodeURIComponent(role)}`,
      { method: 'DELETE' }
    );
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Failed to revoke role.' }, { status: 400 });
    }
    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: 'rbac.role_revoked',
      targetType: 'user_roles',
      targetId: userId,
      metadata: { role },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'set_account_status') {
    const userId = String(body.userId || '').trim();
    const nextStatus = body.nextStatus === 'suspended' ? 'suspended' : 'active';
    if (!userId) return NextResponse.json({ error: 'userId is required.' }, { status: 400 });
    if (userId === session.userId && nextStatus === 'suspended') {
      return NextResponse.json({ error: 'Self-lockout protection: cannot suspend your own active admin account.' }, { status: 409 });
    }
    const res = await sbRest(`profiles?id=eq.${encodeURIComponent(userId)}`, {
      method: 'PATCH',
      body: JSON.stringify({ account_status: nextStatus, updated_at: new Date().toISOString() }),
    });
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Failed to update account status.' }, { status: 400 });
    }
    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: `rbac.account_${nextStatus}`,
      targetType: 'profile',
      targetId: userId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === 'create_test_account') {
    const label = String(body.label || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const assignedRole = String(body.assignedRole || 'member').trim();
    const portalScope = String(body.portalScope || 'member_portal').trim();
    if (!label || !email) {
      return NextResponse.json({ error: 'Label and email are required.' }, { status: 400 });
    }
    const res = await sbRest('rbac_test_accounts', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        label,
        email,
        assigned_role: assignedRole,
        portal_scope: portalScope,
        status: 'pending_invite',
        notes: String(body.notes || 'Created via Admin RBAC Hub (no plaintext password stored).'),
        created_by: session.userId,
      }),
    });
    if (!res || !res.ok) {
      return NextResponse.json(
        { error: 'Could not register test account (ensure migration 0018 is applied and email is unique).' },
        { status: 400 }
      );
    }
    await recordSecurityAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.roles[0],
      action: 'rbac.test_account_registered',
      targetType: 'rbac_test_accounts',
      targetId: email,
      metadata: { assignedRole, portalScope },
    });
    const rows = await res.json();
    return NextResponse.json({ ok: true, account: rows[0] }, { status: 201 });
  }

  return NextResponse.json({ error: 'Unknown RBAC action.' }, { status: 400 });
}
