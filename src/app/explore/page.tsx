'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  Bookmark,
  LayoutGrid,
  List as ListIcon,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { Listing } from '@/lib/types';
import { ListingCard } from '@/components/ListingCard';
import { ClientCmsBannerStrip } from '@/components/CmsBannerStrip';

function ExploreContent() {
  const searchParams = useSearchParams();
  const [listings, setListings] = useState<Listing[]>([]);
  const [q, setQ] = useState(() => searchParams.get('q') || '');
  const [category, setCategory] = useState(() => searchParams.get('category') || '');
  const [division, setDivision] = useState(() => searchParams.get('division') || '');
  const [intention, setIntention] = useState<'' | 'EXCHANGE' | 'GIVE_AWAY'>(() => {
    const raw = searchParams.get('intention');
    return raw === 'EXCHANGE' || raw === 'GIVE_AWAY' ? raw : '';
  });
  const [condition, setCondition] = useState('');
  const [city, setCity] = useState(() => searchParams.get('city') || '');
  const [sortBy, setSortBy] = useState<'newest' | 'popular'>('newest');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedOnly, setSavedOnly] = useState(false);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const nextQ = searchParams.get('q');
    const nextCat = searchParams.get('category');
    const nextDiv = searchParams.get('division');
    const nextInt = searchParams.get('intention');
    const nextCity = searchParams.get('city');
    if (nextQ !== null) setQ(nextQ);
    if (nextCat !== null) setCategory(nextCat);
    if (nextDiv !== null) setDivision(nextDiv);
    if (nextInt === 'EXCHANGE' || nextInt === 'GIVE_AWAY') setIntention(nextInt);
    if (nextCity !== null) setCity(nextCity);
  }, [searchParams]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('babbal_saved_listings');
      if (raw) setSavedIds(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (division) params.set('division', division);
    if (intention) params.set('intention', intention);
    if (city) params.set('city', city);

    setLoading(true);
    fetch(`/api/listings?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        setListings(data.listings || []);
      })
      .finally(() => setLoading(false));
  }, [q, category, division, intention, city]);

  const visibleListings = listings
    .filter((l) => {
      if (condition && (l.condition || '').toLowerCase() !== condition.toLowerCase()) return false;
      if (savedOnly && !savedIds.includes(l.id)) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'popular') return b.viewCount - a.viewCount;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-6">
      <ClientCmsBannerStrip placement="explore_top" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5733]">
            BABBAL DISCOVERY
          </span>
          <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-[#0B1120] sm:text-4xl">
            Explore Exchanges & Give Aways
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search items, services, skills, and property. Zero asking prices—only mutual value and generosity.
          </p>
        </div>

        {/* Intention Quick Tabs */}
        <div className="inline-flex rounded-xl border border-[#E5E2DC] bg-white p-1 text-xs font-extrabold">
          {[
            { id: '', label: 'All' },
            { id: 'EXCHANGE', label: 'Exchange' },
            { id: 'GIVE_AWAY', label: 'Give Away (Free)' },
          ].map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={() => setIntention(tab.id as '' | 'EXCHANGE' | 'GIVE_AWAY')}
              className={`rounded-lg px-3.5 py-2 transition ${intention === tab.id
                ? 'bg-[#0B1120] text-white'
                : 'text-slate-600 hover:text-[#0B1120]'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filter Bar */}
      <div className="grid gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search items, services, or what people want..."
            className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-[#0D9488] focus:outline-none"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-[#0D9488] focus:outline-none"
        >
          <option value="">All 20 Categories</option>
          {INITIAL_CATEGORIES.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nameEn}
            </option>
          ))}
        </select>

        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-[#0D9488] focus:outline-none"
        >
          <option value="">Any Condition</option>
          <option value="Like New">Like New</option>
          <option value="Very Good">Very Good</option>
          <option value="Good">Good</option>
        </select>

        <select
          value={division}
          onChange={(e) => setDivision(e.target.value)}
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium focus:border-[#0D9488] focus:outline-none"
        >
          <option value="">All Divisions</option>
          <option value="community">Community Exchange</option>
          <option value="business">Business Exchange</option>
        </select>

        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City (e.g. Kathmandu)"
          className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-[#0D9488] focus:outline-none"
        />
      </div>

      {/* Controls Row: Count, Saved toggle, Sort, Grid/List */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#0D9488]" />
          Showing {visibleListings.length} active listing(s)
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 font-bold transition ${savedOnly
              ? 'border-[#FF5733] bg-[#FF5733]/10 text-[#FF5733]'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
          >
            <Bookmark className="h-3.5 w-3.5" /> Saved ({savedIds.length})
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'popular')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="popular">Sort: Most Viewed</option>
          </select>

          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`rounded-lg p-1.5 ${viewMode === 'grid' ? 'bg-[#0B1120] text-white' : 'text-slate-500'}`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`rounded-lg p-1.5 ${viewMode === 'list' ? 'bg-[#0B1120] text-white' : 'text-slate-500'}`}
            >
              <ListIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : visibleListings.length === 0 ? (
        <div className="rounded-3xl border border-[#E5E2DC] bg-white p-12 text-center shadow-sm space-y-4">
          <span className="inline-flex rounded-full bg-[#0D9488]/10 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#0D9488]">
            FRESH COMMUNITY CATALOG
          </span>
          <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
            Be Among the First to List in This Category
          </h2>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-600">
            No matching community listings yet—we never fill the catalog with placeholder items.
            Post what you have for Exchange or Give Away in under 60 seconds, with or without an account.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/list"
              className="rounded-xl bg-[#FF5733] px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm hover:bg-[#E64622]"
            >
              Offer What I Have
            </Link>
            <Link
              href="/nearby"
              className="rounded-xl border border-slate-200 px-6 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Explore Nearby Map
            </Link>
          </div>
        </div>
      ) : (
        <div
          className={
            viewMode === 'grid'
              ? 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3'
              : 'mx-auto max-w-4xl space-y-4'
          }
        >
          {visibleListings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-xs text-slate-500">
          Loading Babbal Exchange catalog…
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
