import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { ALL_ADMIN_ROLES, getPermissionsForRoles, hasPermission } from '@/lib/auth/rbac';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  verifyAdminSessionToken,
} from '@/lib/auth/admin-session';
import { runCompleteRbacAudit } from '@/lib/auth/rbac-audit-engine';

let mockCookieValue: string | undefined;

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === ADMIN_COOKIE_NAME && mockCookieValue ? { value: mockCookieValue } : undefined,
    getAll: () => [],
  }),
}));

describe('RBAC & Security Hardening Suite', () => {
  beforeEach(() => {
    mockCookieValue = undefined;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('enforces least-privilege permissions across all 21 admin roles', () => {
    expect(ALL_ADMIN_ROLES).toHaveLength(21);
    expect(hasPermission(['super_admin'], 'roles:assign')).toBe(true);
    expect(hasPermission(['platform_admin'], 'roles:assign')).toBe(false);
    expect(hasPermission(['data_analyst'], 'analytics:view')).toBe(true);
    expect(hasPermission(['data_analyst'], 'social:manage')).toBe(false);
    expect(hasPermission(['data_analyst'], 'listings:moderate')).toBe(false);
    expect(hasPermission(['customer_support'], 'ex_ledger:adjust')).toBe(false);
    expect(hasPermission(['vault_inventory_officer'], 'vault:intake')).toBe(true);
    expect(hasPermission(['vault_inventory_officer'], 'vault:review')).toBe(false);
    expect(getPermissionsForRoles(['data_analyst'])).toEqual(['analytics:view']);
  });

  it('signs, verifies, and rejects tampered or expired admin session tokens', () => {
    const token = createAdminSessionToken({
      userId: '11111111-1111-1111-1111-111111111111',
      email: 'admin@babbalexchange.com',
      roles: ['super_admin'],
    });

    const verified = verifyAdminSessionToken(token);
    expect(verified?.email).toBe('admin@babbalexchange.com');
    expect(verified?.roles).toEqual(['super_admin']);

    const [encoded, sig] = token.split('.');
    expect(verifyAdminSessionToken(`${encoded}.tampered-${sig}`)).toBeNull();
    expect(verifyAdminSessionToken('invalid-token')).toBeNull();
    expect(verifyAdminSessionToken(undefined)).toBeNull();
  });

  it('rejects unauthenticated requests (401) on protected member and admin APIs', async () => {
    const { GET: getOverview } = await import('@/app/api/admin/overview/route');
    const { GET: getRbac } = await import('@/app/api/admin/rbac/route');
    const { GET: getVault } = await import('@/app/api/vault/route');
    const { GET: getProposals } = await import('@/app/api/proposals/route');
    const { GET: getGiveaways } = await import('@/app/api/giveaways/route');
    const { GET: getChat } = await import('@/app/api/chat/route');
    const { POST: postClaim } = await import('@/app/api/guest/manage/route');

    expect((await getOverview()).status).toBe(401);
    expect((await getRbac()).status).toBe(401);

    const vaultAdminReq = new NextRequest('http://localhost/api/vault?scope=admin');
    expect((await getVault(vaultAdminReq)).status).toBe(401);

    const vaultMineReq = new NextRequest('http://localhost/api/vault?scope=mine&ownerId=usr-aarav');
    expect((await getVault(vaultMineReq)).status).toBe(401);

    expect((await getProposals(new NextRequest('http://localhost/api/proposals'))).status).toBe(401);
    expect((await getGiveaways(new NextRequest('http://localhost/api/giveaways'))).status).toBe(401);
    expect((await getChat(new NextRequest('http://localhost/api/chat?conversationId=conv-demo'))).status).toBe(401);

    const claimReq = new NextRequest('http://localhost/api/guest/manage', {
      method: 'POST',
      body: JSON.stringify({ userId: 'usr-aarav', email: 'victim@example.com' }),
    });
    expect((await postClaim(claimReq)).status).toBe(401);
  });

  it('blocks privilege escalation from low-privilege admin roles (403)', async () => {
    mockCookieValue = createAdminSessionToken({
      userId: '22222222-2222-2222-2222-222222222222',
      email: 'analyst@babbalexchange.com',
      roles: ['data_analyst'],
    });

    const { POST: postSocial } = await import('@/app/api/social/route');
    const { POST: postCms } = await import('@/app/api/cms/route');
    const { POST: postCsr } = await import('@/app/api/csr/route');
    const { POST: postRbac } = await import('@/app/api/admin/rbac/route');
    const { GET: getOverview } = await import('@/app/api/admin/overview/route');

    // Allowed for data_analyst
    expect((await getOverview()).status).toBe(200);

    // Denied even if client tries to spoof body.role = 'super_admin'
    const socialRes = await postSocial(
      new NextRequest('http://localhost/api/social', {
        method: 'POST',
        body: JSON.stringify({
          role: 'super_admin',
          platforms: ['instagram'],
          caption: 'Spoof attempt',
        }),
      })
    );
    expect(socialRes.status).toBe(403);

    const cmsRes = await postCms(
      new NextRequest('http://localhost/api/cms', {
        method: 'POST',
        body: JSON.stringify({ action: 'update_homepage', hero_title: 'Hacked' }),
      })
    );
    expect(cmsRes.status).toBe(403);

    const csrRes = await postCsr(
      new NextRequest('http://localhost/api/csr', {
        method: 'POST',
        body: JSON.stringify({ title: 'Test', description: 'Test', location: 'Kathmandu' }),
      })
    );
    expect(csrRes.status).toBe(403);

    const rbacRes = await postRbac(
      new NextRequest('http://localhost/api/admin/rbac', {
        method: 'POST',
        body: JSON.stringify({ action: 'assign_role', userId: 'u1', role: 'super_admin' }),
      })
    );
    expect(rbacRes.status).toBe(403);
  });

  it('allows authorized social_media_manager to create social posts without trusting body.role', async () => {
    mockCookieValue = createAdminSessionToken({
      userId: '33333333-3333-3333-3333-333333333333',
      email: 'social@babbalexchange.com',
      roles: ['social_media_manager'],
    });

    const { POST: postSocial } = await import('@/app/api/social/route');
    const res = await postSocial(
      new NextRequest('http://localhost/api/social', {
        method: 'POST',
        body: JSON.stringify({
          role: 'super_admin',
          platforms: ['instagram'],
          caption: 'Cashless community swap!',
        }),
      })
    );
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.post.createdBy).toBe('social_media_manager');
  });

  it('fails closed on inbound and meta webhooks in production when secrets are unset', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VITEST', '');
    vi.stubEnv('INBOUND_WEBHOOK_SECRET', '');
    vi.stubEnv('META_APP_SECRET', '');

    const { POST: inboundPost } = await import('@/app/api/webhooks/inbound/route');
    const { POST: metaPost } = await import('@/app/api/webhooks/meta/route');

    const inboundRes = await inboundPost(
      new NextRequest('http://localhost/api/webhooks/inbound', {
        method: 'POST',
        body: JSON.stringify({ from: 'test@school.edu.np', text: 'Hello' }),
      })
    );
    expect(inboundRes.status).toBe(503);

    const metaRes = await metaPost(
      new NextRequest('http://localhost/api/webhooks/meta', {
        method: 'POST',
        body: JSON.stringify({ object: 'page', entry: [] }),
      })
    );
    expect(metaRes.status).toBe(503);
  });

  it('runs the live RBAC audit engine and produces structured findings', async () => {
    const report = await runCompleteRbacAudit('superadmin@babbalexchange.com');
    expect(report.runId).toMatch(/^audit-/);
    expect(report.summary.total).toBeGreaterThanOrEqual(6);
    expect(report.findings.some((f) => f.checkKey === 'edge.middleware_present' && f.status === 'PASS')).toBe(true);
    expect(report.findings.some((f) => f.checkKey === 'rbac.matrix_least_privilege' && f.status === 'PASS')).toBe(true);
  });
});
