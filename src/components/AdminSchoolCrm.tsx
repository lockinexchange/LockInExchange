'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Globe,
  HardDrive,
  Mail,
  MapPin,
  MessageSquareReply,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_NEPAL_PROVINCES,
  NEPAL_PROVINCES_AND_DISTRICTS,
  NepalProvince,
  SCHOOL_OUTREACH_STAGES,
  SchoolProspectRecord,
} from '@/lib/schools/nepal-geography';
import {
  renderPersonalizedSchoolEmail,
  SchoolEmailTemplate,
} from '@/lib/schools/email-templates';
import { buildGoogleCalendarUrl } from '@/lib/schools/ics-generator';

const NepalSchoolMap = dynamic(() => import('@/components/NepalSchoolMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[440px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
      Loading Esri Nepal National School Map…
    </div>
  ),
});

type SubTab = 'database' | 'map' | 'outreach' | 'calendar' | 'setup' | 'seo';

interface CoverageSummary {
  totalProvinces: number;
  coveredProvinces: number;
  totalDistricts: number;
  coveredDistricts: number;
  totalSchools: number;
  verifiedOfficialCount: number;
  withOfficialEmailCount: number;
  withOfficialPhoneCount: number;
  withWebsiteCount: number;
  withMappedCoordsCount: number;
  contactedCount: number;
  byProvince: Array<{
    province: NepalProvince;
    totalDistricts: number;
    coveredDistricts: number;
    schoolCount: number;
    verifiedCount: number;
    withEmailCount: number;
    withCoordsCount: number;
  }>;
}

interface OutreachEmailLog {
  id: string;
  school_id: string;
  direction?: 'outbound' | 'inbound';
  from_email?: string | null;
  recipient_email: string;
  template_key: string;
  language: string;
  subject: string;
  body: string;
  delivery_status: string;
  provider_response: string | null;
  ai_summary?: string | null;
  ai_intent?: string | null;
  opportunity_score?: number | null;
  needs_reply?: boolean;
  detected_dates?: string[] | null;
  suggested_reply?: string | null;
  sent_by: string;
  created_at: string;
}

interface CrmSettings {
  brand_name: string;
  accent_color: string;
  website_url: string;
  sender_name: string;
  sender_email: string;
  reply_to_email: string;
  signature: string;
  followup_days: number;
  timezone: string;
  auto_stage_update: boolean;
}

interface CalendarEventRow {
  id: string;
  school_id: string | null;
  school_name: string | null;
  title: string;
  event_type: 'meeting' | 'followup' | 'call' | 'visit' | 'deadline';
  start_at: string;
  end_at: string | null;
  location: string | null;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
}

interface SeoAuditData {
  canonicalDomain: string;
  sitemapUrl: string;
  robotsUrl: string;
  totalPublicRoutes: number;
  indexableRoutes: number;
  excludedPrivateRoutes: string[];
  routes: Array<{
    path: string;
    intent: string;
    schema: string;
    inSitemap: boolean;
    indexable: boolean;
  }>;
  searchConsoleNote: string;
}

const DEFAULT_SETTINGS: CrmSettings = {
  brand_name: 'Babbal Exchange',
  accent_color: '#FF5733',
  website_url: 'https://www.babbalexchange.com',
  sender_name: 'Babbal Exchange — EX Changeable School Team',
  sender_email: 'hello@mail.babbalexchange.com',
  reply_to_email: 'lockinexchange@gmail.com',
  signature:
    'Warm regards,\nBabbal Exchange — EX Changeable School Team\nHave This. Need That. EXCHANGE it.\nlockinexchange@gmail.com | https://www.babbalexchange.com/ex-changeable#school',
  followup_days: 4,
  timezone: 'Asia/Kathmandu',
  auto_stage_update: true,
};

