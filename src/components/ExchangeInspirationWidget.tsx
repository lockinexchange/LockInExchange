'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, ArrowRight, Search } from 'lucide-react';
import { Listing } from '@/lib/types';
import { BRAND } from '@/lib/brand/config';

const HAVE_OPTIONS = [
  { label: 'A bicycle', query: 'bicycle' },
  { label: 'A camera', query: 'camera' },
  { label: 'A skill', query: 'design' },
  { label: 'A service', query: 'service' },
  { label: 'Books', query: 'books' },
  { label: 'Furniture', query: 'furniture' },
];

const NEED_OPTIONS = [
  { label: 'A laptop', query: 'laptop' },
  { label: 'Photography services', query: 'photography' },
  { label: 'Sports equipment', query: 'sports' },
  { label: 'Tuition', query: 'tutoring' },
  { label: 'Home appliances', query: 'espresso' },
  { label: 'Something else', query: '' },
];

export function ExchangeInspirationWidget({ listings }: { listings: Listing[] }) {
  const [haveIdx, setHaveIdx] = useState(0);
  const [needIdx, setNeedIdx] = useState(0);

  const selectedHave = HAVE_OPTIONS[haveIdx];
  const selectedNeed = NEED_OPTIONS[needIdx];

  const matchingListings = listings.filter((l) => {
    const hay = `${l.title} ${l.description} ${l.categoryName} ${l.preferences
      .map((p) => p.targetTitle)
      .join(' ')}`.toLowerCase();
    return (
      (selectedNeed.query && hay.includes(selectedNeed.query)) ||
      (selectedHave.query && hay.includes(selectedHave.query))
    );
  });

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
            Try an Exchange Idea
          </span>
          <h2 className="font-display mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">
            See How Your Possessions or Skills Unlock What You Need
          </h2>
        </div>
        <span className="text-[11px] text-slate-500">
          Examples only — matches depend on mutual agreement.
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-11 lg:items-center">
        {/* I HAVE */}
        <div className="lg:col-span-5 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            1. I Have
          </p>
          <div className="flex flex-wrap gap-2">
            {HAVE_OPTIONS.map((opt, idx) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setHaveIdx(idx)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  haveIdx === idx
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-center lg:col-span-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
            <ArrowLeftRight className="h-4 w-4" />
          </span>
        </div>

        {/* I NEED */}
        <div className="lg:col-span-5 space-y-2.5">
          <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            2. I Need
          </p>
          <div className="flex flex-wrap gap-2">
            {NEED_OPTIONS.map((opt, idx) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setNeedIdx(idx)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                  needIdx === idx
                    ? 'bg-teal-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Preview Bar */}
      <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/80 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900">
            Offering <span className="text-teal-700">{selectedHave.label}</span> ↔ Looking for{' '}
            <span className="text-amber-700">{selectedNeed.label}</span>
          </p>
          <p className="text-xs text-slate-600">
            {matchingListings.length > 0
              ? `${matchingListings.length} active listing(s) on ${BRAND.name} align with this swap direction.`
              : 'Be the first to list this exchange opportunity and attract compatible offers.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <Link
            href={`/explore?q=${encodeURIComponent(selectedNeed.query || selectedHave.query)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-100"
          >
            <Search className="h-3.5 w-3.5" /> Explore Matches
          </Link>
          <Link
            href={`/list?have=${encodeURIComponent(selectedHave.label)}&need=${encodeURIComponent(selectedNeed.label)}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white hover:bg-teal-700"
          >
            List What I Have <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
