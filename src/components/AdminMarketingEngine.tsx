'use client';

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  Cpu,
  ExternalLink,
  FolderOpen,
  Globe,
  HardDrive,
  Palette,
  PauseCircle,
  PlayCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Wand2,
} from 'lucide-react';
import { SocialPlatform } from '@/lib/social/manager';
import {
  CreativeTemplateId,
  CreativeTemplateSpec,
  PlatformPlacementSpec,
} from '@/lib/ame/creative-templates';
import { BrandDesignSystem } from '@/lib/ame/brand-intelligence';
import { MediaProviderInfo } from '@/lib/ame/media-providers';

type SubView = 'dashboard' | 'creative' | 'drive' | 'campaigns' | 'brand' | 'capabilities';

interface AmeStateResponse {
  settings: {
    is_initialized: boolean;
    autonomous_enabled: boolean;
    emergency_paused: boolean;
    ai_mode: 'LOCAL_FIRST' | 'HYBRID' | 'EXTERNAL_FALLBACK';
    preferred_provider: 'direct_official' | 'postiz';
    monthly_ai_budget_usd: number;
    weekly_frequency: Record<SocialPlatform, number>;
    pillar_allocation: Record<string, number>;
    last_website_sync_at: string | null;
    last_strategy_run_at: string | null;
  } | null;
  capabilities: Array<{
    platform: SocialPlatform;
    provider: string;
    supports_text: boolean;
    supports_single_image: boolean;
    supports_carousel: boolean;
    supports_video: boolean;
    supports_reel_short: boolean;
    supports_scheduled: boolean;
    supports_analytics: boolean;
    capability_notes: string;
  }>;
  knowledge: Array<{
    id: string;
    source_key: string;
    source_url: string;
    title: string;
    summary: string;
    content_hash: string;
    last_synced_at: string;
  }>;
  topics: Array<{
    id: string;
    topic_type: string;
    pillar: string;
    primary_keyword: string;
    question: string | null;
    destination_path: string;
    priority_score: number;
  }>;
  calendar: Array<{
    id: string;
    platform: SocialPlatform;
    pillar: string;
    format: string;
    aspect_ratio: string;
    template_id: string;
    title: string;
    caption: string;
    destination_url: string;
    status: string;
    qa_score: number;
    scheduled_for: string;
  }>;
  logs: Array<{
    id: string;
    agent_name: string;
    action: string;
    status: string;
    created_at: string;
  }>;
  brandSystem: BrandDesignSystem;
  templates: CreativeTemplateSpec[];
  placements?: PlatformPlacementSpec[];
  mediaProviders?: MediaProviderInfo[];
  googleDrive?: {
    isConfigured: boolean;
    isConnected: boolean;
    rootFolderId: string;
    rootFolderUrl: string;
    redirectUri: string;
  };
  campaigns?: Array<{
    id: string;
    slug: string;
    name: string;
    objective: string;
    category: string;
    audience_segment: string;
    landing_path: string;
    status: string;
  }>;
  driveAssets?: Array<{
    id: string;
    drive_file_id: string;
    web_view_link: string;
    filename: string;
    mime_type: string;
    file_size_bytes: number;
    width: number | null;
    height: number | null;
    aspect_ratio: string | null;
    asset_type: string;
    platform: string | null;
    provider: string;
    approval_status: string;
    created_at: string;
  }>;
  experiments?: Array<{
    id: string;
    hypothesis: string;
    variant_a: string;
    variant_b: string;
    primary_kpi: string;
    status: string;
    created_at: string;
  }>;
  providers: {
    directOfficial: { available: boolean; label: string };
    postiz: { available: boolean; label: string };
  };
}