export function AdminSchoolCrm() {
  const [subTab, setSubTab] = useState<SubTab>('database');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [schools, setSchools] = useState<SchoolProspectRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalFiltered, setTotalFiltered] = useState(0);
  const pageSize = 50;

  const [coverage, setCoverage] = useState<CoverageSummary | null>(null);
  const [emails, setEmails] = useState<OutreachEmailLog[]>([]);
  const [templates, setTemplates] = useState<SchoolEmailTemplate[]>([]);
  const [emailProviderConfigured, setEmailProviderConfigured] = useState(false);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [crmSettings, setCrmSettings] = useState<CrmSettings>(DEFAULT_SETTINGS);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventRow[]>([]);
  const [seoAudit, setSeoAudit] = useState<SeoAuditData | null>(null);

  // Server-side filters
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [hasEmailOnly, setHasEmailOnly] = useState<boolean>(false);

  // Selected school for editing
  const [selectedSchool, setSelectedSchool] = useState<SchoolProspectRecord | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<SchoolProspectRecord>>({});

  // Add School & CSV Import
  const [showAddForm, setShowAddForm] = useState(false);
  const [showCsvImport, setShowCsvImport] = useState(false);
  const [csvText, setCsvText] = useState(
    'official_name,province,district,municipality,ownership_type,official_email,official_phone,official_website,source_name,priority\n'
  );
  const [newSchool, setNewSchool] = useState({
    official_name: '',
    province: 'Bagmati' as NepalProvince,
    district: 'Kathmandu',
    municipality: '',
    locality: '',
    ownership_type: 'government_community',
    grade_range: 'ECD–12',
    official_email: '',
    official_phone: '',
    official_website: '',
    contact_person_name: '',
    contact_person_role: 'Principal',
    latitude: '',
    longitude: '',
    source_name: 'Manual Official Verification',
    source_url: '',
    priority: 'MEDIUM',
  });

  // 1-School Email Studio + Inbound Reply Logger
  const [emailSchoolId, setEmailSchoolId] = useState<string>('');
  const [templateKey, setTemplateKey] = useState<string>('intro_ex_changeable_en');
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [emailLanguage, setEmailLanguage] = useState<'en' | 'ne'>('en');

  const [showReplyLogger, setShowReplyLogger] = useState(false);
  const [inboundReplyText, setInboundReplyText] = useState('');
  const [inboundSubject, setInboundSubject] = useState('Re: EX Changeable School Programme');

  // Calendar Event Creation
  const [newEvent, setNewEvent] = useState({
    school_id: '',
    title: '',
    event_type: 'meeting' as CalendarEventRow['event_type'],
    start_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    location: 'Google Meet / Phone Call',
    notes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(pageSize),
      });
      if (provinceFilter !== 'ALL') qs.set('province', provinceFilter);
      if (districtFilter !== 'ALL') qs.set('district', districtFilter);
      if (priorityFilter !== 'ALL') qs.set('priority', priorityFilter);
      if (hasEmailOnly) qs.set('hasEmail', 'true');
      if (searchQuery.trim()) qs.set('q', searchQuery.trim());

      const [crmRes, seoRes] = await Promise.all([
        fetch(`/api/admin/schools-crm?${qs.toString()}`, { cache: 'no-store' }),
        seoAudit ? Promise.resolve(null) : fetch('/api/admin/seo-audit', { cache: 'no-store' }),
      ]);
      if (crmRes.ok) {
        const data = await crmRes.json();
        setSchools(data.schools || []);
        setTotalFiltered(data.totalFiltered ?? (data.schools || []).length);
        setCoverage(data.coverage || null);
        setEmails(data.emails || []);
        setTemplates(data.templates || []);
        setEmailProviderConfigured(Boolean(data.emailProviderConfigured));
        setGeminiConfigured(Boolean(data.geminiConfigured));
        if (data.settings) setCrmSettings(data.settings);
        setCalendarEvents(data.calendarEvents || []);
      } else {
        setBanner({ type: 'err', text: 'Failed to load School Intelligence CRM.' });
      }
      if (seoRes && seoRes.ok) {
        setSeoAudit(await seoRes.json());
      }
    } catch {
      setBanner({ type: 'err', text: 'Network error while loading School CRM.' });
    } finally {
      setLoading(false);
    }
  }, [page, provinceFilter, districtFilter, priorityFilter, hasEmailOnly, searchQuery, seoAudit]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalPages = Math.max(1, Math.ceil(totalFiltered / pageSize));

  const hotOpportunities = useMemo(
    () =>
      emails.filter(
        (e) => e.needs_reply || (typeof e.opportunity_score === 'number' && e.opportunity_score >= 70)
      ),
    [emails]
  );

  const openSchoolEditor = (school: SchoolProspectRecord) => {
    setSelectedSchool(school);
    setEditDraft({
      official_email: school.official_email ?? '',
      official_phone: school.official_phone ?? '',
      official_website: school.official_website ?? '',
      contact_person_name: school.contact_person_name ?? '',
      contact_person_role: school.contact_person_role ?? '',
      outreach_stage: school.outreach_stage,
      priority: school.priority,
      verification_status: school.verification_status,
      email_verified: school.email_verified,
      do_not_contact: school.do_not_contact,
      opted_out: school.opted_out,
      internal_notes: school.internal_notes ?? '',
    });
  };

  const openInEmailStudio = (school: SchoolProspectRecord, tplKey = templateKey) => {
    setEmailSchoolId(school.id);
    setRecipientEmail(school.official_email || '');
    const rendered = renderPersonalizedSchoolEmail(tplKey, school);
    setEmailSubject(rendered.subject);
    setEmailBody(rendered.body);
    setEmailLanguage(rendered.language);
    setTemplateKey(tplKey);
    setSubTab('outreach');
  };

  const handleQuickStageUpdate = async (school: SchoolProspectRecord, nextStage: string) => {
    setBusy(true);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_school',
          id: school.id,
          from_stage: school.outreach_stage,
          outreach_stage: nextStage,
        }),
      });
      if (res.ok) {
        setBanner({ type: 'ok', text: `Stage updated: ${school.official_name} → ${nextStage}` });
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleTemplateChange = (nextKey: string) => {
    setTemplateKey(nextKey);
    const target = schools.find((s) => s.id === emailSchoolId);
    if (target) {
      const rendered = renderPersonalizedSchoolEmail(nextKey, target);
      setEmailSubject(rendered.subject);
      setEmailBody(rendered.body);
      setEmailLanguage(rendered.language);
    }
  };

  const handleEmailSchoolSelect = (schoolId: string) => {
    setEmailSchoolId(schoolId);
    const target = schools.find((s) => s.id === schoolId);
    if (target) {
      setRecipientEmail(target.official_email || '');
      const rendered = renderPersonalizedSchoolEmail(templateKey, target);
      setEmailSubject(rendered.subject);
      setEmailBody(rendered.body);
      setEmailLanguage(rendered.language);
    }
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_school',
          ...newSchool,
          latitude: newSchool.latitude ? Number(newSchool.latitude) : null,
          longitude: newSchool.longitude ? Number(newSchool.longitude) : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Could not add school.' });
      } else {
        setBanner({ type: 'ok', text: `Added ${data.school.official_name} to National School Intelligence Database.` });
        setShowAddForm(false);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateSchool = async () => {
    if (!selectedSchool) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_school',
          id: selectedSchool.id,
          from_stage: selectedSchool.outreach_stage,
          ...editDraft,
          official_email: editDraft.official_email || null,
          official_phone: editDraft.official_phone || null,
          official_website: editDraft.official_website || null,
          contact_person_name: editDraft.contact_person_name || null,
          contact_person_role: editDraft.contact_person_role || null,
          internal_notes: editDraft.internal_notes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Update failed.' });
      } else {
        setBanner({ type: 'ok', text: `Updated ${selectedSchool.official_name} (${editDraft.outreach_stage}).` });
        setSelectedSchool(data.school);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSendEmail = async () => {
    if (!emailSchoolId || !recipientEmail.trim() || !emailSubject.trim() || !emailBody.trim()) {
      setBanner({
        type: 'warn',
        text: 'Select a school, provide a verified official recipient email, and verify subject & body before sending.',
      });
      return;
    }
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_email',
          school_id: emailSchoolId,
          recipient_email: recipientEmail.trim(),
          template_key: templateKey,
          language: emailLanguage,
          subject: emailSubject.trim(),
          body: emailBody.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Email dispatch failed.' });
      } else {
        setBanner({
          type: data.deliveryStatus === 'accepted' ? 'ok' : 'warn',
          text: data.message,
        });
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleLogInboundReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailSchoolId || !inboundReplyText.trim()) return;
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'log_inbound_reply',
          school_id: emailSchoolId,
          from_email: recipientEmail.trim(),
          subject: inboundSubject.trim(),
          body: inboundReplyText.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Could not log reply.' });
      } else {
        setBanner({
          type: 'ok',
          text: `AI Thread Analysis (${data.analysis?.analyzer_mode}): Intent ${data.analysis?.intent} · Score ${data.analysis?.opportunity_score}/100 · Stage auto-updated to ${data.analysis?.recommended_stage || 'REPLIED'}.`,
        });
        setInboundReplyText('');
        setShowReplyLogger(false);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCalendarEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const targetSchool = schools.find((s) => s.id === newEvent.school_id);
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_calendar_event',
          ...newEvent,
          school_id: newEvent.school_id || null,
          school_name: targetSchool?.official_name || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'Could not schedule event.' });
      } else {
        setBanner({
          type: 'ok',
          text: `Scheduled "${newEvent.title}"${targetSchool && newEvent.event_type === 'meeting' ? ' (stage auto-updated to MEETING_SCHEDULED)' : ''}.`,
        });
        setNewEvent((prev) => ({ ...prev, title: '', notes: '' }));
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_settings', ...crmSettings }),
      });
      if (res.ok) {
        setBanner({ type: 'ok', text: 'Babbal Exchange School CRM Setup & Branding saved.' });
      } else {
        setBanner({ type: 'err', text: 'Could not save CRM settings.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBulkImportCsv = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk_import_csv', csv: csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'err', text: data.error || 'CSV import failed.' });
      } else {
        setBanner({
          type: 'ok',
          text: `Imported ${data.importedCount} new schools, skipped ${data.skippedDuplicates} duplicates.`,
        });
        setShowCsvImport(false);
        await loadData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExportToDrive = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const res = await fetch('/api/admin/schools-crm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'export_to_drive' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({ type: 'warn', text: data.error || 'Google Drive export failed.' });
      } else {
        setBanner({
          type: 'ok',
          text: `Exported ${data.rowCount} school records to Google Drive as ${data.filename}.`,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const selectedOutreachSchool = useMemo(
    () => schools.find((s) => s.id === emailSchoolId) || null,
    [schools, emailSchoolId]
  );

  return (
    <div className="space-y-6">
      {/* Governance & Live Integration Header */}
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs text-teal-950">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          <div>
            <p className="font-extrabold">
              Babbal Exchange — Nepal National Schools Intelligence, AI Threads &amp; Calendar Hub
            </p>
            <p className="mt-0.5 text-teal-900/80">
              Admin-only outreach CRM covering{' '}
              <strong>{(coverage?.totalSchools ?? 0).toLocaleString()}</strong> Nepal institutions
              across <strong>7/7 Provinces &amp; 77/77 Districts</strong>. Official EX Changeable
              Schools remain strictly separate in the <strong>Official Schools</strong> tab.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/admin/schools-crm?format=csv"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" /> CSV
          </a>
          <button
            type="button"
            disabled={busy}
            onClick={handleExportToDrive}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1120] px-3 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            <HardDrive className="h-3.5 w-3.5" /> Export to Drive
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {banner && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl p-3 text-xs font-bold ring-1 ${
            banner.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 ring-emerald-200'
              : banner.type === 'warn'
                ? 'bg-amber-50 text-amber-900 ring-amber-200'
                : 'bg-red-50 text-red-900 ring-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            {banner.text}
          </span>
          <button type="button" onClick={() => setBanner(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 6 Hub Sub-Tabs */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          {
            id: 'database',
            label: `Schools (${(coverage?.totalSchools ?? 0).toLocaleString()})`,
            icon: Search,
          },
          { id: 'map', label: 'Esri Nepal Map', icon: MapPin },
          { id: 'outreach', label: `Email & AI Threads (${emails.length})`, icon: Mail },
          {
            id: 'calendar',
            label: `Radar & Calendar (${calendarEvents.length})`,
            icon: Calendar,
          },
          { id: 'setup', label: 'Setup & Branding', icon: Settings },
          { id: 'seo', label: `SEO / AEO / GEO (${seoAudit?.totalPublicRoutes ?? 0})`, icon: Globe },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as SubTab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 transition ${
                subTab === t.id
                  ? 'bg-[#FF5733] text-white shadow-sm'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* ==================== 1. NATIONAL DATABASE (50 ROWS/PAGE) ==================== */}
      {subTab === 'database' && (
        <div className="space-y-5">
          {coverage && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: 'National Institutions',
                  value: coverage.totalSchools.toLocaleString(),
                  sub: `${coverage.coveredProvinces}/7 Provinces · ${coverage.coveredDistricts}/77 Districts`,
                },
                {
                  label: 'Verified Official Emails',
                  value: coverage.withOfficialEmailCount.toLocaleString(),
                  sub: `${coverage.verifiedOfficialCount} verified official records`,
                },
                {
                  label: 'Official Phones',
                  value: coverage.withOfficialPhoneCount.toLocaleString(),
                  sub: `${coverage.withWebsiteCount.toLocaleString()} official websites`,
                },
                {
                  label: 'Esri Mapped Pins',
                  value: coverage.withMappedCoordsCount.toLocaleString(),
                  sub: 'Zero fabricated coordinates',
                },
                {
                  label: 'Email Engine',
                  value: emailProviderConfigured ? 'Resend Live' : 'Draft Only',
                  sub: geminiConfigured ? 'Gemini AI Threads Active' : 'Built-in NLP Active',
                },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    {kpi.label}
                  </p>
                  <p className="font-display mt-1 text-2xl font-extrabold text-[#0B1120]">
                    {kpi.value}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{kpi.sub}</p>
                </div>
              ))}
            </div>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                setSearchQuery(searchInput);
              }}
              className="flex flex-wrap items-center gap-2"
            >
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search 28,840 schools, district, email…"
                  className="w-60 rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-xs focus:border-[#0B1120] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-[#0B1120] px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                Search
              </button>
              <select
                value={provinceFilter}
                onChange={(e) => {
                  setProvinceFilter(e.target.value);
                  setDistrictFilter('ALL');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">All 7 Provinces</option>
                {ALL_NEPAL_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {provinceFilter !== 'ALL' && (
                <select
                  value={districtFilter}
                  onChange={(e) => {
                    setDistrictFilter(e.target.value);
                    setPage(1);
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  <option value="ALL">All Districts</option>
                  {(NEPAL_PROVINCES_AND_DISTRICTS[provinceFilter as NepalProvince] || []).map(
                    (d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    )
                  )}
                </select>
              )}
              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
                <option value="NEEDS_RESEARCH">NEEDS_RESEARCH</option>
              </select>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={hasEmailOnly}
                  onChange={(e) => {
                    setHasEmailOnly(e.target.checked);
                    setPage(1);
                  }}
                />
                Has Email Only
              </label>
            </form>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCsvImport((v) => !v);
                  setShowAddForm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" /> Import CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setShowCsvImport(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add School
              </button>
            </div>
          </div>

          {/* Bulk CSV Import Drawer */}
          {showCsvImport && (
            <div className="space-y-3 rounded-2xl border border-slate-300 bg-white p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0B1120]">
                  Bulk Import Official CEHRD / Municipal School Roster (CSV)
                </h3>
                <button type="button" onClick={() => setShowCsvImport(false)}>
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 font-mono text-[11px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvImport(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBulkImportCsv}
                  className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white"
                >
                  Validate &amp; Import Roster
                </button>
              </div>
            </div>
          )}

          {/* Add School Form */}
          {showAddForm && (
            <form
              onSubmit={handleCreateSchool}
              className="space-y-4 rounded-2xl border border-teal-200 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0B1120]">
                  Add Verifiable Nepal School Record
                </h3>
                <button type="button" onClick={() => setShowAddForm(false)}>
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Official School Name *"
                  value={newSchool.official_name}
                  onChange={(e) => setNewSchool({ ...newSchool, official_name: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={newSchool.province}
                  onChange={(e) => {
                    const prov = e.target.value as NepalProvince;
                    setNewSchool({
                      ...newSchool,
                      province: prov,
                      district: NEPAL_PROVINCES_AND_DISTRICTS[prov][0],
                    });
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {ALL_NEPAL_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p} Province
                    </option>
                  ))}
                </select>
                <select
                  value={newSchool.district}
                  onChange={(e) => setNewSchool({ ...newSchool, district: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  {NEPAL_PROVINCES_AND_DISTRICTS[newSchool.province].map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  required
                  placeholder="Municipality *"
                  value={newSchool.municipality}
                  onChange={(e) => setNewSchool({ ...newSchool, municipality: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Official Email (verified only)"
                  type="email"
                  value={newSchool.official_email}
                  onChange={(e) => setNewSchool({ ...newSchool, official_email: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Official Phone (verified only)"
                  value={newSchool.official_phone}
                  onChange={(e) => setNewSchool({ ...newSchool, official_phone: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white"
                >
                  Save School Record
                </button>
              </div>
            </form>
          )}

          {/* Schools Table with Inline 1-Click Stage Selector */}
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Institution</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Pipeline Stage (1-Click)</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {schools.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#0B1120]">{s.official_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.school_code} · {s.ownership_type.replace(/_/g, ' ')}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {s.municipality}, {s.district}
                      </p>
                      <p className="text-[11px] text-slate-500">{s.province} Province</p>
                    </td>
                    <td className="px-4 py-3">
                      {s.official_email ? (
                        <p className="font-mono text-[11px] font-semibold text-teal-800">
                          {s.official_email}
                        </p>
                      ) : (
                        <p className="text-[11px] italic text-slate-400">No email yet</p>
                      )}
                      {s.official_phone && (
                        <p className="text-[11px] text-slate-600">{s.official_phone}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={s.outreach_stage}
                        disabled={busy}
                        onChange={(e) => handleQuickStageUpdate(s, e.target.value)}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800"
                      >
                        {SCHOOL_OUTREACH_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSchoolEditor(s)}
                          className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => openInEmailStudio(s)}
                          className="rounded-lg bg-[#0B1120] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-slate-800"
                        >
                          Email
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Fast 50-Row Pagination Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs">
              <span className="font-semibold text-slate-600">
                Showing {schools.length} of {totalFiltered.toLocaleString()} matching institutions
                (Page {page} of {totalPages.toLocaleString()})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Inline Edit Drawer */}
          {selectedSchool && (
            <div className="space-y-4 rounded-2xl border-2 border-[#0B1120] bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5733]">
                    Editing · {selectedSchool.school_code}
                  </span>
                  <h3 className="text-base font-extrabold text-[#0B1120]">
                    {selectedSchool.official_name}
                  </h3>
                </div>
                <button type="button" onClick={() => setSelectedSchool(null)}>
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-[11px] font-bold text-slate-600">
                  Official Email
                  <input
                    type="email"
                    value={String(editDraft.official_email ?? '')}
                    onChange={(e) => setEditDraft({ ...editDraft, official_email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600">
                  Official Phone
                  <input
                    value={String(editDraft.official_phone ?? '')}
                    onChange={(e) => setEditDraft({ ...editDraft, official_phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600">
                  Contact Person
                  <input
                    value={String(editDraft.contact_person_name ?? '')}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, contact_person_name: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                    <input
                      type="checkbox"
                      checked={Boolean(editDraft.do_not_contact)}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, do_not_contact: e.target.checked })
                      }
                    />
                    Do Not Contact
                  </label>
                  <label className="inline-flex items-center gap-1.5 font-semibold text-red-700">
                    <input
                      type="checkbox"
                      checked={Boolean(editDraft.opted_out)}
                      onChange={(e) => setEditDraft({ ...editDraft, opted_out: e.target.checked })}
                    />
                    Opted Out
                  </label>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openInEmailStudio(selectedSchool)}
                    className="rounded-xl bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 ring-1 ring-teal-200"
                  >
                    Open in Email Studio
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUpdateSchool}
                    className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== 2. ESRI NEPAL MAP ==================== */}
      {subTab === 'map' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 text-xs ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#FF5733]" /> Verified Email Ready
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#0D9488]" /> Officially Onboarded
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#0B1120]" /> Exact Coords
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#64748B]" /> Municipality Pin
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Showing current page ({schools.length} pins) · Esri World Street / Topo / Satellite
            </span>
          </div>

          <NepalSchoolMap
            schools={schools}
            selectedId={selectedSchool?.id ?? null}
            onSelect={(s) => openSchoolEditor(s)}
          />

          {selectedSchool && (
            <div className="flex flex-col gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-extrabold text-[#0B1120]">
                  {selectedSchool.official_name}
                </p>
                <p className="text-xs text-slate-600">
                  {selectedSchool.municipality}, {selectedSchool.district} ({selectedSchool.province}) ·{' '}
                  {selectedSchool.official_email || 'No email verified yet'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openInEmailStudio(selectedSchool)}
                className="rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-bold text-white hover:bg-[#E64622]"
              >
                Open in Email Studio
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================== 3. EMAIL STUDIO & AI THREADED INBOX ==================== */}
      {subTab === 'outreach' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200 lg:col-span-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B1120]">
                  One-School-at-a-Time Outreach &amp; Follow-Up Studio
                </h3>
                <p className="text-[11px] text-slate-500">
                  From: <strong>{crmSettings.sender_name}</strong> &lt;{crmSettings.sender_email}&gt;
                </p>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                  emailProviderConfigured
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {emailProviderConfigured ? 'Resend Live' : 'Draft-Only'}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] font-bold text-slate-600">
                1. Target School
                <select
                  value={emailSchoolId}
                  onChange={(e) => handleEmailSchoolSelect(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                >
                  <option value="">Select a school…</option>
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.official_name} ({s.district}){s.official_email ? ' ✉' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[11px] font-bold text-slate-600">
                2. Template / Sequence Step
                <select
                  value={templateKey}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                >
                  {templates.map((t) => (
                    <option key={t.key} value={t.key}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {selectedOutreachSchool &&
              (selectedOutreachSchool.do_not_contact || selectedOutreachSchool.opted_out) && (
                <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-bold text-red-800 ring-1 ring-red-200">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Sending is blocked: this school is marked Do Not Contact / Opted Out.
                </div>
              )}

            <label className="block text-[11px] font-bold text-slate-600">
              3. Verified Official Recipient Email
              <input
                type="email"
                placeholder="principal@school.edu.np"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
              />
            </label>

            <label className="block text-[11px] font-bold text-slate-600">
              4. Subject
              <input
                value={emailSubject}
                onChange={(e) => setEmailSubject(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
              />
            </label>

            <label className="block text-[11px] font-bold text-slate-600">
              5. Personalised Body
              <textarea
                rows={10}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-mono text-xs font-normal leading-relaxed"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`Subject: ${emailSubject}\n\n${emailBody}`);
                    setBanner({ type: 'ok', text: 'Copied subject & body to clipboard.' });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </button>
                <button
                  type="button"
                  disabled={!emailSchoolId}
                  onClick={() => setShowReplyLogger((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100 disabled:opacity-40"
                >
                  <MessageSquareReply className="h-3.5 w-3.5" /> Log School Reply + AI Analyze
                </button>
              </div>
              <button
                type="button"
                disabled={
                  busy ||
                  !emailSchoolId ||
                  Boolean(selectedOutreachSchool?.do_not_contact) ||
                  Boolean(selectedOutreachSchool?.opted_out)
                }
                onClick={handleSendEmail}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#E64622] disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {emailProviderConfigured ? 'Approve & Send Live' : 'Approve & Log Draft'}
              </button>
            </div>

            {/* Manual Inbound Reply Logger -> Triggers Gemini AI / NLP Thread Analyzer */}
            {showReplyLogger && emailSchoolId && (
              <form
                onSubmit={handleLogInboundReply}
                className="space-y-3 rounded-2xl border border-teal-200 bg-teal-50/50 p-4"
              >
                <h4 className="flex items-center gap-1.5 text-xs font-extrabold text-teal-950">
                  <Sparkles className="h-4 w-4 text-[#FF5733]" /> Paste School Reply for AI Intent,
                  Score &amp; Auto-Stage Update
                </h4>
                <input
                  value={inboundSubject}
                  onChange={(e) => setInboundSubject(e.target.value)}
                  className="w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs"
                />
                <textarea
                  required
                  rows={3}
                  value={inboundReplyText}
                  onChange={(e) => setInboundReplyText(e.target.value)}
                  placeholder='Paste the school reply (e.g. "We are interested! Can we schedule a call next Tuesday at 2pm?")'
                  className="w-full rounded-xl border border-teal-200 bg-white p-3 text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowReplyLogger(false)}
                    className="rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={busy}
                    className="rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
                  >
                    Log Reply &amp; Run AI Analysis
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Two-Way Threaded Inbox + AI Insights */}
          <div className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 lg:col-span-2">
            <h3 className="flex items-center justify-between text-sm font-extrabold text-[#0B1120]">
              <span>Two-Way Threaded Inbox</span>
              <span className="text-[10px] font-bold text-teal-700">
                {geminiConfigured ? 'Gemini AI Active' : 'Built-in NLP Active'}
              </span>
            </h3>
            {emails.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No outreach threads yet. Send your first email or log a school reply to activate AI
                thread summaries and smart replies.
              </p>
            ) : (
              <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
                {emails.map((em) => (
                  <div
                    key={em.id}
                    className={`rounded-xl border p-3 text-xs space-y-1.5 ${
                      em.direction === 'inbound'
                        ? 'border-teal-300 bg-teal-50/60'
                        : 'border-slate-200 bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#0B1120]">
                        {em.direction === 'inbound' ? `← ${em.from_email}` : `→ ${em.recipient_email}`}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          em.direction === 'inbound'
                            ? 'bg-teal-600 text-white'
                            : em.delivery_status === 'accepted'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {em.direction === 'inbound' ? em.ai_intent || 'REPLIED' : em.delivery_status}
                      </span>
                    </div>
                    <p className="font-semibold text-slate-800">{em.subject}</p>
                    {em.ai_summary && (
                      <div className="rounded-lg bg-white p-2 text-[11px] text-slate-700 ring-1 ring-teal-200">
                        <p className="font-bold text-teal-800">
                          AI Opportunity Score: {em.opportunity_score ?? 0}/100
                        </p>
                        <p className="mt-0.5">{em.ai_summary}</p>
                        {em.suggested_reply && (
                          <button
                            type="button"
                            onClick={() => {
                              setEmailSchoolId(em.school_id);
                              setRecipientEmail(em.from_email || em.recipient_email);
                              setEmailSubject(
                                em.subject.startsWith('Re:') ? em.subject : `Re: ${em.subject}`
                              );
                              setEmailBody(em.suggested_reply || '');
                              setBanner({ type: 'ok', text: 'Loaded AI suggested reply into composer!' });
                            }}
                            className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-[#0B1120] px-2.5 py-1 text-[10px] font-bold text-white"
                          >
                            <Sparkles className="h-3 w-3 text-[#FF5733]" /> Use AI Suggested Reply
                          </button>
                        )}
                      </div>
                    )}
                    <p className="text-[10px] text-slate-400">
                      {new Date(em.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 4. OPPORTUNITY RADAR & CALENDAR ==================== */}
      {subTab === 'calendar' && (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Opportunity Radar + Schedule Form */}
          <div className="space-y-5">
            <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 space-y-3">
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Sparkles className="h-4 w-4 text-[#FF5733]" /> Opportunity Radar ({hotOpportunities.length} Hot / Needs Reply)
              </h3>
              {hotOpportunities.length === 0 ? (
                <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                  No unanswered replies or hot leads right now. Inbound replies with high intent
                  (`MEETING_REQUESTED`, `ACCEPTED`, `HIGH_INTEREST`) surface here automatically.
                </p>
              ) : (
                <div className="space-y-2">
                  {hotOpportunities.map((op) => (
                    <div
                      key={op.id}
                      className="rounded-xl border border-orange-200 bg-orange-50/50 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold">
                        <span>{op.from_email || op.recipient_email}</span>
                        <span className="rounded-full bg-[#FF5733] px-2 py-0.5 text-[10px] text-white">
                          Score {op.opportunity_score ?? 0}/100 · {op.ai_intent}
                        </span>
                      </div>
                      <p className="mt-1 text-slate-700">{op.ai_summary}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form
              onSubmit={handleCreateCalendarEvent}
              className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 space-y-3"
            >
              <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
                <Plus className="h-4 w-4 text-[#0D9488]" /> Schedule School Meeting or Follow-Up
              </h3>
              <select
                value={newEvent.school_id}
                onChange={(e) => setNewEvent({ ...newEvent, school_id: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Link to a school (optional)…</option>
                {schools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.official_name} ({s.district})
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Meeting / Reminder Title *"
                value={newEvent.title}
                onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid gap-2 sm:grid-cols-2">
                <select
                  value={newEvent.event_type}
                  onChange={(e) =>
                    setNewEvent({
                      ...newEvent,
                      event_type: e.target.value as CalendarEventRow['event_type'],
                    })
                  }
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="meeting">Meeting (Auto-sets MEETING_SCHEDULED)</option>
                  <option value="followup">Follow-Up Reminder</option>
                  <option value="call">Intro Phone Call</option>
                  <option value="visit">Campus Visit</option>
                </select>
                <input
                  required
                  type="datetime-local"
                  value={newEvent.start_at}
                  onChange={(e) => setNewEvent({ ...newEvent, start_at: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <input
                placeholder="Location / Google Meet Link"
                value={newEvent.location}
                onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#0B1120] py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
              >
                Save to Calendar
              </button>
            </form>
          </div>

          {/* Upcoming Agenda with 1-Click Google Calendar & .ics Download */}
          <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 space-y-3">
            <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
              <Calendar className="h-4 w-4 text-[#0D9488]" /> Upcoming School Agenda ({calendarEvents.length})
            </h3>
            {calendarEvents.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No school meetings or follow-up reminders scheduled yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {calendarEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#0B1120]">{ev.title}</span>
                      <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                        {ev.event_type} · {ev.status}
                      </span>
                    </div>
                    <p className="text-slate-600">
                      {new Date(ev.start_at).toLocaleString()}
                      {ev.school_name ? ` · ${ev.school_name}` : ''}
                      {ev.location ? ` · ${ev.location}` : ''}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <a
                        href={buildGoogleCalendarUrl(ev)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-blue-700 ring-1 ring-slate-200 hover:bg-blue-50"
                      >
                        Google Calendar <ExternalLink className="h-3 w-3" />
                      </a>
                      <a
                        href={`/api/admin/schools-crm?format=ics&eventId=${encodeURIComponent(ev.id)}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100"
                      >
                        <Download className="h-3 w-3" /> .ics (Apple/Outlook)
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 5. SETUP & BRANDING ==================== */}
      {subTab === 'setup' && (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-2xl bg-white p-6 ring-1 ring-slate-200 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-[#0B1120]">
                Babbal Exchange School CRM — Setup &amp; Branding
              </h3>
              <p className="text-xs text-slate-500">
                Pre-seeded with Babbal Exchange identity. Inbound Reply Webhook:{' '}
                <code className="font-mono text-teal-800">
                  https://www.babbalexchange.com/api/webhooks/inbound
                </code>
              </p>
            </div>
            <div className="flex gap-2 text-[11px] font-bold">
              <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800">
                {emailProviderConfigured ? 'Resend Live' : 'Resend Not Set'}
              </span>
              <span className="rounded-lg bg-teal-100 px-2.5 py-1 text-teal-800">
                {geminiConfigured ? 'Gemini AI Active' : 'Built-in NLP'}
              </span>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-700">
              Brand Name
              <input
                value={crmSettings.brand_name}
                onChange={(e) => setCrmSettings({ ...crmSettings, brand_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Sender Display Name
              <input
                value={crmSettings.sender_name}
                onChange={(e) => setCrmSettings({ ...crmSettings, sender_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Verified Sending Email (Resend)
              <input
                value={crmSettings.sender_email}
                onChange={(e) => setCrmSettings({ ...crmSettings, sender_email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Reply-To Email
              <input
                value={crmSettings.reply_to_email}
                onChange={(e) => setCrmSettings({ ...crmSettings, reply_to_email: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Default Follow-Up Cadence (Days)
              <input
                type="number"
                min={1}
                max={30}
                value={crmSettings.followup_days}
                onChange={(e) =>
                  setCrmSettings({ ...crmSettings, followup_days: Number(e.target.value) })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Timezone
              <input
                value={crmSettings.timezone}
                onChange={(e) => setCrmSettings({ ...crmSettings, timezone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
          </div>

          <label className="block text-xs font-bold text-slate-700">
            Default Email Signature
            <textarea
              rows={4}
              value={crmSettings.signature}
              onChange={(e) => setCrmSettings({ ...crmSettings, signature: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 font-mono text-xs font-normal"
            />
          </label>

          <div className="flex items-center justify-between pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={crmSettings.auto_stage_update}
                onChange={(e) =>
                  setCrmSettings({ ...crmSettings, auto_stage_update: e.target.checked })
                }
              />
              Auto-update pipeline stages on send, AI reply intent, and calendar booking
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              Save Setup &amp; Branding
            </button>
          </div>
        </form>
      )}

      {/* ==================== 6. SEO / AEO / GEO AUDIT ==================== */}
      {subTab === 'seo' && seoAudit && (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-2xl bg-amber-50 p-4 text-xs text-amber-950 ring-1 ring-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <span>{seoAudit.searchConsoleNote}</span>
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Route</th>
                  <th className="px-4 py-3">Search / AEO / GEO Intent</th>
                  <th className="px-4 py-3">Structured Data</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {seoAudit.routes.map((r) => (
                  <tr key={r.path} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#0B1120]">{r.path}</td>
                    <td className="px-4 py-2.5 text-slate-700">{r.intent}</td>
                    <td className="px-4 py-2.5 text-slate-600">{r.schema}</td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                        Technically Indexable
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
