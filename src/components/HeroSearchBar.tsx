'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Search } from 'lucide-react';
import { trackEvent } from '@/lib/analytics/events';

const QUICK_SEARCHES = [
  'Bicycle for laptop',
  'Football boots',
  'Furniture in Kathmandu',
  'Free books',
  'Camera',
];

export function HeroSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  function submitSearch(term: string) {
    const cleaned = term.trim();
    trackEvent('search', { searchTermLength: cleaned.length });
    router.push(cleaned ? `/explore?q=${encodeURIComponent(cleaned)}` : '/explore');
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitSearch(query);
  }

  return (
    <div className="mx-auto mt-8 max-w-2xl space-y-3">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl ring-1 ring-white/20"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What are you looking for? (e.g. Bicycle for laptop, Free books...)"
            aria-label="Search items, services, or exchanges"
            className="w-full rounded-xl bg-transparent py-2.5 pl-10 pr-3 text-sm font-medium text-[#0B1120] placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:bg-[#E64622]"
        >
          Search
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-center gap-2 text-[11px]">
        <span className="font-semibold uppercase tracking-wider text-slate-400">Try:</span>
        {QUICK_SEARCHES.map((term) => (
          <button
            key={term}
            type="button"
            onClick={() => submitSearch(term)}
            className="rounded-full bg-white/10 px-3 py-1 font-medium text-slate-200 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white"
          >
            {term}
          </button>
        ))}
      </div>
    </div>
  );
}
