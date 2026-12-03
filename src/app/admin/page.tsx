'use client';

import { useEffect, useState } from 'react';
import {
  Archive,
  Bot,
  ShieldCheck,
  BarChart3,
  Share2,
  Lock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Send,
  GraduationCap,
  QrCode,
} from 'lucide-react';
import { ALL_ADMIN_ROLES, hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';
import { AI_AGENTS } from '@/lib/ai-agents/registry';
import { ConnectedSocialAccount, SocialPlatform, SocialPostItem } from '@/lib/social/manager';
import { VaultStatus, VaultSubmission } from '@/lib/vault/state-machine';
import { SchoolApplication, SchoolAppStatus } from '@/lib/schools/types';
import { BRAND } from '@/lib/brand/config';

type AdminTab = 'overview' | 'vault' | 'schools' | 'social' | 'ai' | 'rbac';

export default function AdminDashboardPage() {
  const [activeRole, setActiveRole] = useState<AdminRole>('super_admin');
  const [tab, setTab] = useState<AdminTab>('overview');

  const [accounts, setAccounts] = useState<ConnectedSocialAccount[]>([]);
  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [vaultItems, setVaultItems] = useState<VaultSubmission[]>([]);
  const [schoolApps, setSchoolApps] = useState<SchoolApplication[]>([]);

  const [caption, setCaption] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(['instagram', 'linkedin']);
  const [ugcConsent, setUgcConsent] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function loadAll() {
    const [socRes, vltRes, schRes] = await Promise.all([
      fetch('/api/social').then((r) => r.json()),
      fetch('/api/vault?scope=admin').then((r) => r.json()),
      fetch('/api/school-applications?scope=admin').then((r) => r.json()),
    ]);
    setAccounts(socRes.accounts || []);
    setPosts(socRes.posts || []);
    setVaultItems(vltRes.items || []);
    setSchoolApps(schRes.applications || []);
  }

  useEffect(() => {
    loadAll();
  }, []);

  const canModerate = hasPermission([activeRole], 'listings:moderate');
  const canAdjustExp = hasPermission([activeRole], 'ex_ledger:adjust');
  const canSuperviseAi = hasPermission([activeRole], 'ai_agents:supervise');
  const canManageSocial = hasPermission([activeRole], 'social:manage');
  const canVaultReview = hasPermission([activeRole], 'vault:review');
  const canVaultIntake = hasPermission([activeRole], 'vault:intake');
  const canManageSchools = hasPermission([activeRole], 'schools:manage');

  async function transitionVault(id: string, nextStatus: VaultStatus, allocatedEventTitle?: string) {
    setStatusMsg(null);
    const res = await fetch('/api/vault', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        nextStatus,
        actorRole: activeRole,
        actorId: `staff-${activeRole}`,
        allocatedEventTitle,
      }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `Vault item updated to "${nextStatus}".` : data.error);
    loadAll();
  }

  async function transitionSchool(id: string, nextStatus: SchoolAppStatus) {
    setStatusMsg(null);
    const res = await fetch('/api/school-applications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, nextStatus, actorRole: activeRole }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `School application updated to "${nextStatus}".` : data.error);
    loadAll();
  }

  async function createSocialDraft(e: React.FormEvent) {
    e.preventDefault();
    setStatusMsg(null);
    const res = await fetch('/api/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: activeRole,
        platforms: selectedPlatforms,
        contentType: 'carousel',
        caption,
        hashtags: [...BRAND.hashtags],
        ugcConsentVerified: ugcConsent,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCaption('');
      setStatusMsg('Post submitted to the Approval Queue.');
      loadAll();
    } else {
      setStatusMsg(data.error);
    }
  }

  async function updatePostStatus(postId: string, nextStatus: SocialPostItem['status']) {
    setStatusMsg(null);
    const res = await fetch('/api/social', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: activeRole, postId, nextStatus }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `Post marked as ${nextStatus}.` : data.error || 'Action blocked');
    loadAll();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <div className="flex flex-col gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Unified Administration Panel
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold">{BRAND.name} Operations</h1>
          <p className="text-xs text-slate-400">
            18-Role RBAC · Exchange Vault Custody · School Approvals · Social Centre · ExP & AI
          </p>
        </div>

        <div className="rounded-xl bg-white/10 p-3 text-xs">
          <label className="block text-[10px] font-bold uppercase text-slate-300">
            Active Staff Role (RBAC)
          </label>
          <select
            value={activeRole}
            onChange={(e) => setActiveRole(e.target.value as AdminRole)}
            className="mt-1 rounded-lg bg-slate-800 px-3 py-1.5 font-bold text-amber-300 focus:outline-none"
          >
            {ALL_ADMIN_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs font-bold">
        {[
          { id: 'overview', label: 'Overview & KPIs' },
          { id: 'vault', label: `Exchange Vault (${vaultItems.length})` },
          { id: 'schools', label: `School Applications (${schoolApps.length})` },
          { id: 'social', label: 'Marketing & Social Media' },
          { id: 'ai', label: 'AI Agents & Boundaries' },
          { id: 'rbac', label: 'RBAC Matrix' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AdminTab)}
            className={`rounded-xl px-4 py-2 transition ${
              tab === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {statusMsg}
        </div>
      )}

      {tab === 'overview' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Active Listings', value: '6', sub: 'Zero-cash validated' },
            { label: 'Vault Items Tracked', value: String(vaultItems.length), sub: 'QR & custody audited' },
            { label: 'School Applications', value: String(schoolApps.length), sub: 'Safeguarding enforced' },
            { label: 'Social OAuth Accounts', value: '0 / 5', sub: 'Awaiting official OAuth keys' },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>{k.label}</span>
                <BarChart3 className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2 text-2xl font-black text-slate-900">{k.value}</p>
              <p className="mt-1 text-[11px] text-slate-500">{k.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* EXCHANGE VAULT ADMINISTRATION */}
      {tab === 'vault' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Archive className="h-5 w-5 text-teal-600" /> Exchange Vault Custody & Inventory
            </h2>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <QrCode className="h-4 w-4" /> Staff-Only Physical Intake
            </span>
          </div>

          <div className="space-y-3">
            {vaultItems.map((item) => (
              <div key={item.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-slate-900">{item.title}</span>
                    <span className="ml-2 font-mono text-[11px] text-slate-500">
                      {item.submissionRef} {item.inventoryId ? `· ${item.inventoryId}` : ''}
                    </span>
                  </div>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                    {item.status.replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-600">
                  Owner: <strong>{item.ownerName}</strong> · {item.city}
                  {item.storageLocationPrivate ? ` · Storage: ${item.storageLocationPrivate}` : ''}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {item.status === 'submission_requested' && (
                    <button
                      type="button"
                      disabled={!canVaultReview}
                      onClick={() => transitionVault(item.id, 'approved')}
                      className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Approve for Drop-off
                    </button>
                  )}
                  {item.status === 'approved' && (
                    <button
                      type="button"
                      disabled={!canVaultIntake}
                      onClick={() => transitionVault(item.id, 'physically_received')}
                      className="rounded-lg bg-teal-700 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Record Physical Intake & Generate QR
                    </button>
                  )}
                  {item.status === 'physically_received' && (
                    <button
                      type="button"
                      disabled={!canVaultIntake}
                      onClick={() => transitionVault(item.id, 'inspected')}
                      className="rounded-lg bg-slate-900 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Mark Inspected
                    </button>
                  )}
                  {item.status === 'inspected' && (
                    <button
                      type="button"
                      disabled={!canVaultIntake}
                      onClick={() => transitionVault(item.id, 'stored')}
                      className="rounded-lg bg-slate-900 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Move to Stored Inventory
                    </button>
                  )}
                  {item.status === 'stored' && (
                    <button
                      type="button"
                      onClick={() =>
                        transitionVault(
                          item.id,
                          'allocated_to_event',
                          'EX Changeable Kathmandu — Household & Tech Market'
                        )
                      }
                      className="rounded-lg bg-amber-500 px-3 py-1 font-bold text-slate-950"
                    >
                      Allocate to EX Changeable Event
                    </button>
                  )}
                  {item.status === 'allocated_to_event' && (
                    <>
                      <button
                        type="button"
                        disabled={!canVaultIntake}
                        onClick={() => transitionVault(item.id, 'exchanged')}
                        className="rounded-lg bg-emerald-700 px-3 py-1 font-bold text-white disabled:opacity-40"
                      >
                        Record Authorised Exchange Handover
                      </button>
                      <button
                        type="button"
                        disabled={!canVaultIntake}
                        onClick={() => transitionVault(item.id, 'returned_to_owner')}
                        className="rounded-lg border border-slate-300 px-3 py-1 font-bold text-slate-700 disabled:opacity-40"
                      >
                        Return to Owner
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SCHOOL APPLICATIONS ADMINISTRATION */}
      {tab === 'schools' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <GraduationCap className="h-5 w-5 text-amber-600" /> EX Changeable School Applications
          </h2>
          <div className="space-y-3">
            {schoolApps.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">
                    {s.schoolName} ({s.city})
                  </span>
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-800">
                    {s.status.replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-600">
                  Coordinator: <strong>{s.coordinatorName}</strong> · Principal: {s.principalName} · Est.{' '}
                  {s.estimatedStudents} students
                </p>
                <p className="text-slate-500">{s.proposedActivities}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {s.status === 'submitted' && (
                    <button
                      type="button"
                      disabled={!canManageSchools}
                      onClick={() => transitionSchool(s.id, 'approved')}
                      className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Approve School
                    </button>
                  )}
                  {s.status === 'approved' && (
                    <button
                      type="button"
                      disabled={!canManageSchools}
                      onClick={() => transitionSchool(s.id, 'active')}
                      className="rounded-lg bg-teal-700 px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Activate EX Changeable School
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* SOCIAL MEDIA CENTRE */}
      {tab === 'social' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Share2 className="h-5 w-5 text-teal-600" /> Connected Accounts (Official APIs Only)
            </h2>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {accounts.map((acc) => (
                <div key={acc.platform} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">{acc.displayName}</span>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                      {acc.connectionStatus.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{acc.accountHandle}</p>
                  <p className="font-mono text-[10px] text-slate-400">
                    Requires: {acc.requiredEnvVars.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={createSocialDraft}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
            >
              <h3 className="text-sm font-extrabold text-slate-900">Create Social Post Draft</h3>
              <div className="flex flex-wrap gap-2 text-xs">
                {(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'] as SocialPlatform[]).map(
                  (pl) => (
                    <label key={pl} className="flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold capitalize">
                      <input
                        type="checkbox"
                        checked={selectedPlatforms.includes(pl)}
                        onChange={(e) =>
                          setSelectedPlatforms((prev) =>
                            e.target.checked ? [...prev, pl] : prev.filter((x) => x !== pl)
                          )
                        }
                      />
                      {pl}
                    </label>
                  )
                )}
              </div>
              <textarea
                required
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write caption for official social channels..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs"
              />
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={ugcConsent}
                  onChange={(e) => setUgcConsent(e.target.checked)}
                />
                UGC & safeguarding consent verified
              </label>
              <button
                type="submit"
                disabled={!canManageSocial}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" /> Submit for Approval
              </button>
            </form>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-7">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Calendar className="h-4 w-4 text-teal-600" /> Content Calendar & Approval Workflow
              </h3>
              <div className="space-y-3">
                {posts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold uppercase text-teal-700">
                        {p.platforms.join(' · ')} ({p.contentType})
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                        {p.status.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-slate-700">{p.caption}</p>
                    {p.publishLog && (
                      <p className="rounded-lg bg-red-50 p-2 text-[11px] font-semibold text-red-700">
                        {p.publishLog}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {p.status === 'pending_approval' && (
                        <button
                          type="button"
                          disabled={!canManageSocial}
                          onClick={() => updatePostStatus(p.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Approve
                        </button>
                      )}
                      {p.status === 'approved' && (
                        <button
                          type="button"
                          disabled={!canManageSocial}
                          onClick={() => updatePostStatus(p.id, 'published')}
                          className="rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          Publish via Official API
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
              <Bot className="h-5 w-5 text-teal-600" /> Controlled AI Agents (Vault Custody & ExP Ledger Restricted)
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {canSuperviseAi ? 'Supervisor Access Active' : 'Read-Only View'}
            </span>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {AI_AGENTS.map((agent) => (
              <div key={agent.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">{agent.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      agent.permissionTier === 'automatic'
                        ? 'bg-emerald-50 text-emerald-700'
                        : agent.permissionTier === 'approval_required'
                        ? 'bg-amber-50 text-amber-800'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {agent.permissionTier.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-600">{agent.purpose}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'rbac' && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6 text-xs">
          {[
            { name: 'Listing Moderation', allowed: canModerate },
            { name: 'Vault Review', allowed: canVaultReview },
            { name: 'Vault Physical Intake', allowed: canVaultIntake },
            { name: 'School Approvals', allowed: canManageSchools },
            { name: 'ExP Ledger Adjustments', allowed: canAdjustExp },
            { name: 'Social Publishing', allowed: canManageSocial },
          ].map((mod) => (
            <div
              key={mod.name}
              className={`rounded-2xl border p-4 ${
                mod.allowed ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-100 opacity-70'
              }`}
            >
              <div className="flex items-center justify-between font-bold">
                <span>{mod.name}</span>
                {!mod.allowed && <Lock className="h-3.5 w-3.5 text-slate-500" />}
              </div>
              <p className="mt-1 text-[11px]">{mod.allowed ? 'Granted' : 'Restricted'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