export function AdminMarketingEngine() {
  const [data, setData] = useState<AmeStateResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [subView, setSubView] = useState<SubView>('dashboard');
  const [platformFilter, setPlatformFilter] = useState<SocialPlatform | 'all'>('all');

  // Setup Wizard state
  const [showWizard, setShowWizard] = useState(false);
  const [wizAiMode, setWizAiMode] = useState<'LOCAL_FIRST' | 'HYBRID' | 'EXTERNAL_FALLBACK'>('LOCAL_FIRST');
  const [wizBudget, setWizBudget] = useState('0');
  const [wizFreq, setWizFreq] = useState<Record<SocialPlatform, number>>({
    instagram: 3,
    facebook: 3,
    tiktok: 3,
    youtube: 3,
    linkedin: 3,
  });

  // Creative Studio preview state
  const [previewTemplate, setPreviewTemplate] = useState<CreativeTemplateId>('editorial_card');
  const [previewPlacement, setPreviewPlacement] = useState<string>('instagram_square');
  const [showSafeZones, setShowSafeZones] = useState(true);
  const [animatedMode, setAnimatedMode] = useState(true);
  const [previewHeadline, setPreviewHeadline] = useState(
    'Have This. Need That. EXCHANGE it.'
  );
  const [aiTopic, setAiTopic] = useState('Exchange unused tech or books without cash');
  const [aiVisualPrompt, setAiVisualPrompt] = useState(
    'Editorial photography of two smiling neighbours exchanging a vintage camera and design books in a sunlit modern cafe, subtle teal and coral accents'
  );
  const [aiGeneratedCaption, setAiGeneratedCaption] = useState<string | null>(null);
  const [aiGeneratedImageUrl, setAiGeneratedImageUrl] = useState<string | null>(null);

  // Experiment form state
  const [expHypothesis, setExpHypothesis] = useState('');
  const [expVariantA, setExpVariantA] = useState('');
  const [expVariantB, setExpVariantB] = useState('');

  async function loadAme() {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/ame');
      if (res.ok) {
        const json = (await res.json()) as AmeStateResponse;
        setData(json);
        if (json.settings && !json.settings.is_initialized) {
          setShowWizard(true);
        }
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAme();
  }, []);

  async function runAction(action: string, payload: Record<string, unknown> = {}) {
    setBusyAction(action);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/ame', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...payload }),
      });
      const json = await res.json();
      if (!res.ok) {
        setNotice(`Error: ${json.error || 'Action failed'}`);
      } else {
        if (action === 'complete_setup') {
          setShowWizard(false);
          setNotice(
            `Autonomous Marketing Engine initialized! Synced ${json.syncedCount} public pages and generated ${json.plannedItems} QA-validated posts for the next 30 days.`
          );
        } else if (action === 'sync_website') {
          setNotice(
            `Website Intelligence synced ${json.syncedCount} public pages and refreshed ${json.topicsSeeded} SEO/AEO/GEO topics.`
          );
        } else if (action === 'generate_30d_calendar') {
          setNotice(`Rolling 30-day calendar replenished (${json.plannedItems} QA-checked items).`);
        } else if (action === 'bootstrap_drive_folders') {
          setNotice(`Google Drive library verified! Created/verified ${json.folders?.length || 10} folders in your Drive root.`);
        } else if (action === 'save_creative_to_drive') {
          setNotice(`Saved creative directly to Google Drive! (${json.asset?.filename || 'Uploaded'})`);
        } else if (action === 'create_experiment') {
          setExpHypothesis('');
          setExpVariantA('');
          setExpVariantB('');
          setNotice('Controlled marketing experiment created and logged.');
        } else if (action === 'gemini_generate_copy') {
          if (json.generated?.headline) setPreviewHeadline(json.generated.headline);
          if (json.generated?.visualPrompt) setAiVisualPrompt(json.generated.visualPrompt);
          if (json.generated?.caption) {
            setAiGeneratedCaption(
              `${json.generated.caption}\n\n${(json.generated.hashtags || []).join(' ')}`
            );
          }
          setNotice(
            `Gemini 2.5 Flash generated brand-safe copy (QA ${json.qa?.score ?? 100}/100)!`
          );
        } else if (action === 'gemini_generate_image') {
          if (json.previewDataUrl) setAiGeneratedImageUrl(json.previewDataUrl);
          setNotice(
            json.driveAsset
              ? `Gemini AI visual generated (${json.model}) & saved to Google Drive (${json.driveAsset.filename})!`
              : `Gemini AI visual generated (${json.model})! Connect Google Drive to auto-save PNGs to Drive.`
          );
        } else {
          setNotice('AME engine state updated.');
        }
        await loadAme();
      }
    } finally {
      setBusyAction(null);
    }
  }

  async function runDueScheduledPosts() {
    setBusyAction('run_due_cron');
    setNotice(null);
    try {
      const res = await fetch('/api/cron/social-publish', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNotice(`Publish check failed: ${json.error || res.statusText}`);
      } else {
        const ameOk = (json.ameResults || []).filter((r: { ok: boolean }) => r.ok).length;
        const ameErr = (json.ameResults || []).filter((r: { ok: boolean }) => !r.ok);
        const manOk = (json.manualResults || []).filter((r: { ok: boolean }) => r.ok).length;
        const errText = ameErr.length
          ? ` | Notes: ${ameErr.map((e: { platform: string; error?: string }) => `${e.platform}: ${e.error}`).join(' ; ')}`
          : '';
        setNotice(
          `Scheduler checked at ${new Date(json.checkedAt || Date.now()).toLocaleTimeString()} — Published ${ameOk} AME + ${manOk} manual due post(s) (Instagram auto cross-posts to Facebook).${errText}`
        );
        await loadAme();
      }
    } finally {
      setBusyAction(null);
    }
  }

  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-xs font-semibold text-slate-500">
        Loading Babbal Autonomous Marketing Engine…
      </div>
    );
  }

  const settings = data?.settings;
  const calendar = data?.calendar || [];
  const filteredCalendar =
    platformFilter === 'all'
      ? calendar
      : calendar.filter((c) => c.platform === platformFilter);
  const scheduledCount = calendar.filter((c) => c.status === 'SCHEDULED' || c.status === 'READY').length;
  const publishedCount = calendar.filter((c) => c.status === 'PUBLISHED').length;
  const failedCount = calendar.filter((c) => c.status === 'FAILED' || c.status === 'VALIDATION_FAILED').length;

  return (
    <div className="space-y-6">
      {/* Top Autonomous Engine Status Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-[#0B1120] p-6 text-white">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#14B8A6]">
              <Sparkles className="h-3 w-3" /> BABBAL AUTONOMOUS MARKETING ENGINE (AME)
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                settings?.emergency_paused
                  ? 'bg-red-500 text-white'
                  : settings?.autonomous_enabled
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-400 text-slate-950'
              }`}
            >
              {settings?.emergency_paused
                ? 'EMERGENCY PAUSED'
                : settings?.autonomous_enabled
                  ? 'AUTONOMOUS ACTIVE'
                  : 'AWAITING INITIAL SETUP'}
            </span>
          </div>
          <h2 className="font-display mt-2 text-xl font-extrabold">
            Self-Operating Brand, SEO/AEO/GEO, Creative &amp; Publishing Subsystem
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Mode: {settings?.ai_mode || 'LOCAL_FIRST'} · Budget Cap: ${settings?.monthly_ai_budget_usd ?? 0}/mo ·
            Provider: {data?.providers.postiz.available ? 'Postiz + Direct Official' : 'Direct Official APIs ($0 SaaS)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={runDueScheduledPosts}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-orange-600 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {busyAction === 'run_due_cron' ? 'Publishing Due Posts…' : 'Publish Due Posts Now'}
          </button>
          <button
            type="button"
            onClick={() => setShowWizard((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <Wand2 className="h-3.5 w-3.5 text-[#14B8A6]" /> Setup Wizard
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => runAction('toggle_emergency_pause')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white transition ${
              settings?.emergency_paused
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {settings?.emergency_paused ? (
              <>
                <PlayCircle className="h-3.5 w-3.5" /> Resume Engine
              </>
            ) : (
              <>
                <PauseCircle className="h-3.5 w-3.5" /> Emergency Pause
              </>
            )}
          </button>
        </div>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-teal-50 p-3.5 text-xs font-bold text-teal-900 ring-1 ring-teal-200">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0D9488]" />
          {notice}
        </div>
      )}

      {/* INITIAL SETUP WIZARD */}
      {showWizard && (
        <section className="rounded-2xl border-2 border-[#FF5733]/40 bg-white p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <span className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-[#FF5733]">
                GUIDED ONE-TIME CONFIGURATION
              </span>
              <h3 className="font-display text-lg font-extrabold text-[#0B1120]">
                AME Initial Setup Wizard (Conservative Autonomous Mode)
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowWizard(false)}
              className="text-xs font-bold text-slate-400 hover:text-slate-700"
            >
              Close
            </button>
          </div>

          <div className="grid gap-4 md:grid-cols-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-4 space-y-2">
              <p className="font-extrabold text-[#0B1120]">1. Brand &amp; Safety Guardrails</p>
              <p className="text-slate-600">
                Locked to <strong>Babbal Exchange</strong> (`babbalexchange.com`), Concept B logo,
                zero-cash enforcement, ExP terminology, and PII scrubbing.
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-2">
              <p className="font-extrabold text-[#0B1120]">2. Conservative Weekly Frequency</p>
              <div className="grid grid-cols-2 gap-2">
                {(['instagram', 'facebook', 'tiktok', 'youtube', 'linkedin'] as SocialPlatform[]).map(
                  (pl) => (
                    <label key={pl} className="flex items-center justify-between gap-1 capitalize">
                      <span>{pl}</span>
                      <input
                        type="number"
                        min={1}
                        max={4}
                        value={wizFreq[pl]}
                        onChange={(e) =>
                          setWizFreq((prev) => ({ ...prev, [pl]: Number(e.target.value) || 3 }))
                        }
                        className="w-12 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold"
                      />
                    </label>
                  )
                )}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-2">
              <p className="font-extrabold text-[#0B1120]">3. AI Cost Control</p>
              <label className="block">
                <span className="text-[11px] font-bold text-slate-600">AI Mode</span>
                <select
                  value={wizAiMode}
                  onChange={(e) =>
                    setWizAiMode(e.target.value as 'LOCAL_FIRST' | 'HYBRID' | 'EXTERNAL_FALLBACK')
                  }
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                >
                  <option value="LOCAL_FIRST">LOCAL_FIRST ($0 Template &amp; Local AI)</option>
                  <option value="HYBRID">HYBRID (Local + Capped Fallback)</option>
                  <option value="EXTERNAL_FALLBACK">EXTERNAL_FALLBACK</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-bold text-slate-600">Monthly AI Budget Cap (USD)</span>
                <input
                  type="number"
                  min={0}
                  step="5"
                  value={wizBudget}
                  onChange={(e) => setWizBudget(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-bold"
                />
              </label>
            </div>
          </div>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() =>
              runAction('complete_setup', {
                weeklyFrequency: wizFreq,
                aiMode: wizAiMode,
                monthlyAiBudgetUsd: Number(wizBudget) || 0,
              })
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E64622] disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {busyAction === 'complete_setup'
              ? 'Syncing Website & Generating 30-Day Plan…'
              : 'Activate Autonomous Marketing Engine & Generate 30-Day Calendar'}
          </button>
        </section>
      )}

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          { id: 'dashboard', label: `30-Day Calendar (${calendar.length})`, icon: Calendar },
          { id: 'creative', label: `AI Creative & Motion Studio`, icon: Palette },
          { id: 'drive', label: `Google Drive Library (${data?.driveAssets?.length ?? 0})`, icon: HardDrive },
          { id: 'campaigns', label: `Campaigns & Learning (${data?.campaigns?.length ?? 0})`, icon: BarChart3 },
          { id: 'brand', label: `Brand & Website Sync (${data?.knowledge.length ?? 0})`, icon: Globe },
          { id: 'capabilities', label: 'Platform Matrix & Health', icon: Cpu },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubView(item.id as SubView)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
                subView === item.id
                  ? 'bg-[#0B1120] text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* SUBVIEW 1: DASHBOARD & 30-DAY CALENDAR */}
      {subView === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Queued / Scheduled (30d)', value: String(scheduledCount), sub: 'Auto-QA validated' },
              { label: 'Published Live', value: String(publishedCount), sub: 'Confirmed external IDs' },
              { label: 'Quarantined / Failed', value: String(failedCount), sub: 'Protected by Safety Engine' },
              {
                label: 'Synced Website Pages',
                value: String(data?.knowledge.length ?? 0),
                sub: settings?.last_website_sync_at
                  ? `Last sync ${new Date(settings.last_website_sync_at).toLocaleDateString()}`
                  : 'Click Sync Website',
              },
            ].map((k) => (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                <span className="text-[11px] font-bold text-slate-500">{k.label}</span>
                <p className="mt-1 text-2xl font-black text-[#0B1120]">{k.value}</p>
                <p className="text-[11px] text-slate-500">{k.sub}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {(['all', 'instagram', 'facebook', 'linkedin', 'youtube', 'tiktok'] as const).map(
                  (pl) => (
                    <button
                      key={pl}
                      type="button"
                      onClick={() => setPlatformFilter(pl)}
                      className={`rounded-lg px-3 py-1.5 font-bold capitalize ${
                        platformFilter === pl
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {pl}
                    </button>
                  )
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction('sync_website')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Sync Website
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runAction('generate_30d_calendar')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#E64622]"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Replenish 30-Day Plan
                </button>
              </div>
            </div>

            {filteredCalendar.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
                No scheduled posts yet. Run the <strong>Setup Wizard</strong> or click{' '}
                <strong>Replenish 30-Day Plan</strong> to generate a QA-validated conservative schedule.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                {filteredCalendar.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[#0B1120] px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-white">
                          {item.platform}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                          {item.format} · {item.aspect_ratio}
                        </span>
                        <span className="font-extrabold text-[#0B1120]">{item.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold text-emerald-700">
                          QA {item.qa_score}/100
                        </span>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-extrabold text-[#0D9488]">
                          {item.status}
                        </span>
                      </div>
                    </div>
                    <p className="line-clamp-2 text-slate-600">{item.caption}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-500">
                      <span>
                        Scheduled: <strong>{new Date(item.scheduled_for).toLocaleString()}</strong> ·
                        Pillar: {item.pillar.replaceAll('_', ' ')}
                      </span>
                      <div className="flex flex-wrap items-center gap-3">
                        <a
                          href={`/api/admin/ame/creative?template=${item.template_id}&ratio=${item.aspect_ratio}&pillar=${encodeURIComponent(item.pillar.replaceAll('_', ' '))}&headline=${encodeURIComponent(item.title)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-[#0D9488] hover:underline"
                        >
                          Preview Creative
                        </a>
                        {['READY', 'SCHEDULED', 'RETRY_PENDING'].includes(item.status) && (
                          <>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => runAction('publish_calendar_item', { itemId: item.id })}
                              className="rounded-lg bg-[#0B1120] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-slate-800"
                            >
                              Publish Now
                            </button>
                            <button
                              type="button"
                              disabled={busyAction !== null}
                              onClick={() => runAction('cancel_calendar_item', { itemId: item.id })}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUBVIEW 2: BRAND INTELLIGENCE & WEBSITE SYNC */}
      {subView === 'brand' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
              <ShieldCheck className="h-4 w-4 text-[#0D9488]" /> Machine-Readable Brand System
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.entries(data?.brandSystem.colors || {}).map(([name, hex]) => (
                <div key={name} className="flex items-center gap-2 rounded-xl border border-slate-100 p-2.5">
                  <span
                    className="h-6 w-6 rounded-lg border border-slate-200"
                    style={{ backgroundColor: hex }}
                  />
                  <div>
                    <p className="font-bold capitalize text-[#0B1120]">{name}</p>
                    <p className="font-mono text-[10px] text-slate-500">{hex}</p>
                  </div>
                </div>
              ))}
            </div>
            <div>
              <p className="font-extrabold text-[#0B1120]">Restricted Claims (Auto-Blocked by QA)</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
                {(data?.brandSystem.restrictedClaims || []).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Globe className="h-4 w-4 text-[#FF5733]" /> Synced Website Knowledge &amp; SEO/AEO/GEO Topics
              </h3>
              <button
                type="button"
                onClick={() => runAction('sync_website')}
                className="rounded-lg bg-[#0B1120] px-3 py-1 font-bold text-white"
              >
                Sync Now
              </button>
            </div>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {(data?.knowledge || []).map((k) => (
                <div key={k.id} className="rounded-xl bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0B1120]">{k.title}</span>
                    <span className="font-mono text-[10px] text-slate-400">#{k.content_hash}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">{k.summary}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBVIEW 3: CREATIVE & MOTION STUDIO */}
      {subView === 'creative' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs lg:col-span-5">
              <h3 className="text-sm font-extrabold text-[#0B1120]">
                Babbal Creative &amp; Motion Studio ($0 Deterministic + Multi-Provider)
              </h3>
              <div>
                <label className="block font-bold text-slate-600">Template Layout</label>
                <select
                  value={previewTemplate}
                  onChange={(e) => setPreviewTemplate(e.target.value as CreativeTemplateId)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                >
                  {(data?.templates || []).map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600">Platform Placement &amp; Dimensions</label>
                <select
                  value={previewPlacement}
                  onChange={(e) => setPreviewPlacement(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold"
                >
                  {(data?.placements || []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} — {p.width}×{p.height}px
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={animatedMode}
                    onChange={(e) => setAnimatedMode(e.target.checked)}
                  />
                  Animated Motion Mode
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={showSafeZones}
                    onChange={(e) => setShowSafeZones(e.target.checked)}
                  />
                  Safe-Zone Overlay
                </label>
              </div>
              <div>
                <label className="block font-bold text-slate-600">Headline Text</label>
                <textarea
                  rows={3}
                  value={previewHeadline}
                  onChange={(e) => setPreviewHeadline(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-3"
                />
              </div>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() =>
                  runAction('save_creative_to_drive', {
                    templateId: previewTemplate,
                    placementId: previewPlacement,
                    headline: previewHeadline,
                    animated: animatedMode,
                    campaignSlug: 'HAVETHIS',
                  })
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-teal-700 disabled:opacity-50"
              >
                <UploadCloud className="h-4 w-4" />
                {busyAction === 'save_creative_to_drive'
                  ? 'Uploading to Google Drive…'
                  : 'Save Template to Google Drive'}
              </button>

              {/* Live Gemini AI Copy & Image Generator */}
              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <p className="font-extrabold text-[#0B1120]">
                  ✨ Live Gemini AI Generator (Free Tier / Babbal-Aligned)
                </p>
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder="Campaign topic for Gemini copy..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction('gemini_generate_copy', {
                      topic: aiTopic,
                      platform: previewPlacement.split('_')[0],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0B1120] px-4 py-2 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#14B8A6]" />
                  {busyAction === 'gemini_generate_copy'
                    ? 'Writing with Gemini 2.5 Flash…'
                    : 'Generate Headline, Caption & Visual Brief (Gemini)'}
                </button>
                {aiGeneratedCaption && (
                  <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-sans text-[11px] text-slate-700 ring-1 ring-slate-200">
                    {aiGeneratedCaption}
                  </pre>
                )}
                <textarea
                  rows={2}
                  value={aiVisualPrompt}
                  onChange={(e) => setAiVisualPrompt(e.target.value)}
                  placeholder="Visual prompt for Gemini AI image..."
                  className="w-full rounded-xl border border-slate-200 p-2.5"
                />
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction('gemini_generate_image', {
                      visualPrompt: aiVisualPrompt,
                      platform: previewPlacement.split('_')[0],
                    })
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#E64622] disabled:opacity-40"
                >
                  <Palette className="h-3.5 w-3.5" />
                  {busyAction === 'gemini_generate_image'
                    ? 'Generating AI Image & Saving to Drive…'
                    : 'Generate AI Visual & Auto-Save to Drive (Gemini)'}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-100 p-6 flex flex-col items-center justify-center gap-4 lg:col-span-7">
              {aiGeneratedImageUrl ? (
                <div className="space-y-2 text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={aiGeneratedImageUrl}
                    alt="Gemini AI Generated Babbal Visual"
                    className="max-h-[420px] w-auto rounded-2xl shadow-lg"
                  />
                  <button
                    type="button"
                    onClick={() => setAiGeneratedImageUrl(null)}
                    className="text-[11px] font-bold text-slate-600 underline"
                  >
                    Switch back to Branded Template Preview
                  </button>
                </div>
              ) : (
                <object
                  type="image/svg+xml"
                  data={`/api/admin/ame/creative?template=${previewTemplate}&placement=${previewPlacement}&safeZones=${showSafeZones ? '1' : '0'}&animated=${animatedMode ? '1' : '0'}&headline=${encodeURIComponent(previewHeadline)}`}
                  aria-label="Babbal Exchange Branded Creative Preview"
                  className="max-h-[460px] w-auto rounded-2xl shadow-lg"
                />
              )}
            </div>
          </div>

          {/* Multi-Provider Media Engine Status */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-xs">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              Multi-Provider AI Media Engine (Honest Availability &amp; Cost)
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              {(data?.mediaProviders || []).map((mp) => (
                <div key={mp.id} className="rounded-xl border border-slate-200 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#0B1120]">{mp.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        mp.status === 'active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {mp.status === 'active' ? 'Active' : 'Not Configured'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">{mp.notes}</p>
                  <p className="font-mono text-[10px] text-slate-500">
                    Est. Cost: ${mp.estimatedCostPerAssetUsd.toFixed(2)}/asset
                    {mp.requiredEnvVars.length ? ` · Requires: ${mp.requiredEnvVars.join(', ')}` : ' · Ready Now'}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBVIEW 4: GOOGLE DRIVE ASSET LIBRARY */}
      {subView === 'drive' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
                  <HardDrive className="h-5 w-5 text-[#0D9488]" /> Google Drive Primary Creative Library
                </h3>
                <p className="mt-0.5 text-slate-500">
                  Target Folder ID: <code className="font-mono">{data?.googleDrive?.rootFolderId}</code> · Zero binary bloat on Vercel server.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/admin/ame/drive/connect"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] px-4 py-2 font-extrabold text-white hover:bg-slate-800"
                >
                  <HardDrive className="h-3.5 w-3.5 text-[#14B8A6]" />
                  {data?.googleDrive?.isConnected ? 'Reconnect Google Drive' : 'Connect Google Drive'}
                </a>
                <button
                  type="button"
                  disabled={busyAction !== null || !data?.googleDrive?.isConnected}
                  onClick={() => runAction('bootstrap_drive_folders')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2 font-extrabold text-white hover:bg-[#E64622] disabled:opacity-40"
                >
                  <FolderOpen className="h-3.5 w-3.5" /> Bootstrap 10-Folder Library
                </button>
                <a
                  href={data?.googleDrive?.rootFolderUrl || 'https://drive.google.com/drive/folders/1IYGHg9BSmcifjBVgp5XlurCHdVruFbTT'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 font-bold text-slate-700 hover:bg-slate-50"
                >
                  Open Drive Folder <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-[11px] text-slate-600">
              <strong>Google Cloud Redirect URI for Drive OAuth:</strong>{' '}
              <code className="font-mono text-[#0B1120]">{data?.googleDrive?.redirectUri}</code>{' '}
              (Add this URI to your Google Cloud OAuth Client &amp; enable Google Drive API in project `babbal-exchange`.)
            </div>

            {(data?.driveAssets || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-slate-500">
                No assets uploaded to Google Drive yet. Connect Google Drive, then click{' '}
                <strong>Save Creative Directly to Google Drive</strong> inside the Creative Studio.
              </div>
            ) : (
              <div className="space-y-2">
                {(data?.driveAssets || []).map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3.5"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#0B1120]">{a.filename}</p>
                      <p className="text-[11px] text-slate-500">
                        {a.asset_type} · {a.width && a.height ? `${a.width}×${a.height}px` : a.aspect_ratio} ·{' '}
                        {(a.file_size_bytes / 1024).toFixed(1)} KB · Provider: {a.provider}
                      </p>
                    </div>
                    <a
                      href={a.web_view_link}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-50 px-3 py-1.5 font-bold text-[#0D9488] hover:bg-teal-100"
                    >
                      Open in Drive <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUBVIEW 5: CAMPAIGNS, PERFORMANCE & LEARNING MEMORY */}
      {subView === 'campaigns' && (
        <div className="grid gap-6 lg:grid-cols-12 text-xs">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-6">
            <h3 className="text-sm font-extrabold text-[#0B1120]">Active Brand Campaigns</h3>
            <div className="space-y-3">
              {(data?.campaigns || []).map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-200 p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#0B1120]">{c.name}</span>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{c.objective}</p>
                  <p className="font-mono text-[10px] text-slate-500">
                    Landing: {c.landing_path} · Audience: {c.audience_segment.replaceAll('_', ' ')}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 lg:col-span-6">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              Controlled Marketing Experiments &amp; Learning Memory
            </h3>
            <div className="space-y-2">
              <input
                type="text"
                value={expHypothesis}
                onChange={(e) => setExpHypothesis(e.target.value)}
                placeholder="Hypothesis (e.g., Animated Motion SVG beats Static on Instagram saves)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={expVariantA}
                  onChange={(e) => setExpVariantA(e.target.value)}
                  placeholder="Variant A (Control)"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
                <input
                  type="text"
                  value={expVariantB}
                  onChange={(e) => setExpVariantB(e.target.value)}
                  placeholder="Variant B (Test)"
                  className="rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <button
                type="button"
                disabled={busyAction !== null || !expHypothesis || !expVariantA || !expVariantB}
                onClick={() =>
                  runAction('create_experiment', {
                    hypothesis: expHypothesis,
                    variantA: expVariantA,
                    variantB: expVariantB,
                    primaryKpi: 'website_sessions',
                  })
                }
                className="rounded-xl bg-[#0B1120] px-4 py-2 font-extrabold text-white hover:bg-slate-800 disabled:opacity-40"
              >
                Launch Controlled Experiment
              </button>
            </div>

            <div className="space-y-2 pt-2">
              {(data?.experiments || []).length === 0 ? (
                <p className="text-slate-500">No experiments logged yet. Real post metrics populate automatically after live publications reach 24h/72h/7d/28d review windows.</p>
              ) : (
                (data?.experiments || []).map((ex) => (
                  <div key={ex.id} className="rounded-xl bg-slate-50 p-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#0B1120]">{ex.hypothesis}</span>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700">
                        {ex.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      A: {ex.variant_a} · B: {ex.variant_b}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* SUBVIEW 4: PLATFORM CAPABILITIES & AGENT LOGS */}
      {subView === 'capabilities' && (
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h3 className="text-sm font-extrabold text-[#0B1120]">
              Database-Driven Platform Capability Matrix
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">Platform</th>
                    <th className="py-2 px-2">Text</th>
                    <th className="py-2 px-2">Image</th>
                    <th className="py-2 px-2">Carousel</th>
                    <th className="py-2 px-2">Video/Short</th>
                    <th className="py-2 px-2">Scheduled</th>
                    <th className="py-2 pl-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(data?.capabilities || []).map((c) => (
                    <tr key={c.platform}>
                      <td className="py-2.5 pr-3 font-extrabold capitalize text-[#0B1120]">{c.platform}</td>
                      <td className="py-2.5 px-2">{c.supports_text ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-2">{c.supports_single_image ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-2">{c.supports_carousel ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-2">{c.supports_reel_short ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 px-2">{c.supports_scheduled ? 'Yes' : 'No'}</td>
                      <td className="py-2.5 pl-3 text-[11px] text-slate-600">{c.capability_notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-xs">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
              <Bot className="h-4 w-4 text-[#0D9488]" /> Recent Autonomous Agent Execution Logs
            </h3>
            {(data?.logs || []).length === 0 ? (
              <p className="text-slate-500">No agent runs recorded yet.</p>
            ) : (
              <div className="space-y-1.5">
                {(data?.logs || []).map((l) => (
                  <div
                    key={l.id}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2"
                  >
                    <span className="font-bold text-[#0B1120]">
                      {l.agent_name} · <span className="font-normal text-slate-600">{l.action}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[10px]">
                      {l.status === 'error' && <AlertTriangle className="h-3 w-3 text-red-500" />}
                      {new Date(l.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
