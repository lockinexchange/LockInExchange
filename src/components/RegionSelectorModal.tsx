'use client';

import { useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import {
  GLOBAL_COUNTRIES,
  WORLD_REGION_GROUPS,
  WorldRegionGroup,
} from '@/lib/regions/config';
import { useRegion } from '@/components/RegionContext';

export function RegionSelectorModal() {
  const {
    country,
    language,
    distanceUnit,
    modalOpen,
    setModalOpen,
    selectCountry,
    setLanguage,
    setDistanceUnit,
  } = useRegion();

  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<WorldRegionGroup | 'All'>('All');

  if (!modalOpen) return null;

  const filtered = GLOBAL_COUNTRIES.filter((c) => {
    if (!c.isEnabled) return false;
    if (selectedGroup !== 'All' && c.regionGroup !== selectedGroup) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.regionGroup.toLowerCase().includes(q) ||
        c.cities.some((ct) => ct.name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Choose your region"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1120]/60 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-5">
          <div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#0D9488]">
              <Globe className="h-3.5 w-3.5" /> Global Regional Experience
            </span>
            <h2 className="font-display mt-1 text-xl font-extrabold text-[#0B1120]">
              Which region would you like to explore?
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Your browsing country and language are saved independently—changing region will not
              overwrite your language or home country.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close region selector"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Independent Language / Distance Controls */}
        <div className="space-y-3 border-b border-slate-100 bg-[#F8F7F4] px-6 py-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search country, region, or city..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm focus:border-[#0D9488] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'ne')}
                aria-label="Preferred language"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700"
              >
                <option value="en">Language: English</option>
                <option value="ne">Language: नेपाली</option>
              </select>

              <select
                value={distanceUnit}
                onChange={(e) => setDistanceUnit(e.target.value as 'km' | 'mi')}
                aria-label="Distance unit"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700"
              >
                <option value="km">Unit: km</option>
                <option value="mi">Unit: miles</option>
              </select>
            </div>
          </div>

          {/* 9 Geographical Groupings */}
          <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setSelectedGroup('All')}
              className={`rounded-full px-3 py-1 transition ${
                selectedGroup === 'All'
                  ? 'bg-[#0B1120] text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
              }`}
            >
              All Regions
            </button>
            {WORLD_REGION_GROUPS.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedGroup(grp)}
                className={`rounded-full px-3 py-1 transition ${
                  selectedGroup === grp
                    ? 'bg-[#0B1120] text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>

        {/* Country Cards */}
        <div className="grid flex-1 gap-3 overflow-y-auto p-6 sm:grid-cols-2">
          {filtered.map((c) => {
            const active = c.code === country.code;
            return (
              <button
                key={c.code}
                type="button"
                onClick={() => {
                  selectCountry(c.code);
                  setModalOpen(false);
                }}
                className={`flex items-start justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-[#0D9488] bg-teal-50/50 ring-1 ring-[#0D9488]'
                    : 'border-slate-200 bg-white hover:border-slate-400'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xl" aria-hidden="true">
                      {c.flag}
                    </span>
                    <span className="font-display text-sm font-extrabold text-[#0B1120]">
                      {c.name}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[#0D9488]">{c.regionGroup}</p>
                  <p className="text-[11px] text-slate-500">{c.adminHierarchyLabel}</p>
                  <p className="text-[10px] text-slate-400">
                    Languages: {c.supportedLanguages.map((l) => (l === 'ne' ? 'नेपाली' : 'English')).join(', ')}
                  </p>
                </div>
                {active && (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0D9488] text-white">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
