'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Globe,
  HardDrive,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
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

const NepalSchoolMap = dynamic(() => import('@/components/NepalSchoolMap'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[420px] items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
      Loading Nepal National School Map…
    </div>
  ),
});

type SubTab = 'database' | 'map' | 'outreach' | 'seo';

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
  recipient_email: string;
  template_key: string;
  language: string;
  subject: string;
  body: string;
  delivery_status: string;
  provider_message_id: string | null;
  provider_response: string | null;
  sent_by: string;
  sent_at: string | null;
  created_at: string;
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

export function AdminSchoolCrm() {
  const [subTab, setSubTab] = useState<SubTab>('database');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ type: 'ok' | 'warn' | 'err'; text: string } | null>(null);

  const [schools, setSchools] = useState<SchoolProspectRecord[]>([]);
  const [coverage, setCoverage] = useState<CoverageSummary | null>(null);
  const [emails, setEmails] = useState<OutreachEmailLog[]>([]);
  const [templates, setTemplates] = useState<SchoolEmailTemplate[]>([]);
  const [emailProviderConfigured, setEmailProviderConfigured] = useState(false);
  const [seoAudit, setSeoAudit] = useState<SeoAuditData | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [provinceFilter, setProvinceFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');

  // Selected school for inspection / edit / map
  const [selectedSchool, setSelectedSchool] = useState<SchoolProspectRecord | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<SchoolProspectRecord>>({});

  // Add School form & Bulk CSV Import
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

  // 1-School Email Studio
  const [emailSchoolId, setEmailSchoolId] = useState<string>('');
  const [templateKey, setTemplateKey] = useState<string>('intro_ex_changeable_en');
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [emailLanguage, setEmailLanguage] = useState<'en' | 'ne'>('en');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [crmRes, seoRes] = await Promise.all([
        fetch('/api/admin/schools-crm', { cache: 'no-store' }),
        fetch('/api/admin/seo-audit', { cache: 'no-store' }),
      ]);
      if (crmRes.ok) {
        const data = await crmRes.json();
        setSchools(data.schools || []);
        setCoverage(data.coverage || null);
        setEmails(data.emails || []);
        setTemplates(data.templates || []);
        setEmailProviderConfigured(Boolean(data.emailProviderConfigured));
      } else {
        setBanner({ type: 'err', text: 'Failed to load School Intelligence CRM.' });
      }
      if (seoRes.ok) {
        setSeoAudit(await seoRes.json());
      }
    } catch {
      setBanner({ type: 'err', text: 'Network error while loading School CRM & SEO data.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schools.filter((s) => {
      if (provinceFilter !== 'ALL' && s.province !== provinceFilter) return false;
      if (priorityFilter !== 'ALL' && s.priority !== priorityFilter) return false;
      if (!q) return true;
      return (
        s.official_name.toLowerCase().includes(q) ||
        s.district.toLowerCase().includes(q) ||
        s.municipality.toLowerCase().includes(q) ||
        (s.official_email || '').toLowerCase().includes(q) ||
        (s.school_code || '').toLowerCase().includes(q)
      );
    });
  }, [schools, search, provinceFilter, priorityFilter]);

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
        setNewSchool((prev) => ({
          ...prev,
          official_name: '',
          municipality: '',
          locality: '',
          official_email: '',
          official_phone: '',
          official_website: '',
          contact_person_name: '',
          latitude: '',
          longitude: '',
          source_url: '',
        }));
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
        const extra =
          data.validationErrors?.length > 0
            ? ` (${data.validationErrors.length} rows had validation warnings)`
            : '';
        setBanner({
          type: 'ok',
          text: `Imported ${data.importedCount} new schools, skipped ${data.skippedDuplicates} duplicates${extra}.`,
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

  if (loading) {
    return (
      <div className="rounded-3xl bg-white p-8 text-center text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
        Loading Nepal National School Intelligence CRM & SEO Audit…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Governance & Separation Banner */}
      <div className="flex flex-col gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 text-xs text-teal-950">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
          <div>
            <p className="font-bold">
              Internal Nepal School Intelligence CRM (Admin-Only · Strict Separation)
            </p>
            <p className="mt-0.5 text-teal-900/80">
              Records here are <strong>outreach prospects</strong> only — never exposed publicly and
              never granted EX Changeable School badges. Official participants appear exclusively in
              the <strong>Schools</strong> tab after submitting an application.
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
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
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

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          { id: 'database', label: `National Database (${schools.length})`, icon: Search },
          { id: 'map', label: `Nepal School Map (${coverage?.withMappedCoordsCount ?? 0} pinned)`, icon: MapPin },
          { id: 'outreach', label: `1-School Email Studio (${emails.length} logged)`, icon: Mail },
          { id: 'seo', label: `SEO / AEO / GEO Audit (${seoAudit?.totalPublicRoutes ?? 0} routes)`, icon: Globe },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as SubTab)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 transition ${
                subTab === t.id
                  ? 'bg-[#FF5733] text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. NATIONAL DATABASE & 7-PROVINCE / 77-DISTRICT COVERAGE */}
      {subTab === 'database' && (
        <div className="space-y-6">
          {coverage && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                { label: 'Provinces Covered', value: `${coverage.coveredProvinces} / ${coverage.totalProvinces}`, sub: 'All 7 Provinces tracked' },
                { label: 'Districts Covered', value: `${coverage.coveredDistricts} / ${coverage.totalDistricts}`, sub: '77-District national registry' },
                { label: 'Schools Indexed', value: String(coverage.totalSchools), sub: `${coverage.verifiedOfficialCount} verified official` },
                { label: 'Verified Emails', value: String(coverage.withOfficialEmailCount), sub: 'Zero fabricated addresses' },
                { label: 'Mapped Coordinates', value: String(coverage.withMappedCoordsCount), sub: `${coverage.contactedCount} contacted` },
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

          {/* 7-Province Breakdown */}
          {coverage && (
            <div className="overflow-x-auto rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  7-Province & 77-District Coverage Tracker
                </h3>
                <span className="text-[11px] text-slate-500">
                  Honest real-time counts — ready for CEHRD & municipal expansion
                </span>
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Province</th>
                    <th className="py-2 pr-4">Districts Covered</th>
                    <th className="py-2 pr-4">Schools</th>
                    <th className="py-2 pr-4">Verified</th>
                    <th className="py-2 pr-4">With Email</th>
                    <th className="py-2">Mapped</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {coverage.byProvince.map((row) => (
                    <tr key={row.province} className="hover:bg-slate-50">
                      <td className="py-2 pr-4 font-bold text-[#0B1120]">{row.province}</td>
                      <td className="py-2 pr-4">
                        {row.coveredDistricts} / {row.totalDistricts}
                      </td>
                      <td className="py-2 pr-4 font-semibold">{row.schoolCount}</td>
                      <td className="py-2 pr-4">{row.verifiedCount}</td>
                      <td className="py-2 pr-4">{row.withEmailCount}</td>
                      <td className="py-2">{row.withCoordsCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Filter Bar + Add Button */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search school, district, municipality…"
                  className="rounded-xl border border-slate-200 py-2 pl-8 pr-3 text-xs focus:border-[#0B1120] focus:outline-none"
                />
              </div>
              <select
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">All 7 Provinces</option>
                {ALL_NEPAL_PROVINCES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
                <option value="NEEDS_RESEARCH">NEEDS_RESEARCH</option>
              </select>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCsvImport((v) => !v);
                  setShowAddForm(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Upload className="h-3.5 w-3.5" /> Import CEHRD / CSV Roster
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAddForm((v) => !v);
                  setShowCsvImport(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D9488] px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Researched School
              </button>
            </div>
          </div>

          {/* Bulk CSV Roster Import Drawer */}
          {showCsvImport && (
            <div className="space-y-3 rounded-2xl border border-slate-300 bg-white p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0B1120]">
                    Bulk Import Official CEHRD / Municipal School Roster (CSV)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Validates every row against all 7 Provinces &amp; 77 Districts, skips duplicates
                    automatically, and keeps blank emails/phones as NULL (zero fabrication).
                  </p>
                </div>
                <button type="button" onClick={() => setShowCsvImport(false)}>
                  <X className="h-4 w-4 text-slate-400" />
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200">
                  <Upload className="h-3.5 w-3.5" /> Choose .csv file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      file.text().then((txt) => setCsvText(txt));
                    }}
                  />
                </label>
                <span className="text-[11px] text-slate-500">
                  Required columns: <code>official_name, province, district, municipality</code> (up
                  to 500 rows per import)
                </span>
              </div>
              <textarea
                rows={6}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 p-3 font-mono text-[11px]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCsvImport(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBulkImportCsv}
                  className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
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
              <p className="text-[11px] text-slate-500">
                Leave email, phone, or coordinates blank if not yet verified from an official source.
              </p>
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
                  placeholder="Municipality / Rural Municipality *"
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
                <input
                  placeholder="Official Website URL"
                  value={newSchool.official_website}
                  onChange={(e) => setNewSchool({ ...newSchool, official_website: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Source Name (e.g. CEHRD / Official Site)"
                  value={newSchool.source_name}
                  onChange={(e) => setNewSchool({ ...newSchool, source_name: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={newSchool.ownership_type}
                  onChange={(e) => setNewSchool({ ...newSchool, ownership_type: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="government_community">Government / Community</option>
                  <option value="institutional_private">Institutional / Private</option>
                  <option value="trust_foundation">Trust / Foundation</option>
                  <option value="cooperative">Cooperative</option>
                  <option value="religious_cultural">Religious / Cultural</option>
                  <option value="specialised">Specialised</option>
                  <option value="other">Other</option>
                </select>
                <input
                  placeholder="Latitude (optional)"
                  value={newSchool.latitude}
                  onChange={(e) => setNewSchool({ ...newSchool, latitude: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <input
                  placeholder="Longitude (optional)"
                  value={newSchool.longitude}
                  onChange={(e) => setNewSchool({ ...newSchool, longitude: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <select
                  value={newSchool.priority}
                  onChange={(e) => setNewSchool({ ...newSchool, priority: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                >
                  <option value="HIGH">Priority: HIGH</option>
                  <option value="MEDIUM">Priority: MEDIUM</option>
                  <option value="LOW">Priority: LOW</option>
                  <option value="NEEDS_RESEARCH">Priority: NEEDS_RESEARCH</option>
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  Save School Record
                </button>
              </div>
            </form>
          )}

          {/* Schools Table */}
          <div className="overflow-x-auto rounded-2xl bg-white ring-1 ring-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">School</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Contact</th>
                  <th className="px-4 py-3">Stage</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSchools.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#0B1120]">{s.official_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.school_code || 'Unassigned'} · {s.ownership_type.replace(/_/g, ' ')}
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
                        <p className="font-mono text-[11px] text-teal-800">{s.official_email}</p>
                      ) : (
                        <p className="text-[11px] italic text-slate-400">Email unverified</p>
                      )}
                      {s.official_website && (
                        <a
                          href={s.official_website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:underline"
                        >
                          Website <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-lg bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700">
                        {s.outreach_stage}
                      </span>
                      {(s.do_not_contact || s.opted_out) && (
                        <span className="ml-1 inline-block rounded-lg bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                          DNC
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-lg px-2 py-1 text-[10px] font-bold ${
                          s.priority === 'HIGH'
                            ? 'bg-orange-100 text-orange-800'
                            : s.priority === 'MEDIUM'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {s.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => openSchoolEditor(s)}
                          className="rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-200"
                        >
                          Edit / Verify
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
                {filteredSchools.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-xs text-slate-500">
                      No schools match the current filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Inline Edit / Verification Drawer */}
          {selectedSchool && (
            <div className="space-y-4 rounded-2xl border-2 border-[#0B1120] bg-white p-5">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5733]">
                    Editing Prospect Record · {selectedSchool.school_code}
                  </span>
                  <h3 className="text-base font-extrabold text-[#0B1120]">
                    {selectedSchool.official_name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {selectedSchool.municipality}, {selectedSchool.district} ({selectedSchool.province} Province) · Source: {selectedSchool.source_name}
                  </p>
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
                  Official Website
                  <input
                    value={String(editDraft.official_website ?? '')}
                    onChange={(e) => setEditDraft({ ...editDraft, official_website: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600">
                  Contact Person Name
                  <input
                    value={String(editDraft.contact_person_name ?? '')}
                    onChange={(e) =>
                      setEditDraft({ ...editDraft, contact_person_name: e.target.value })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  />
                </label>
                <label className="text-[11px] font-bold text-slate-600">
                  Outreach Pipeline Stage (26 Stages)
                  <select
                    value={String(editDraft.outreach_stage ?? 'RESEARCH_PENDING')}
                    onChange={(e) => setEditDraft({ ...editDraft, outreach_stage: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  >
                    {SCHOOL_OUTREACH_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-bold text-slate-600">
                  Priority
                  <select
                    value={String(editDraft.priority ?? 'MEDIUM')}
                    onChange={(e) =>
                      setEditDraft({
                        ...editDraft,
                        priority: e.target.value as SchoolProspectRecord['priority'],
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                  >
                    <option value="HIGH">HIGH</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="LOW">LOW</option>
                    <option value="NEEDS_RESEARCH">NEEDS_RESEARCH</option>
                  </select>
                </label>
              </div>

              <label className="block text-[11px] font-bold text-slate-600">
                Internal Notes
                <textarea
                  rows={2}
                  value={String(editDraft.internal_notes ?? '')}
                  onChange={(e) => setEditDraft({ ...editDraft, internal_notes: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-normal"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(editDraft.email_verified)}
                      onChange={(e) =>
                        setEditDraft({
                          ...editDraft,
                          email_verified: e.target.checked,
                          verification_status: e.target.checked
                            ? 'VERIFIED_OFFICIAL'
                            : 'PARTIALLY_VERIFIED',
                        })
                      }
                    />
                    Email Verified
                  </label>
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
                    className="rounded-xl bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100"
                  >
                    Open in Email Studio
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleUpdateSchool}
                    className="rounded-xl bg-[#0B1120] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. INTERACTIVE NEPAL SCHOOL MAP */}
      {subTab === 'map' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-4 text-xs ring-1 ring-slate-200">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#0D9488]" /> Officially Onboarded
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#FF5733]" /> Exact Verified Coords
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#D97706]" /> Approx Geocoded
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <span className="h-3 w-3 rounded-full bg-[#475569]" /> Municipality Only
              </span>
            </div>
            <span className="text-[11px] text-slate-500">
              Click any pin to inspect or start 1-school outreach
            </span>
          </div>

          <NepalSchoolMap
            schools={filteredSchools}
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
                  {selectedSchool.municipality}, {selectedSchool.district} ({selectedSchool.province} Province) · Precision:{' '}
                  <strong>{selectedSchool.coord_precision}</strong> · Stage:{' '}
                  <strong>{selectedSchool.outreach_stage}</strong>
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setSubTab('database')}
                  className="rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  Edit in Database
                </button>
                <button
                  type="button"
                  onClick={() => openInEmailStudio(selectedSchool)}
                  className="rounded-xl bg-[#FF5733] px-3.5 py-2 text-xs font-bold text-white hover:bg-orange-600"
                >
                  Draft Outreach Email
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. ONE-SCHOOL-AT-A-TIME BILINGUAL EMAIL STUDIO */}
      {subTab === 'outreach' && (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200 lg:col-span-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B1120]">
                  One-School-at-a-Time Outreach Studio (EN & नेपाली)
                </h3>
                <p className="text-[11px] text-slate-500">
                  No bulk blasting. Every email requires explicit review, verified address, and
                  unsubscribe instructions.
                </p>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                  emailProviderConfigured
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                {emailProviderConfigured ? 'Resend Live' : 'Draft-Only (No EMAIL_API_KEY)'}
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
                      {s.official_name} ({s.district})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-[11px] font-bold text-slate-600">
                2. Template (English / नेपाली)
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
                rows={12}
                value={emailBody}
                onChange={(e) => setEmailBody(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 p-3 font-mono text-xs font-normal leading-relaxed"
              />
            </label>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(`Subject: ${emailSubject}\n\n${emailBody}`);
                  setBanner({ type: 'ok', text: 'Copied subject & body to clipboard.' });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Text
              </button>
              <button
                type="button"
                disabled={
                  busy ||
                  !emailSchoolId ||
                  Boolean(selectedOutreachSchool?.do_not_contact) ||
                  Boolean(selectedOutreachSchool?.opted_out)
                }
                onClick={handleSendEmail}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-600 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                {emailProviderConfigured ? 'Approve & Send Live' : 'Approve & Log Draft'}
              </button>
            </div>
          </div>

          {/* Outreach History */}
          <div className="space-y-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 lg:col-span-2">
            <h3 className="text-sm font-extrabold text-[#0B1120]">Outreach Email Log</h3>
            {emails.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                No school outreach emails logged yet. Select a school on the left to review and
                send your first personalised invitation.
              </p>
            ) : (
              <div className="max-h-[520px] space-y-2.5 overflow-y-auto pr-1">
                {emails.map((em) => (
                  <div
                    key={em.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-bold text-[#0B1120]">
                        {em.recipient_email}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                          em.delivery_status === 'accepted'
                            ? 'bg-emerald-100 text-emerald-800'
                            : em.delivery_status === 'provider_not_configured'
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {em.delivery_status}
                      </span>
                    </div>
                    <p className="mt-1 font-semibold text-slate-800">{em.subject}</p>
                    {em.provider_response && (
                      <p className="mt-1 text-[11px] text-slate-500">{em.provider_response}</p>
                    )}
                    <p className="mt-1 text-[10px] text-slate-400">
                      {em.language.toUpperCase()} · {em.sent_by} ·{' '}
                      {new Date(em.created_at).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. SEO / AEO / GEO ROUTE AUDIT */}
      {subTab === 'seo' && seoAudit && (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500">Canonical Domain</p>
              <p className="mt-1 truncate text-sm font-extrabold text-[#0B1120]">
                {seoAudit.canonicalDomain}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500">Indexable Routes</p>
              <p className="font-display mt-1 text-2xl font-extrabold text-teal-700">
                {seoAudit.indexableRoutes} / {seoAudit.totalPublicRoutes}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500">Excluded Private</p>
              <p className="mt-1 text-xs font-bold text-slate-700">
                {seoAudit.excludedPrivateRoutes.join(', ')}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <p className="text-[11px] font-bold uppercase text-slate-500">Crawl Endpoints</p>
              <div className="mt-1 flex flex-wrap gap-2 text-xs font-bold">
                <a
                  href={seoAudit.sitemapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  sitemap.xml <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href={seoAudit.robotsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                >
                  robots.txt <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>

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
                  <th className="px-4 py-3">Sitemap</th>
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
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        {r.inSitemap ? 'Included' : 'Omitted'}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                        {r.indexable ? 'Technically Indexable' : 'Noindex'}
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
