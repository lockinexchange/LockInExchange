'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, MapPin, Sparkles } from 'lucide-react';
import { ExchangeMatch, MatchKind } from '@/lib/matching/engine';

const KIND_LABELS: Record<MatchKind, { label: string; badge: string }> = {
  direct_match: { label: 'Direct Reciprocal Match', badge: 'bg-emerald-100 text-emerald-800' },
  potential_match: { label: 'Potential Match', badge: 'bg-teal-100 text-teal-800' },
  alternative_match: { label: 'Alternative Match', badge: 'bg-amber-100 text-amber-800' },
};

export default function PotentialMatchesPage() {
  const [matches, setMatches] = useState<ExchangeMatch[]>([]);
  const [filter, setFilter] = useState<MatchKind | 'all'>('all');

  useEffect(() => {
    fetch('/api/matches')
      .then((r) => r.json())
      .then((d) => setMatches(d.matches || []));
  }, []);

  const visible = filter === 'all' ? matches : matches.filter((m) => m.matchKind === filter);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Sparkles className="h-4 w-4" /> Exchange Matching Engine
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl">
          Your Potential Matches
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          We compare what people have with what others want to surface reciprocal Direct Matches,
          one-way Potential Matches, and open Alternative Matches. Owners always decide.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {[
          { id: 'all', label: `All Matches (${matches.length})` },
          { id: 'direct_match', label: 'Direct Reciprocal Matches' },
          { id: 'potential_match', label: 'Potential Matches' },
          { id: 'alternative_match', label: 'Alternative Matches' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setFilter(t.id as MatchKind | 'all')}
            className={`rounded-xl px-4 py-2 transition ${
              filter === t.id
                ? 'bg-slate-900 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
            No matches in this filter yet. Publish a listing with up to 3 preferred items to unlock reciprocal matching!
          </div>
        ) : (
          visible.map((m) => {
            const meta = KIND_LABELS[m.matchKind];
            return (
              <article
                key={m.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${meta.badge}`}>
                    {meta.label}
                  </span>
                  {m.sameCity && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
                      <MapPin className="h-3.5 w-3.5" /> Same City ({m.sourceListing.city})
                    </span>
                  )}
                </div>

                <div className="grid gap-4 md:grid-cols-11 md:items-center">
                  <div className="rounded-xl bg-slate-50 p-4 md:col-span-5">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      Listing A · {m.sourceListing.ownerDisplayName}
                    </span>
                    <Link
                      href={`/listings/${m.sourceListing.id}`}
                      className="mt-1 block text-sm font-extrabold text-slate-900 hover:text-teal-700"
                    >
                      {m.sourceListing.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      Wants: {m.sourceListing.preferences.map((p) => p.targetTitle).join(', ') || 'Open to offers'}
                    </p>
                  </div>

                  <div className="flex justify-center md:col-span-1">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                      <ArrowLeftRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-4 md:col-span-5">
                    <span className="text-[10px] font-bold uppercase text-slate-500">
                      Listing B · {m.candidateListing.ownerDisplayName}
                    </span>
                    <Link
                      href={`/listings/${m.candidateListing.id}`}
                      className="mt-1 block text-sm font-extrabold text-slate-900 hover:text-teal-700"
                    >
                      {m.candidateListing.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-600">
                      Wants: {m.candidateListing.preferences.map((p) => p.targetTitle).join(', ') || 'Open to offers'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                  <p className="text-xs text-slate-600">
                    <strong>Why suggested:</strong> {m.reason}
                  </p>
                  <Link
                    href={`/exchange?target=${m.candidateListing.id}`}
                    className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-teal-700"
                  >
                    Start Exchange Offer
                  </Link>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
