'use client';

import { useEffect, useState } from 'react';
import {
  Bot,
  ShieldCheck,
  BarChart3,
  Share2,
  Lock,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Send,
} from 'lucide-react';
import { ALL_ADMIN_ROLES, hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';
import { AI_AGENTS } from '@/lib/ai-agents/registry';
import { ConnectedSocialAccount, SocialPlatform, SocialPostItem } from '@/lib/social/manager';

type AdminTab = 'overview' | 'social' | 'ai' | 'rbac';

export default function AdminDashboardPage() {
  const [activeRole, setActiveRole] = useState<AdminRole>('super_admin');
  const [tab, setTab] = useState<AdminTab>('overview');

  const [accounts, setAccounts] = useState<ConnectedSocialAccount[]>([]);
  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [caption, setCaption] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>(['instagram', 'linkedin']);
  const [ugcConsent, setUgcConsent] = useState(true);
  const [socialMsg, setSocialMsg] = useState<string | null>(null);

  async function loadSocial() {
    const res = await fetch('/api/social');
    const data = await res.json();
    setAccounts(data.accounts || []);
    setPosts(data.posts || []);
  }

  useEffect(() => {
    loadSocial();
  }, []);

  const canModerate = hasPermission([activeRole], 'listings:moderate');
  const canAdjustEx = hasPermission([activeRole], 'ex_ledger:adjust');
  const canSuperviseAi = hasPermission([activeRole], 'ai_agents:supervise');
  const canManageSocial = hasPermission([activeRole], 'social:manage');

  async function createSocialDraft(e: React.FormEvent) {
    e.preventDefault();
    setSocialMsg(null);
    const res = await fetch('/api/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: activeRole,
        platforms: selectedPlatforms,
        contentType: 'carousel',
        caption,
        hashtags: ['#LockInExchange', '#ExchangeNotBuy'],
        ugcConsentVerified: ugcConsent,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCaption('');
      setSocialMsg('Post submitted to the Approval Queue.');
      loadSocial();
    } else {
      setSocialMsg(data.error);
    }
  }

  async function updatePostStatus(postId: string, nextStatus: SocialPostItem['status']) {
    setSocialMsg(null);
    const res = await fetch('/api/social', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: activeRole, postId, nextStatus }),
    });
    const data = await res.json();
    if (res.ok) {
      setSocialMsg(`Post marked as ${nextStatus}.`);
    } else {
      setSocialMsg(data.error || 'Action blocked');
    }
    loadSocial();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Central Administration & Social Ops
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold">LOCK IN EXCHANGE Admin</h1>
          <p className="text-xs text-slate-400">
            14-Role RBAC · Official OAuth Social Centre · Controlled AI Agents · Operational BI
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
          { id: 'social', label: 'Marketing & Social Media Centre' },
          { id: 'ai', label: 'AI Agents & Boundaries' },
          { id: 'rbac', label: 'RBAC Permission Matrix' },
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

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Active Listings', value: '6', sub: 'Seeded local/demo + live DB ready' },
              { label: 'Categories Seeded', value: '20', sub: 'Synced to Supabase PostgreSQL' },
              { label: 'Founding Exchangers', value: '342 / 1,000', sub: 'Verified counter' },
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
        </div>
      )}

      {tab === 'social' && (
        <div className="space-y-6">
          {socialMsg && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {socialMsg}
            </div>
          )}

          {/* Connected Accounts */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                <Share2 className="h-5 w-5 text-teal-600" /> Connected Accounts (Official APIs Only)
              </h2>
              <span className="text-[11px] font-semibold text-slate-500">
                Tokens stored server-side only
              </span>
            </div>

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
                  <p className="text-[11px] text-slate-600">
                    <strong>Capabilities:</strong> {acc.capabilities.join(', ')}
                  </p>
                  <p className="font-mono text-[10px] text-slate-400">
                    Requires: {acc.requiredEnvVars.join(', ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Content Composer & Approval Queue */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={createSocialDraft}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
            >
              <h3 className="text-sm font-extrabold text-slate-900">Create Social Post Draft</h3>
              {!canManageSocial && (
                <p className="text-xs font-semibold text-red-600">
                  Current role ({activeRole}) cannot create or approve social posts.
                </p>
              )}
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
                placeholder="Write caption for official LOCK IN EXCHANGE social channels..."
                className="w-full rounded-xl border border-slate-200 p-3 text-xs"
              />
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={ugcConsent}
                  onChange={(e) => setUgcConsent(e.target.checked)}
                />
                UGC & safeguarding consent verified (no private PII / unconsented minor media)
              </label>
              <button
                type="submit"
                disabled={!canManageSocial}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" /> Submit for Approval
              </button>
            </form>

            {/* Content Calendar & Approval Queue */}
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
              <Bot className="h-5 w-5 text-teal-600" /> Controlled AI Agents (3 Permission Levels)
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
                <p className="text-[11px] font-medium text-teal-700">Latest: {agent.lastActionSummary}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {tab === 'rbac' && (
        <div className="grid gap-4 sm:grid-cols-4 text-xs">
          {[
            { name: 'Listing Moderation Queue', allowed: canModerate },
            { name: 'EXs Ledger Adjustments', allowed: canAdjustEx },
            { name: 'Social Media Publishing', allowed: canManageSocial },
            { name: 'AI Agent Supervision', allowed: canSuperviseAi },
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
              <p className="mt-1 text-[11px]">
                {mod.allowed ? 'Access Granted for ' + activeRole : 'Restricted for ' + activeRole}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
