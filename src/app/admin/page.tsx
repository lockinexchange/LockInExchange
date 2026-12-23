'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  Archive,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Globe,
  GraduationCap,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  PauseCircle,
  PlayCircle,
  QrCode,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ALL_ADMIN_ROLES, hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';
import { AI_AGENTS } from '@/lib/ai-agents/registry';
import { ConnectedSocialAccount, SocialPlatform, SocialPostItem } from '@/lib/social/manager';
import { VaultStatus, VaultSubmission } from '@/lib/vault/state-machine';
import { SchoolApplication, SchoolAppStatus } from '@/lib/schools/types';
import { BRAND } from '@/lib/brand/config';
import { AdminMarketingEngine } from '@/components/AdminMarketingEngine';
import { AdminSchoolCrm } from '@/components/AdminSchoolCrm';
import { AdminAuthDiagnostics } from '@/components/AdminAuthDiagnostics';
import { AdminCmsManager } from '@/components/AdminCmsManager';
import { AdminRbacHub } from '@/components/AdminRbacHub';

type AdminTab = 'overview' | 'cms' | 'ame' | 'school_crm' | 'listings' | 'social' | 'vault' | 'schools' | 'rbac' | 'security';

interface AdminUser {
  id: string;
  email: string;
  roles: AdminRole[];
}

interface OverviewData {
  metrics: {
    totalListings: number;
    activeListings: number;
    pausedListings: number;
    exchangeListings: number;
    giveawayListings: number;
    totalProposals: number;
    completedProposals: number;
    giveawayRequests: number;
    totalExpAwarded: number;
    foundingExchangersCount: number;
    apiResponseMs: number;
  };
  analytics: {
    gtmId: string;
    ga4Id: string;
    canonicalDomain: string;
    piiGuardActive: boolean;
    zeroCashGuardActive: boolean;
  };
  listings: Array<{
    id: string;
    title: string;
    categoryName: string;
    listingIntention: 'EXCHANGE' | 'GIVE_AWAY';
    city: string;
    countryCode: string;
    ownerDisplayName: string;
    status: string;
    isGuest: boolean;
    createdAt: string;
  }>;
  regions: Array<{
    code: string;
    slug: string;
    name: string;
    flag: string;
    regionGroup: string;
    isEnabled: boolean;
    activeListingsCount: number;
    defaultDistanceUnit: string;
  }>;
}

