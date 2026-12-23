'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  Play,
  ShieldAlert,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AdminRole } from '@/lib/types';
import type { RbacAuditRunResult } from '@/lib/auth/rbac-audit-engine';

interface RbacUserRow {
  id: string;
  displayName: string;
  userType: string;
  accountStatus: string;
  city: string;
  countryCode: string;
  roles: AdminRole[];
}

interface PortalPolicyRow {
  portalKey: string;
  portalName: string;
  routePattern: string;
  authMode: string;
  allowedRoles: string[];
  dataScope: string;
}

export function AdminRbacHub({ canAssignRoles }: { canAssignRoles: boolean }) {
  const [subTab, setSubTab] = useState<'users' | 'matrix' | 'portals' | 'test_accounts' | 'logs' | 'audit'>('audit');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<RbacUserRow[]>([]);
  const [roles, setRoles] = useState<AdminRole[]>([]);
  const [permissions, setPermissions] = useState<string[]>([]);
  const [matrix, setMatrix] = useState<Array<{ role: AdminRole; permissions: string[] }>>([]);
  const [portals, setPortals] = useState<PortalPolicyRow[]>([]);
  const [testAccounts, setTestAccounts] = useState<Array<Record<string, unknown>>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<Record<string, unknown>>>([]);
  const [auditReport, setAuditReport] = useState<RbacAuditRunResult | null>(null);
  const [runningAudit, setRunningAudit] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedRole, setSelectedRole] = useState<AdminRole>('listing_moderator');
  const [testLabel, setTestLabel] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [testRole, setTestRole] = useState('listing_moderator');

  async function loadRbacData() {
    setLoading(true);
    const res = await fetch('/api/admin/rbac');
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users || []);
      setRoles(d.roles || []);
      setPermissions(d.permissions || []);
      setMatrix(d.matrix || []);
      setPortals(d.portals || []);
      setTestAccounts(d.testAccounts || []);
      setAuditLogs(d.auditLogs || []);
      if (d.users?.[0]?.id && !selectedUserId) {
        setSelectedUserId(d.users[0].id);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadRbacData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runAudit() {
    setRunningAudit(true);
    setFeedback(null);
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'run_audit' }),
    });
    const d = await res.json();
    setRunningAudit(false);
    if (res.ok && d.report) {
      setAuditReport(d.report);
      loadRbacData();
    } else {
      setFeedback(d.error || 'Audit failed.');
    }
  }

  async function handleAssignRole() {
    if (!selectedUserId) return;
    setFeedback(null);
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'assign_role', userId: selectedUserId, role: selectedRole }),
    });
    const d = await res.json();
    setFeedback(res.ok ? `Assigned ${selectedRole} successfully.` : d.error);
    if (res.ok) loadRbacData();
  }

  async function handleRevokeRole(userId: string, role: AdminRole) {
    setFeedback(null);
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'revoke_role', userId, role }),
    });
    const d = await res.json();
    setFeedback(res.ok ? `Revoked ${role}.` : d.error);
    if (res.ok) loadRbacData();
  }

  async function handleToggleSuspend(userId: string, currentStatus: string) {
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'set_account_status', userId, nextStatus }),
    });
    const d = await res.json();
    setFeedback(res.ok ? `Account status updated to ${nextStatus}.` : d.error);
    if (res.ok) loadRbacData();
  }

  async function handleCreateTestAccount(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const res = await fetch('/api/admin/rbac', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_test_account',
        label: testLabel,
        email: testEmail,
        assignedRole: testRole,
        portalScope: testRole === 'member' ? 'member_portal' : 'admin_portal',
      }),
    });
    const d = await res.json();
    setFeedback(res.ok ? `Registered test account ${testEmail}.` : d.error);
    if (res.ok) {
      setTestLabel('');
      setTestEmail('');
      loadRbacData();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">
            Central RBAC Governance &amp; Live Security Audit
          </h2>
          <p className="text-xs text-slate-500">
            Manage roles, least-privilege permission matrices, portal policies, test accounts, and live RBAC verification.
          </p>
        </div>
        <button
          type="button"
          onClick={runAudit}
          disabled={runningAudit}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50"
        >
          <Play className="h-3.5 w-3.5" />
          {runningAudit ? 'RUNNING AUDIT...' : 'RUN COMPLETE RBAC AUDIT'}
        </button>
      </div>

      {feedback && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-bold text-teal-900">
          {feedback}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['audit', 'Live RBAC Audit'],
            ['users', 'Users & Roles'],
            ['matrix', 'Role Matrix (21×20)'],
            ['portals', 'Portal Policies'],
            ['test_accounts', 'Test Accounts'],
            ['logs', 'Security Audit Logs'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setSubTab(k)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              subTab === k
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          {!auditReport ? (
            <div className="text-center py-8 space-y-2">
              <ShieldCheck className="mx-auto h-8 w-8 text-teal-600" />
              <p className="text-sm font-bold text-slate-800">
                Click &ldquo;RUN COMPLETE RBAC AUDIT&rdquo; to inspect secrets, middleware, RBAC matrix, and Supabase RLS.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-bold text-slate-500">AUDIT SCORE</p>
                  <p className="text-2xl font-black text-teal-700">{auditReport.summary.scorePct}%</p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-3">
                  <p className="text-[11px] font-bold text-emerald-700">PASSED</p>
                  <p className="text-2xl font-black text-emerald-800">{auditReport.summary.passed}</p>
                </div>
                <div className="rounded-xl bg-amber-50 p-3">
                  <p className="text-[11px] font-bold text-amber-700">WARNINGS</p>
                  <p className="text-2xl font-black text-amber-800">{auditReport.summary.warned}</p>
                </div>
                <div className="rounded-xl bg-rose-50 p-3">
                  <p className="text-[11px] font-bold text-rose-700">FAILED</p>
                  <p className="text-2xl font-black text-rose-800">{auditReport.summary.failed}</p>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {auditReport.findings.map((f) => (
                  <div key={f.checkKey} className="flex items-start justify-between gap-4 py-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {f.status === 'PASS' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : f.status === 'WARN' ? (
                          <AlertTriangle className="h-4 w-4 text-amber-500" />
                        ) : (
                          <ShieldAlert className="h-4 w-4 text-rose-600" />
                        )}
                        <span className="font-extrabold text-slate-900">{f.title}</span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {f.severity}
                        </span>
                      </div>
                      <p className="text-slate-600">{f.details}</p>
                      {f.remediation && (
                        <p className="font-semibold text-amber-700">Remediation: {f.remediation}</p>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        f.status === 'PASS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : f.status === 'WARN'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {f.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'users' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          {canAssignRoles && users.length > 0 && (
            <div className="flex flex-wrap items-end gap-3 rounded-xl bg-slate-50 p-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">User</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.id.slice(0, 8)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Admin Role</label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value as AdminRole)}
                  className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleAssignRole}
                className="rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
              >
                Assign Role
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2">User</th>
                  <th className="py-2">Type</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Assigned Roles</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-4 text-slate-500">
                      Loading directory...
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 font-bold text-slate-900">{u.displayName}</td>
                      <td className="py-3 text-slate-600">{u.userType}</td>
                      <td className="py-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            u.accountStatus === 'active'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.length === 0 ? (
                            <span className="text-slate-400">Member (no admin role)</span>
                          ) : (
                            u.roles.map((r) => (
                              <span
                                key={r}
                                className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-800"
                              >
                                {r}
                                {canAssignRoles && (
                                  <button
                                    type="button"
                                    onClick={() => handleRevokeRole(u.id, r)}
                                    className="text-rose-600 hover:text-rose-800"
                                    title="Revoke role"
                                  >
                                    ×
                                  </button>
                                )}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-3">
                        {canAssignRoles && (
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u.id, u.accountStatus)}
                            className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                          >
                            {u.accountStatus === 'active' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'matrix' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600">
                <th className="py-2 pr-4 sticky left-0 bg-white">Role</th>
                {permissions.map((p) => (
                  <th key={p} className="px-2 py-2 font-mono">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {matrix.map((row) => (
                <tr key={row.role}>
                  <td className="py-2 pr-4 font-bold text-slate-900 sticky left-0 bg-white">{row.role}</td>
                  {permissions.map((p) => {
                    const allowed = row.permissions.includes(p);
                    return (
                      <td key={p} className="px-2 py-2 text-center">
                        <span
                          className={`inline-block rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                            allowed
                              ? row.role === 'super_admin'
                                ? 'bg-teal-100 text-teal-800'
                                : 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-400'
                          }`}
                        >
                          {allowed ? (row.role === 'super_admin' ? 'FULL' : 'ALLOW') : 'DENY'}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'portals' && (
        <div className="grid gap-4 md:grid-cols-2">
          {portals.map((p) => (
            <div key={p.portalKey} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900">{p.portalName}</h3>
                <KeyRound className="h-4 w-4 text-teal-600" />
              </div>
              <p className="font-mono text-[11px] text-teal-700">{p.routePattern}</p>
              <p className="text-xs text-slate-700">
                <strong>Auth:</strong> {p.authMode}
              </p>
              <p className="text-xs text-slate-600">
                <strong>Scope:</strong> {p.dataScope}
              </p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'test_accounts' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
          {canAssignRoles && (
            <form onSubmit={handleCreateTestAccount} className="grid gap-3 sm:grid-cols-4 items-end bg-slate-50 p-4 rounded-xl">
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Label</label>
                <input
                  value={testLabel}
                  onChange={(e) => setTestLabel(e.target.value)}
                  placeholder="QA Moderator"
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Email</label>
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="qa-mod@babbalexchange.com"
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-600">Assigned Role</label>
                <select
                  value={testRole}
                  onChange={(e) => setTestRole(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                >
                  <option value="member">member</option>
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-4 py-1.5 text-xs font-extrabold text-white hover:bg-teal-800"
              >
                <UserPlus className="h-3.5 w-3.5" /> Register Test Account
              </button>
            </form>
          )}
          <div className="divide-y divide-slate-100 text-xs">
            {testAccounts.length === 0 ? (
              <p className="text-slate-500">
                No test accounts registered yet. (Plaintext passwords are never stored or displayed.)
              </p>
            ) : (
              testAccounts.map((acc) => (
                <div key={String(acc.id)} className="flex items-center justify-between py-3">
                  <div>
                    <p className="font-bold text-slate-900">
                      {String(acc.label)} · <span className="font-mono text-teal-700">{String(acc.email)}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Role: {String(acc.assigned_role)} · Scope: {String(acc.portal_scope)}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700">
                    {String(acc.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {subTab === 'logs' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-slate-800">
            <Activity className="h-4 w-4 text-teal-600" /> Security &amp; RBAC Audit Trail
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            {auditLogs.length === 0 ? (
              <p className="text-slate-500">No audit events recorded yet.</p>
            ) : (
              auditLogs.map((log, idx) => (
                <div key={String(log.id || idx)} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-bold text-slate-900">{String(log.action)}</p>
                    <p className="text-[11px] text-slate-500">
                      Actor: {String(log.actor_role || log.actorRole || 'system')} · Target:{' '}
                      {String(log.entity_type || log.targetType || '')} {String(log.entity_id || log.targetId || '')}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">
                    {new Date(String(log.created_at || log.createdAt || Date.now())).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
