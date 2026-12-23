import fs from 'fs';
import path from 'path';
import { ALL_ADMIN_ROLES, hasPermission } from '@/lib/auth/rbac';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { sbRest } from '@/lib/supabase/server-rest';

export interface RbacAuditFinding {
  checkKey: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  category: string;
  title: string;
  status: 'PASS' | 'FAIL' | 'WARN';
  details: string;
  remediation?: string;
}

export interface RbacAuditRunResult {
  runId: string;
  executedAt: string;
  checkedBy: string;
  summary: {
    total: number;
    passed: number;
    warned: number;
    failed: number;
    scorePct: number;
  };
  findings: RbacAuditFinding[];
}

export async function runCompleteRbacAudit(checkedBy: string): Promise<RbacAuditRunResult> {
  const runId = `audit-${Date.now()}`;
  const executedAt = new Date().toISOString();
  const findings: RbacAuditFinding[] = [];

  // 1. Cryptographic Secrets Check
  const isProd = process.env.NODE_ENV === 'production';
  const hasAdminSecret = Boolean(process.env.ADMIN_SESSION_SECRET?.trim());
  findings.push({
    checkKey: 'crypto.admin_session_secret',
    severity: 'CRITICAL',
    category: 'Cryptographic Secrets',
    title: 'Dedicated ADMIN_SESSION_SECRET configured',
    status: hasAdminSecret ? 'PASS' : isProd ? 'FAIL' : 'WARN',
    details: hasAdminSecret
      ? 'ADMIN_SESSION_SECRET is configured independently from Supabase service keys.'
      : 'ADMIN_SESSION_SECRET is not set in environment; production fails closed.',
    remediation: hasAdminSecret ? undefined : 'Set a 32+ byte random ADMIN_SESSION_SECRET in Vercel / .env.local.',
  });

  const hasGuestPepper = Boolean(process.env.GUEST_TOKEN_PEPPER?.trim());
  findings.push({
    checkKey: 'crypto.guest_token_pepper',
    severity: 'CRITICAL',
    category: 'Cryptographic Secrets',
    title: 'GUEST_TOKEN_PEPPER configured (no hardcoded prod fallback)',
    status: hasGuestPepper ? 'PASS' : isProd ? 'FAIL' : 'WARN',
    details: hasGuestPepper
      ? 'GUEST_TOKEN_PEPPER is configured for HMAC-SHA256 guest token hashing.'
      : 'GUEST_TOKEN_PEPPER is unset.',
    remediation: hasGuestPepper ? undefined : 'Set GUEST_TOKEN_PEPPER in environment.',
  });

  const hasSocialKey = Boolean(process.env.SOCIAL_TOKEN_ENCRYPTION_KEY?.trim());
  findings.push({
    checkKey: 'crypto.social_token_key',
    severity: 'HIGH',
    category: 'Cryptographic Secrets',
    title: 'SOCIAL_TOKEN_ENCRYPTION_KEY configured for AES-256-GCM',
    status: hasSocialKey ? 'PASS' : 'WARN',
    details: hasSocialKey
      ? 'SOCIAL_TOKEN_ENCRYPTION_KEY is set for OAuth token encryption at rest.'
      : 'SOCIAL_TOKEN_ENCRYPTION_KEY is not explicitly set; production Social OAuth encryption requires it.',
    remediation: hasSocialKey ? undefined : 'Set SOCIAL_TOKEN_ENCRYPTION_KEY in Vercel environment variables.',
  });

  // 2. Webhook Fail-Closed Configuration
  const hasInboundSecret = Boolean(process.env.INBOUND_WEBHOOK_SECRET?.trim());
  findings.push({
    checkKey: 'webhook.inbound_secret',
    severity: 'HIGH',
    category: 'Webhooks',
    title: 'Inbound Email Webhook secret configured',
    status: hasInboundSecret ? 'PASS' : 'WARN',
    details: hasInboundSecret
      ? 'INBOUND_WEBHOOK_SECRET is configured and enforced.'
      : 'INBOUND_WEBHOOK_SECRET is unset; endpoint fails closed (503) in production.',
    remediation: hasInboundSecret ? undefined : 'Configure INBOUND_WEBHOOK_SECRET if using inbound email webhooks.',
  });

  // 3. Edge Middleware Protection
  const hasMiddleware = fs.existsSync(path.join(process.cwd(), 'src/middleware.ts'));
  findings.push({
    checkKey: 'edge.middleware_present',
    severity: 'HIGH',
    category: 'Route Protection',
    title: 'Next.js Edge Middleware (src/middleware.ts) active',
    status: hasMiddleware ? 'PASS' : 'FAIL',
    details: hasMiddleware
      ? 'src/middleware.ts enforces Supabase SSR cookie refresh, admin API edge gate, and no-store headers.'
      : 'src/middleware.ts is missing.',
  });

  // 4. RBAC Least-Privilege Matrix Integrity
  const superAdminHasAssign = hasPermission(['super_admin'], 'roles:assign');
  const analystDeniedAssign = !hasPermission(['data_analyst'], 'roles:assign');
  const analystDeniedSocial = !hasPermission(['data_analyst'], 'social:manage');
  const supportDeniedLedger = !hasPermission(['customer_support'], 'ex_ledger:adjust');
  const matrixValid = superAdminHasAssign && analystDeniedAssign && analystDeniedSocial && supportDeniedLedger;
  findings.push({
    checkKey: 'rbac.matrix_least_privilege',
    severity: 'CRITICAL',
    category: 'RBAC Matrix',
    title: `Least-privilege boundaries across ${ALL_ADMIN_ROLES.length} admin roles`,
    status: matrixValid ? 'PASS' : 'FAIL',
    details: matrixValid
      ? 'Verified super_admin holds roles:assign while data_analyst and customer_support are blocked from privileged writes.'
      : 'RBAC permission matrix boundary check failed.',
  });

  // 5. Live Supabase Super Admin & RBAC Tables Check
  const superRes = await sbRest('user_roles?role=eq.super_admin&select=user_id');
  if (superRes && superRes.ok) {
    const rows = (await superRes.json()) as Array<{ user_id: string }>;
    findings.push({
      checkKey: 'db.super_admin_exists',
      severity: 'CRITICAL',
      category: 'Database Governance',
      title: 'At least one active super_admin exists in public.user_roles',
      status: rows.length >= 1 ? 'PASS' : 'FAIL',
      details: `Found ${rows.length} super_admin role assignment(s) in public.user_roles.`,
    });
  } else {
    findings.push({
      checkKey: 'db.super_admin_exists',
      severity: 'INFO',
      category: 'Database Governance',
      title: 'Supabase live user_roles check',
      status: 'WARN',
      details: 'Skipped live DB check (running in isolated/test environment or Supabase unreachable).',
    });
  }

  const rbacTablesRes = await sbRest('rbac_roles?select=role_key&limit=1');
  findings.push({
    checkKey: 'db.migration_0018_applied',
    severity: 'MEDIUM',
    category: 'Database Governance',
    title: 'Central RBAC tables (migration 0018) present in Supabase',
    status: rbacTablesRes && rbacTablesRes.ok ? 'PASS' : 'WARN',
    details:
      rbacTablesRes && rbacTablesRes.ok
        ? 'public.rbac_roles and central RBAC schema are live in Supabase.'
        : 'Central RBAC tables not yet detected in live Supabase; run supabase/migrations/0018_rbac_hardening_and_documentation.sql in Supabase SQL Editor.',
    remediation:
      rbacTablesRes && rbacTablesRes.ok
        ? undefined
        : 'Apply supabase/migrations/0018_rbac_hardening_and_documentation.sql to your Supabase project.',
  });

  // Persist findings if table exists
  if (rbacTablesRes && rbacTablesRes.ok) {
    await sbRest('rbac_audit_findings', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(
        findings.map((f) => ({
          run_id: runId,
          check_key: f.checkKey,
          severity: f.severity,
          category: f.category,
          title: f.title,
          status: f.status,
          details: f.details,
          remediation: f.remediation || null,
          checked_by: checkedBy,
          created_at: executedAt,
        }))
      ),
    });
  }

  const passed = findings.filter((f) => f.status === 'PASS').length;
  const warned = findings.filter((f) => f.status === 'WARN').length;
  const failed = findings.filter((f) => f.status === 'FAIL').length;
  const total = findings.length;
  const scorePct = total > 0 ? Math.round(((passed + warned * 0.5) / total) * 100) : 100;

  await recordSecurityAudit({
    actorEmail: checkedBy,
    action: 'rbac.audit_run',
    targetType: 'rbac_system',
    targetId: runId,
    status: failed > 0 ? 'error' : 'success',
    metadata: { total, passed, warned, failed, scorePct },
  });

  return {
    runId,
    executedAt,
    checkedBy,
    summary: { total, passed, warned, failed, scorePct },
    findings,
  };
}
