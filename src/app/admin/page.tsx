'use client';

import { useState } from 'react';
import { Bot, ShieldCheck, BarChart3, Share2, Lock } from 'lucide-react';
import { ALL_ADMIN_ROLES, hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';
import { AI_AGENTS } from '@/lib/ai-agents/registry';

export default function AdminDashboardPage() {
  const [activeRole, setActiveRole] = useState<AdminRole>('super_admin');

  const kpis = [
    { label: 'Active Listings', value: '1,248', sub: 'Community: 1,106 · Business: 142' },
    { label: 'Completed Exchanges', value: '489', sub: 'Completion Rate: 68.4%' },
    { label: 'Total EXs Awarded', value: '64,200', sub: 'Immutable Ledger Verified' },
    { label: 'Founding Exchangers', value: '342 / 1,000', sub: 'Verified Eligible' },
  ];

  const canModerate = hasPermission([activeRole], 'listings:moderate');
  const canAdjustEx = hasPermission([activeRole], 'ex_ledger:adjust');
  const canSuperviseAi = hasPermission([activeRole], 'ai_agents:supervise');
  const canManageSocial = hasPermission([activeRole], 'social:manage');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="flex flex-col gap-4 rounded-3xl bg-slate-900 p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Central Administration & BI Panel
          </span>
          <h1 className="mt-1 text-2xl font-extrabold">LOCK IN EXCHANGE Operations</h1>
          <p className="text-xs text-slate-400">14-Role RBAC · Internal PostgreSQL KPIs · AI & Social Governance</p>
        </div>

        <div className="rounded-xl bg-white/10 p-3 text-xs">
          <label className="block text-[10px] font-bold uppercase text-slate-300">Simulate Staff Role (RBAC)</label>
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

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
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

      {/* RBAC Permission Gate Preview */}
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

      {/* AI Agents 3-Tier Governance */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
            <Bot className="h-5 w-5 text-teal-600" /> AI Agent Operations & Human Boundaries
          </h2>
          <span className="text-xs font-semibold text-slate-500">8 Specialized Agents</span>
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

      {/* Social Media Content Queue */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900">
          <Share2 className="h-5 w-5 text-teal-600" /> Social Media Approval Queue (Official OAuth Only)
        </h2>
        <p className="text-xs text-slate-600">
          All user-generated stories and student media require explicit consent verification and
          human approval before publishing to Instagram, Facebook, TikTok, YouTube, or LinkedIn.
        </p>
      </section>
    </div>
  );
}