export default function AdminDashboardPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [loginEmail, setLoginEmail] = useState('lockinexchange@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [activeRole, setActiveRole] = useState<AdminRole>('super_admin');
  const [tab, setTab] = useState<AdminTab>('overview');

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [accounts, setAccounts] = useState<ConnectedSocialAccount[]>([]);
  const [posts, setPosts] = useState<SocialPostItem[]>([]);
  const [metaInfo, setMetaInfo] = useState<{
    isConfigured: boolean;
    redirectUri: string;
    webhookUrl: string;
    verifyTokenConfigured: boolean;
  } | null>(null);
  const [webhookEvents, setWebhookEvents] = useState<
    Array<{
      id: string;
      object_type: string;
      event_summary: string;
      signature_verified: boolean;
      received_at: string;
    }>
  >([]);
  const [vaultItems, setVaultItems] = useState<VaultSubmission[]>([]);
  const [schoolApps, setSchoolApps] = useState<SchoolApplication[]>([]);

  // Social composer state
  const [caption, setCaption] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [contentType, setContentType] = useState<SocialPostItem['contentType']>('carousel');
  const [hashtagsInput, setHashtagsInput] = useState(BRAND.hashtags.join(' '));
  const [scheduledFor, setScheduledFor] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<SocialPlatform[]>([
    'instagram',
    'facebook',
    'linkedin',
  ]);
  const [ugcConsent, setUgcConsent] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null);

  async function checkSession() {
    try {
      const res = await fetch('/api/admin/auth');
      const data = await res.json();
      if (data.authenticated && data.user) {
        setAdminUser(data.user);
        setActiveRole(data.user.roles[0] || 'super_admin');
      } else {
        setAdminUser(null);
      }
    } catch {
      setAdminUser(null);
    } finally {
      setAuthChecked(true);
    }
  }

  async function loadAll() {
    const [ovRes, socRes, vltRes, schRes] = await Promise.all([
      fetch('/api/admin/overview').then((r) => (r.ok ? r.json() : null)),
      fetch('/api/social').then((r) => r.json()),
      fetch('/api/vault?scope=admin').then((r) => r.json()),
      fetch('/api/school-applications?scope=admin').then((r) => r.json()),
    ]);
    if (ovRes) setOverview(ovRes);
    setAccounts(socRes.accounts || []);
    setPosts(socRes.posts || []);
    if (socRes.meta) setMetaInfo(socRes.meta);
    setWebhookEvents(socRes.webhookEvents || []);
    setVaultItems(vltRes.items || []);
    setSchoolApps(schRes.applications || []);
  }

  useEffect(() => {
    checkSession();
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get('tab') === 'social') setTab('social');
      const connectedMsg = sp.get('meta_connected');
      const errorMsg = sp.get('meta_error');
      if (connectedMsg) setStatusMsg(connectedMsg);
      else if (errorMsg) setStatusMsg(`Meta Connection Notice: ${errorMsg}`);
    }
  }, []);

  useEffect(() => {
    if (adminUser) {
      loadAll();
    }
  }, [adminUser]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Sign in failed.');
      } else {
        setAdminUser(data.user);
        setActiveRole(data.user.roles[0] || 'super_admin');
        setLoginPassword('');
      }
    } catch {
      setLoginError('Network error while signing in.');
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAdminUser(null);
    setOverview(null);
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordMsg(null);
    const res = await fetch('/api/admin/auth', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    setPasswordMsg(res.ok ? 'Password updated in Supabase Auth.' : data.error || 'Update failed.');
    if (res.ok) setNewPassword('');
  }

  async function moderateListing(listingId: string, nextStatus: 'active' | 'paused' | 'removed') {
    setStatusMsg(null);
    const res = await fetch('/api/admin/overview', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, nextStatus }),
    });
    const data = await res.json();
    setStatusMsg(res.ok ? `Listing updated to "${nextStatus}".` : data.error);
    loadAll();
  }

  async function transitionVault(id: string, nextStatus: VaultStatus, allocatedEventTitle?: string) {
    setStatusMsg(null);
    const res = await fetch('/api/vault', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id,
        nextStatus,
        actorRole: activeRole,
        actorId: adminUser?.id || `staff-${activeRole}`,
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
    const tags = hashtagsInput
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const res = await fetch('/api/social', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: activeRole,
        platforms: selectedPlatforms,
        contentType,
        caption,
        mediaUrl: mediaUrl.trim() || undefined,
        hashtags: tags.length ? tags : [...BRAND.hashtags],
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        hasMedia: Boolean(mediaUrl.trim()) || contentType !== 'text',
        ugcConsentVerified: ugcConsent,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setCaption('');
      setMediaUrl('');
      setScheduledFor('');
      setStatusMsg(
        scheduledFor
          ? 'Post scheduled in your Social Media Calendar.'
          : 'Post submitted to the Approval Queue.'
      );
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

  async function deleteSocialPost(postId: string) {
    await fetch(`/api/social?id=${encodeURIComponent(postId)}`, { method: 'DELETE' });
    setStatusMsg('Social post removed from queue.');
    loadAll();
  }

  // Loading state
  if (!authChecked) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4">
        <div className="text-center text-xs font-semibold text-slate-500">
          Verifying administrator session…
        </div>
      </div>
    );
  }

  // Unauthenticated Login Gate
  if (!adminUser) {
    return (
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center justify-center px-4 py-12">
        <div className="w-full rounded-3xl border border-[#E5E2DC] bg-white p-8 shadow-xl">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-[#FF5733]">
            <ShieldCheck className="h-4 w-4" />
            {BRAND.name} Operations
          </div>
          <h1 className="font-display mt-2 text-2xl font-extrabold text-[#0B1120]">
            Super Admin Sign In
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Authorized staff only. Sessions are verified against Supabase Auth and `user_roles`.
          </p>

          {loginError && (
            <div className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700">Admin Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="lockinexchange@gmail.com"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0B1120] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter your admin password"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0B1120] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B1120] py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" />
              {loginLoading ? 'Verifying…' : 'Sign In to Admin Panel'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const canModerate = hasPermission([activeRole], 'listings:moderate');
  const canAdjustExp = hasPermission([activeRole], 'ex_ledger:adjust');
  const canSuperviseAi = hasPermission([activeRole], 'ai_agents:supervise');
  const canManageSocial = hasPermission([activeRole], 'social:manage');
  const canVaultReview = hasPermission([activeRole], 'vault:review');
  const canVaultIntake = hasPermission([activeRole], 'vault:intake');
  const canManageSchools = hasPermission([activeRole], 'schools:manage');
  const connectedSocialCount = accounts.filter((a) => a.connectionStatus === 'connected').length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-24">
      {/* Top Operations Header */}
      <div className="flex flex-col gap-4 rounded-3xl bg-[#0B1120] p-6 text-white sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF5733]">
            <ShieldCheck className="h-4 w-4" /> Authenticated Super Admin · {adminUser.email}
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold">{BRAND.name} Command Centre</h1>
          <p className="text-xs text-slate-400">
            Site Performance · Listings & Regions · Social Media Studio · Vault Custody · Schools · Security
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl bg-white/10 px-3 py-2 text-xs">
            <label className="block text-[10px] font-bold uppercase text-slate-300">
              Active Role View
            </label>
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as AdminRole)}
              className="mt-0.5 rounded-lg bg-slate-800 px-2.5 py-1 font-bold text-[#14B8A6] focus:outline-none"
            >
              {(adminUser?.roles?.length ? adminUser.roles : ALL_ADMIN_ROLES.slice(0, 0)).map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-red-600"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3 text-xs font-bold">
        {[
          { id: 'overview', label: 'Overview & Performance' },
          { id: 'cms', label: 'Homepage CMS' },
          { id: 'ame', label: 'Marketing Engine (AME)' },
          { id: 'school_crm', label: 'School CRM & SEO' },
          { id: 'listings', label: `Listings & Regions (${overview?.metrics.totalListings ?? 0})` },
          { id: 'social', label: `Social Media & Scheduler (${posts.length})` },
          { id: 'vault', label: `Exchange Vault (${vaultItems.length})` },
          { id: 'schools', label: `Official Schools (${schoolApps.length})` },
          { id: 'rbac', label: 'RBAC & Live Audit' },
          { id: 'security', label: 'AI, RBAC & Password' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AdminTab)}
            className={`rounded-xl px-4 py-2 transition ${
              tab === t.id
                ? 'bg-[#0B1120] text-white'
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

      {/* 1. OVERVIEW & SITE PERFORMANCE */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Active Listings',
                value: String(overview?.metrics.activeListings ?? '—'),
                sub: `${overview?.metrics.exchangeListings ?? 0} Exchange · ${overview?.metrics.giveawayListings ?? 0} Give Away`,
              },
              {
                label: 'Exchanges & Requests',
                value: String(
                  (overview?.metrics.totalProposals ?? 0) + (overview?.metrics.giveawayRequests ?? 0)
                ),
                sub: `${overview?.metrics.completedProposals ?? 0} completed · ${overview?.metrics.totalExpAwarded ?? 0} ExP`,
              },
              {
                label: 'Founding Exchangers',
                value: `${overview?.metrics.foundingExchangersCount ?? 0} / 1,000`,
                sub: 'Verified participation progress',
              },
              {
                label: 'Social Channels Ready',
                value: `${connectedSocialCount} / ${accounts.length || 5}`,
                sub: `${posts.length} queued/scheduled posts`,
              },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                  <span>{k.label}</span>
                  <BarChart3 className="h-4 w-4 text-[#0D9488]" />
                </div>
                <p className="mt-2 text-2xl font-black text-[#0B1120]">{k.value}</p>
                <p className="mt-1 text-[11px] text-slate-500">{k.sub}</p>
              </div>
            ))}
          </div>

          {/* Site Performance & External Analytics Links */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Activity className="h-4 w-4 text-[#FF5733]" /> Live Site Performance & Tracking
              </h2>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Google Analytics 4</span>
                  <p className="mt-1 font-mono font-bold text-[#0B1120]">
                    {overview?.analytics.ga4Id || 'G-MN8QWGRQ43'}
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-700">Active · PII Guard ON</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Google Tag Manager</span>
                  <p className="mt-1 font-mono font-bold text-[#0B1120]">
                    {overview?.analytics.gtmId || 'GTM-KQKG2C3T'}
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-700">Container Loaded</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">API Response Time</span>
                  <p className="mt-1 font-mono font-bold text-[#0B1120]">
                    {overview?.metrics.apiResponseMs ?? 1} ms
                  </p>
                  <span className="text-[10px] font-semibold text-emerald-700">Healthy</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <span className="text-[10px] font-bold uppercase text-slate-500">Zero-Cash Policy</span>
                  <p className="mt-1 font-bold text-[#0B1120]">Enforced</p>
                  <span className="text-[10px] font-semibold text-emerald-700">DB + API Guard Active</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-bold">
                <a
                  href="https://analytics.google.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] px-3.5 py-2 text-white hover:bg-slate-800"
                >
                  Open GA4 Traffic Reports <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://search.google.com/search-console"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Google Search Console <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <a
                  href="https://vercel.com/lockinexchange/lockinexchange"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-slate-700 hover:bg-slate-50"
                >
                  Vercel Speed & Logs <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </section>

            {/* Regional Distribution */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Globe className="h-4 w-4 text-[#0D9488]" /> Global Regional Coverage
              </h2>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {(overview?.regions || []).map((r) => (
                  <div
                    key={r.code}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2"
                  >
                    <span className="font-semibold text-slate-800">
                      {r.flag} {r.name}
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#0D9488]">
                      {r.activeListingsCount} live
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* 1B. AUTONOMOUS MARKETING ENGINE (AME) */}
      {tab === 'ame' && <AdminMarketingEngine />}

      {/* 2. LISTINGS & MODERATION */}
      {tab === 'listings' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
              <Layers className="h-5 w-5 text-[#FF5733]" /> All Listings & Moderation Controls
            </h2>
            <span className="text-xs font-semibold text-slate-500">
              {canModerate ? 'Moderation Enabled' : 'Read-Only Role'}
            </span>
          </div>

          <div className="space-y-2.5">
            {(overview?.listings || []).map((l) => (
              <div
                key={l.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase text-white ${
                        l.listingIntention === 'GIVE_AWAY' ? 'bg-[#0D9488]' : 'bg-[#FF5733]'
                      }`}
                    >
                      {l.listingIntention === 'GIVE_AWAY' ? 'Give Away' : 'Exchange'}
                    </span>
                    <Link
                      href={`/listings/${l.id}`}
                      target="_blank"
                      className="font-extrabold text-[#0B1120] hover:underline"
                    >
                      {l.title}
                    </Link>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        l.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : l.status === 'paused'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-red-50 text-red-700'
                      }`}
                    >
                      {l.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {l.categoryName} · {l.city} ({l.countryCode}) · Owner: {l.ownerDisplayName}
                    {l.isGuest ? ' (Guest)' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {l.status !== 'active' && (
                    <button
                      type="button"
                      disabled={!canModerate}
                      onClick={() => moderateListing(l.id, 'active')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white disabled:opacity-40"
                    >
                      <PlayCircle className="h-3.5 w-3.5" /> Activate
                    </button>
                  )}
                  {l.status === 'active' && (
                    <button
                      type="button"
                      disabled={!canModerate}
                      onClick={() => moderateListing(l.id, 'paused')}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 font-bold text-slate-950 disabled:opacity-40"
                    >
                      <PauseCircle className="h-3.5 w-3.5" /> Pause
                    </button>
                  )}
                  {l.status !== 'removed' && (
                    <button
                      type="button"
                      disabled={!canModerate}
                      onClick={() => moderateListing(l.id, 'removed')}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 font-bold text-white disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
            {schoolApps.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
                No official EX Changeable School applications have been submitted yet. Prospective
                schools for outreach are managed separately in the <strong>School CRM & SEO</strong>{' '}
                tab.
              </div>
            )}
          </div>
        </section>
      )}

      {/* 1b. HOMEPAGE CMS & DYNAMIC BANNERS */}
      {tab === 'cms' && <AdminCmsManager />}

      {/* 5b. NATIONAL SCHOOL INTELLIGENCE CRM & SEO AUDIT */}
      {tab === 'school_crm' && <AdminSchoolCrm />}

      {/* 3. SOCIAL MEDIA STUDIO & SCHEDULER */}
      {tab === 'social' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
                  <Share2 className="h-5 w-5 text-[#0D9488]" /> Connect Social Media Accounts (Official APIs)
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Connect your official Facebook Page &amp; Instagram Business Account via Meta OAuth, then publish or schedule directly.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="/api/social/meta/connect"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-slate-800"
                >
                  <Share2 className="h-3.5 w-3.5 text-[#14B8A6]" />
                  Connect Facebook &amp; Instagram (Meta OAuth)
                </a>
                <a
                  href="/api/social/tiktok/connect"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#E64622]"
                >
                  <Share2 className="h-3.5 w-3.5 text-white" />
                  Connect TikTok (Login Kit)
                </a>
                <a
                  href="/api/social/linkedin/connect?mode=org"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#004182]"
                >
                  <Share2 className="h-3.5 w-3.5 text-white" />
                  Connect LinkedIn Company Page
                </a>
                <a
                  href="/api/social/youtube/connect"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DC2626] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#B91C1C]"
                >
                  <Share2 className="h-3.5 w-3.5 text-white" />
                  Connect YouTube (Shorts)
                </a>
                {accounts.some(
                  (a) => (a.platform === 'facebook' || a.platform === 'instagram') && a.connectionStatus === 'connected'
                ) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/social/meta/disconnect', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ platform: 'meta' }),
                      });
                      setStatusMsg('Disconnected Facebook & Instagram accounts.');
                      loadAll();
                    }}
                    className="rounded-xl border border-red-200 px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    Disconnect Meta
                  </button>
                )}
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {accounts.map((acc) => (
                <div key={acc.platform} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#0B1120]">{acc.displayName}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        acc.connectionStatus === 'connected'
                          ? 'bg-emerald-50 text-emerald-700'
                          : acc.connectionStatus === 'expired'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {acc.connectionStatus === 'expired'
                        ? 'expired — reconnect'
                        : acc.connectionStatus === 'needs_reconnect'
                          ? 'company scope needed'
                          : acc.connectionStatus.replaceAll('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{acc.accountHandle}</p>
                  <p className="text-[11px] text-slate-600">{acc.capabilities.join(' · ')}</p>
                  {acc.note && (
                    <p className="rounded-lg bg-amber-50 p-2 text-[10px] font-semibold text-amber-800">
                      {acc.note}
                    </p>
                  )}
                  <p className="rounded-lg bg-slate-50 p-2 font-mono text-[10px] text-slate-600">
                    Env vars: {acc.requiredEnvVars.join(', ')}
                  </p>
                </div>
              ))}
            </div>

            {/* Meta Developer & Webhook Setup Panel (MCP / Dashboard Ready) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-extrabold text-[#0B1120]">
                  Meta Developer App &amp; Webhook Endpoints (Ready for Meta Dashboard / MCP)
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    metaInfo?.isConfigured
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {metaInfo?.isConfigured
                    ? 'META_APP_ID & SECRET Configured'
                    : 'Awaiting META_APP_ID & META_APP_SECRET in Vercel'}
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <span className="block text-[10px] font-bold uppercase text-slate-500">
                    OAuth Redirect URI (Add in Meta App → Facebook Login)
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-[11px] text-[#0B1120]">
                      {metaInfo?.redirectUri || 'https://www.babbalexchange.com/api/social/meta/callback'}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          metaInfo?.redirectUri || 'https://www.babbalexchange.com/api/social/meta/callback'
                        );
                        setStatusMsg('Copied OAuth Redirect URI!');
                      }}
                      className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold hover:bg-slate-50"
                    >
                      Copy
                    </button>
                  </div>
                </div>
                <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
                  <span className="block text-[10px] font-bold uppercase text-slate-500">
                    Webhook Callback URL (Use with Meta Dashboard or devtools_webhook_manage)
                  </span>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-[11px] text-[#0B1120]">
                      {metaInfo?.webhookUrl || 'https://www.babbalexchange.com/api/webhooks/meta'}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(
                          metaInfo?.webhookUrl || 'https://www.babbalexchange.com/api/webhooks/meta'
                        );
                        setStatusMsg('Copied Meta Webhook Callback URL!');
                      }}
                      className="shrink-0 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-bold hover:bg-slate-50"
                    >
                      Copy
                    </button>
                  </div>
                </div>
              </div>
              {webhookEvents.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <span className="block text-[10px] font-bold uppercase text-slate-500">
                    Recent Verified Meta Webhook Events
                  </span>
                  {webhookEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-1.5 text-[11px] ring-1 ring-slate-200"
                    >
                      <span className="font-semibold text-slate-700">{ev.event_summary}</span>
                      <span className="font-mono text-[10px] text-slate-500">
                        {ev.signature_verified ? 'HMAC OK' : 'Unverified'} ·{' '}
                        {new Date(ev.received_at).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Composer + Scheduler */}
            <form
              onSubmit={createSocialDraft}
              className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-5"
            >
              <h3 className="text-sm font-extrabold text-[#0B1120]">
                Create & Schedule Social Post
              </h3>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Target Channels
                </label>
                <div className="mt-1.5 flex flex-wrap gap-2 text-xs">
                  {(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'] as SocialPlatform[]).map(
                    (pl) => (
                      <label
                        key={pl}
                        className="flex cursor-pointer items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold capitalize"
                      >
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Content Format
                  </label>
                  <select
                    value={contentType}
                    onChange={(e) => setContentType(e.target.value as SocialPostItem['contentType'])}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                  >
                    <option value="image">Single Image</option>
                    <option value="carousel">Carousel</option>
                    <option value="reel">Reel / Video</option>
                    <option value="short">YouTube Short</option>
                    <option value="story_highlight">Story Highlight</option>
                    <option value="text">Text Update</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase text-slate-500">
                    Schedule Date/Time (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={scheduledFor}
                    onChange={(e) => setScheduledFor(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Post Caption
                </label>
                <textarea
                  required
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write your Babbal Exchange story, featured swap, or Give Away highlight..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Public Image URL (Required for Instagram, optional for Facebook)
                </label>
                <input
                  type="url"
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  placeholder="https://www.babbalexchange.com/..."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase text-slate-500">
                  Hashtags
                </label>
                <input
                  type="text"
                  value={hashtagsInput}
                  onChange={(e) => setHashtagsInput(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>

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
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E64622] disabled:opacity-40"
              >
                <Send className="h-3.5 w-3.5" />
                {scheduledFor ? 'Schedule Post' : 'Save to Approval Queue'}
              </button>
            </form>

            {/* Content Calendar & Queue */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-7">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Calendar className="h-4 w-4 text-[#0D9488]" /> Content Calendar & Publish Queue
              </h3>
              <div className="space-y-3">
                {posts.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold uppercase text-[#0D9488]">
                        {p.platforms.join(' · ')} ({p.contentType})
                      </span>
                      <div className="flex items-center gap-2">
                        {p.scheduledFor && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                            <Clock className="h-3 w-3" />
                            {new Date(p.scheduledFor).toLocaleString()}
                          </span>
                        )}
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                          {p.status.replace('_', ' ')}
                        </span>
                      </div>
                    </div>
                    <p className="text-slate-700">{p.caption}</p>
                    {p.hashtags?.length > 0 && (
                      <p className="text-[11px] font-medium text-[#0D9488]">{p.hashtags.join(' ')}</p>
                    )}
                    {p.publishLog && (
                      <p className="rounded-lg bg-red-50 p-2 text-[11px] font-semibold text-red-700">
                        {p.publishLog}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(p.status === 'pending_approval' || p.status === 'scheduled') && (
                        <button
                          type="button"
                          disabled={!canManageSocial}
                          onClick={() => updatePostStatus(p.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          <CheckCircle2 className="h-3 w-3" /> Approve
                        </button>
                      )}
                      {(p.status === 'approved' || p.status === 'scheduled') && (
                        <button
                          type="button"
                          disabled={!canManageSocial}
                          onClick={() => updatePostStatus(p.id, 'published')}
                          className="rounded-lg bg-[#0B1120] px-3 py-1 text-[11px] font-bold text-white disabled:opacity-40"
                        >
                          Publish Now via API
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(
                            `${p.caption}\n\n${(p.hashtags || []).join(' ')}`
                          );
                          setStatusMsg('Caption & hashtags copied to clipboard for instant posting!');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3 w-3" /> Copy Text
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSocialPost(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. EXCHANGE VAULT */}
      {tab === 'vault' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
              <Archive className="h-5 w-5 text-[#0D9488]" /> Exchange Vault Custody & Inventory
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
                    <span className="font-extrabold text-[#0B1120]">{item.title}</span>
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
                      className="rounded-lg bg-[#0B1120] px-3 py-1 font-bold text-white disabled:opacity-40"
                    >
                      Mark Inspected
                    </button>
                  )}
                  {item.status === 'inspected' && (
                    <button
                      type="button"
                      disabled={!canVaultIntake}
                      onClick={() => transitionVault(item.id, 'stored')}
                      className="rounded-lg bg-[#0B1120] px-3 py-1 font-bold text-white disabled:opacity-40"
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
            {schoolApps.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
                No official EX Changeable School applications have been submitted yet. Prospective
                schools for outreach are managed separately in the <strong>School CRM & SEO</strong>{' '}
                tab.
              </div>
            )}
          </div>
        </section>
      )}

      {/* 1b. HOMEPAGE CMS & DYNAMIC BANNERS */}
      {tab === 'cms' && <AdminCmsManager />}

      {/* 5b. NATIONAL SCHOOL INTELLIGENCE CRM & SEO AUDIT */}
      {tab === 'school_crm' && <AdminSchoolCrm />}

      {/* 5. SCHOOLS */}
      {tab === 'schools' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
            <GraduationCap className="h-5 w-5 text-amber-600" /> EX Changeable School Applications
          </h2>
          <div className="space-y-3">
            {schoolApps.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-[#0B1120]">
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
            {schoolApps.length === 0 && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-xs text-slate-600">
                No official EX Changeable School applications have been submitted yet. Prospective
                schools for outreach are managed separately in the <strong>School CRM & SEO</strong>{' '}
                tab.
              </div>
            )}
          </div>
        </section>
      )}

      {/* 1b. HOMEPAGE CMS & DYNAMIC BANNERS */}
      {tab === 'cms' && <AdminCmsManager />}

      {/* 5b. NATIONAL SCHOOL INTELLIGENCE CRM & SEO AUDIT */}
      {tab === 'school_crm' && <AdminSchoolCrm />}

      {tab === 'rbac' && (
        <AdminRbacHub canAssignRoles={hasPermission(adminUser.roles, 'roles:assign')} />
      )}

      {/* 6. AI AGENTS, RBAC & CHANGE PASSWORD */}
      {tab === 'security' && (
        <div className="space-y-6">
          <AdminAuthDiagnostics />
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
              <KeyRound className="h-5 w-5 text-[#FF5733]" /> Change Super Admin Password
            </h2>
            <form onSubmit={handleChangePassword} className="flex flex-wrap items-end gap-3">
              <div className="min-w-[220px] flex-1">
                <label className="block text-xs font-bold text-slate-600">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                />
              </div>
              <div className="min-w-[240px] flex-1">
                <label className="block text-xs font-bold text-slate-600">
                  New Password for {adminUser.email} (min 10 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={10}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter a strong new password"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-slate-800"
              >
                Update Password
              </button>
            </form>
            {passwordMsg && <p className="text-xs font-bold text-[#0D9488]">{passwordMsg}</p>}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
                <Bot className="h-5 w-5 text-[#0D9488]" /> Controlled AI Agents
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {canSuperviseAi ? 'Supervisor Access Active' : 'Read-Only View'}
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {AI_AGENTS.map((agent) => (
                <div key={agent.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#0B1120]">{agent.name}</span>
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
                  mod.allowed
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-slate-200 bg-slate-100 opacity-70'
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
        </div>
      )}
    </div>
  );
}
