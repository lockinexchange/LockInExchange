'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Globe, Megaphone, Plus, Trash2 } from 'lucide-react';
import { CmsAnnouncement, DEFAULT_HOMEPAGE_CMS, HomepageCmsSettings } from '@/lib/cms/store';

export function AdminCmsManager() {
  const [homepage, setHomepage] = useState<HomepageCmsSettings>(DEFAULT_HOMEPAGE_CMS);
  const [announcements, setAnnouncements] = useState<CmsAnnouncement[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [newAnn, setNewAnn] = useState({
    title: '',
    body: '',
    cta_label: '',
    cta_href: '/explore',
    placement: 'homepage_top' as CmsAnnouncement['placement'],
    tone: 'teal' as CmsAnnouncement['tone'],
    status: 'published' as CmsAnnouncement['status'],
  });

  const loadCms = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/cms?scope=admin', { cache: 'no-store' });
      if (res.ok) {
        const d = await res.json();
        if (d.homepage) setHomepage(d.homepage);
        setAnnouncements(d.announcements || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCms();
  }, [loadCms]);

  async function saveHomepage(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await fetch('/api/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_homepage', ...homepage }),
    });
    setBusy(false);
    if (res.ok) {
      setNotice('Homepage Hero saved & revalidated live on babbalexchange.com!');
      await loadCms();
    } else {
      setNotice('Failed to save homepage settings.');
    }
  }

  async function createAnnouncement(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    const res = await fetch('/api/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'create_announcement', ...newAnn }),
    });
    setBusy(false);
    if (res.ok) {
      setNotice('Announcement banner created & propagated live!');
      setNewAnn({
        title: '',
        body: '',
        cta_label: '',
        cta_href: '/explore',
        placement: 'homepage_top',
        tone: 'teal',
        status: 'published',
      });
      await loadCms();
    }
  }

  async function toggleStatus(id: string, status: CmsAnnouncement['status']) {
    setBusy(true);
    await fetch('/api/cms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'update_announcement_status', id, status }),
    });
    setBusy(false);
    setNotice(`Banner status updated to "${status}" & revalidated live.`);
    await loadCms();
  }

  async function deleteAnn(id: string) {
    setBusy(true);
    await fetch(`/api/cms?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    setBusy(false);
    setNotice('Announcement deleted & homepage revalidated.');
    await loadCms();
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-xs text-slate-500">
        Loading Homepage CMS &amp; Banners…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> {notice}
        </div>
      )}

      {/* 1. HOMEPAGE HERO EDITOR */}
      <form
        onSubmit={saveHomepage}
        className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B1120]">
            <Globe className="h-5 w-5 text-[#0D9488]" /> Live Homepage Hero CMS
          </h2>
          <span className="text-[11px] font-semibold text-teal-700">
            Instant Admin → Public propagation via Supabase + revalidatePath(&apos;/&apos;)
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-700">
            Hero Eyebrow Badge
            <input
              value={homepage.hero_badge}
              onChange={(e) => setHomepage({ ...homepage, hero_badge: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Hero Main Headline
            <input
              value={homepage.hero_title}
              onChange={(e) => setHomepage({ ...homepage, hero_title: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700 sm:col-span-2">
            Hero Supporting Description
            <textarea
              rows={2}
              value={homepage.hero_subtitle}
              onChange={(e) => setHomepage({ ...homepage, hero_subtitle: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Primary Highlight CTA Label
            <input
              value={homepage.secondary_cta_label}
              onChange={(e) => setHomepage({ ...homepage, secondary_cta_label: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Primary Highlight CTA Link
            <input
              value={homepage.secondary_cta_href}
              onChange={(e) => setHomepage({ ...homepage, secondary_cta_href: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Secondary CTA Label
            <input
              value={homepage.primary_cta_label}
              onChange={(e) => setHomepage({ ...homepage, primary_cta_label: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
          <label className="text-xs font-bold text-slate-700">
            Secondary CTA Link
            <input
              value={homepage.primary_cta_href}
              onChange={(e) => setHomepage({ ...homepage, primary_cta_href: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
            />
          </label>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            Save &amp; Publish to Homepage
          </button>
        </div>
      </form>

      {/* 2. DYNAMIC ANNOUNCEMENTS & BANNERS */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={createAnnouncement}
          className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3"
        >
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
            <Plus className="h-4 w-4 text-[#FF5733]" /> Create Dynamic Banner / Announcement
          </h3>
          <input
            required
            placeholder="Banner Headline *"
            value={newAnn.title}
            onChange={(e) => setNewAnn({ ...newAnn, title: e.target.value })}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
          />
          <textarea
            required
            rows={2}
            placeholder="Banner Message *"
            value={newAnn.body}
            onChange={(e) => setNewAnn({ ...newAnn, body: e.target.value })}
            className="w-full rounded-xl border border-slate-300 p-3 text-xs"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              placeholder="CTA Button Label (optional)"
              value={newAnn.cta_label}
              onChange={(e) => setNewAnn({ ...newAnn, cta_label: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <input
              placeholder="CTA Link (e.g. /ex-changeable)"
              value={newAnn.cta_href}
              onChange={(e) => setNewAnn({ ...newAnn, cta_href: e.target.value })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />
            <select
              value={newAnn.placement}
              onChange={(e) =>
                setNewAnn({ ...newAnn, placement: e.target.value as CmsAnnouncement['placement'] })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="homepage_top">Homepage Top Banner</option>
              <option value="homepage_section">Homepage Mid Section</option>
              <option value="explore_top">Explore Page Banner</option>
              <option value="schools_banner">EX Changeable Schools Banner</option>
            </select>
            <select
              value={newAnn.tone}
              onChange={(e) => setNewAnn({ ...newAnn, tone: e.target.value as CmsAnnouncement['tone'] })}
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
            >
              <option value="teal">Teal (Community)</option>
              <option value="coral">Coral (Highlight)</option>
              <option value="navy">Deep Navy (Official)</option>
              <option value="amber">Amber (Notice)</option>
            </select>
          </div>
          <div className="flex items-center justify-between pt-1">
            <select
              value={newAnn.status}
              onChange={(e) =>
                setNewAnn({ ...newAnn, status: e.target.value as CmsAnnouncement['status'] })
              }
              className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-bold"
            >
              <option value="published">Publish Immediately</option>
              <option value="draft">Save as Draft</option>
            </select>
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#E64622]"
            >
              Save Banner
            </button>
          </div>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-[#0B1120]">
            <Megaphone className="h-4 w-4 text-[#0D9488]" /> Active &amp; Draft Banners ({announcements.length})
          </h3>
          {announcements.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
              No banners created yet. Any banner published on the left appears live on the public
              website immediately.
            </p>
          ) : (
            <div className="space-y-2.5">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-extrabold text-[#0B1120]">{a.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        a.status === 'published'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {a.status}
                    </span>
                  </div>
                  <p className="text-slate-600">{a.body}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] font-semibold text-slate-500">
                      Placement: {a.placement}
                    </span>
                    <div className="flex gap-1.5">
                      {a.status === 'published' ? (
                        <button
                          type="button"
                          onClick={() => toggleStatus(a.id, 'draft')}
                          className="rounded-lg bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-900"
                        >
                          Unpublish
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => toggleStatus(a.id, 'published')}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          Publish Live
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deleteAnn(a.id)}
                        className="rounded-lg bg-red-50 px-2 py-1 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
