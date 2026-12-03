'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Gift, Globe, MapPin, Navigation, Repeat2, Sparkles } from 'lucide-react';
import { useRegion } from '@/components/RegionContext';
import { PublicNearbyListing } from '@/lib/geo/nearby';
import { trackEvent } from '@/lib/analytics/events';

type PreviewIntention = 'ALL' | 'EXCHANGE' | 'GIVE_AWAY';

export function HomepageNearbySection() {
  const { country, distanceUnit, setModalOpen } = useRegion();
  const [intention, setIntention] = useState<PreviewIntention>('ALL');
  const [items, setItems] = useState<PublicNearbyListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams({
      countryCode: country.code,
      lat: String(country.defaultCenter.lat),
      lng: String(country.defaultCenter.lng),
      radiusKm: '100',
      intention,
      unit: distanceUnit,
    });
    fetch(`/api/nearby?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data.items) ? data.items.slice(0, 4) : []);
      })
      .catch(() => {
        if (!active) return;
        setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [country.code, country.defaultCenter.lat, country.defaultCenter.lng, intention, distanceUnit]);

  return (
    <section className="mx-auto max-w-7xl px-4">
      <div className="overflow-hidden rounded-3xl border border-[#E5E2DC] bg-white shadow-sm">
        {/* Header Bar */}
        <div className="border-b border-[#E5E2DC] bg-[#0B1120] px-6 py-8 text-white sm:px-10">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#14B8A6]">
                  <Navigation className="h-3 w-3" /> NEARBY EXCHANGE DISCOVERY
                </span>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('region_selector_opened', { source: 'homepage_nearby' });
                    setModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/15"
                >
                  <span>{country.flag}</span>
                  <span>{country.name}</span>
                  <span className="text-slate-400">|</span>
                  <span className="text-[#FF5733]">Change Region</span>
                </button>
              </div>
              <h2 className="font-display mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Find What&apos;s Happening Around You.
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
                Explore real Exchange and Give Away listings near {country.cities[0]?.name || country.name}{' '}
                on our privacy-first interactive map. Exact addresses are never shared publicly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex rounded-xl bg-white/10 p-1">
                {(['ALL', 'EXCHANGE', 'GIVE_AWAY'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setIntention(tab)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider transition ${
                      intention === tab
                        ? tab === 'GIVE_AWAY'
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-[#FF5733] text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab === 'ALL' ? 'All' : tab === 'EXCHANGE' ? 'Exchange' : 'Give Away'}
                  </button>
                ))}
              </div>
              <Link
                href="/nearby"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#E64622]"
              >
                <MapPin className="h-4 w-4" />
                Explore Nearby Exchanges
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Body: Real Regional Listings OR Honest Empty State */}
        <div className="p-6 sm:p-8">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-56 animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-[#F8F7F4] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                <Globe className="h-6 w-6 text-[#0D9488]" />
              </div>
              <h3 className="font-display mt-4 text-lg font-extrabold text-[#0B1120]">
                {country.flag} {country.name} is just getting started
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-600">
                There are no active {intention === 'GIVE_AWAY' ? 'Give Away' : intention === 'EXCHANGE' ? 'Exchange' : ''}{' '}
                listings in {country.name} yet. Be among the first Founding Exchangers to start the
                local exchange movement—or explore nearby regions.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/list"
                  className="rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white hover:bg-[#E64622]"
                >
                  Post the First Listing in {country.name}
                </Link>
                <Link
                  href="/nearby"
                  className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Open Interactive Map
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((item) => {
                  const isGiveAway = item.listingIntention === 'GIVE_AWAY';
                  return (
                    <Link
                      key={item.id}
                      href={`/listings/${item.id}`}
                      className="group flex flex-col justify-between rounded-2xl border border-[#E5E2DC] bg-[#F8F7F4]/60 p-4 transition hover:-translate-y-0.5 hover:border-[#0B1120]/30 hover:bg-white hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white ${
                              isGiveAway ? 'bg-[#0D9488]' : 'bg-[#FF5733]'
                            }`}
                          >
                            {isGiveAway ? (
                              <>
                                <Gift className="h-3 w-3" /> Give Away
                              </>
                            ) : (
                              <>
                                <Repeat2 className="h-3 w-3" /> Exchange
                              </>
                            )}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-slate-500">
                            {item.distanceLabel}
                          </span>
                        </div>

                        <h3 className="mt-3 line-clamp-2 font-display text-sm font-extrabold text-[#0B1120] group-hover:text-[#FF5733]">
                          {item.title}
                        </h3>

                        <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0 text-[#0D9488]" />
                          <span className="truncate">
                            {item.locality ? `${item.locality}, ${item.city}` : item.city}
                          </span>
                        </p>

                        <p className="mt-2 line-clamp-2 text-xs text-slate-600">
                          {isGiveAway
                            ? 'Free — no exchange required'
                            : item.preferences.length > 0
                              ? `Looking for: ${item.preferences.join(', ')}`
                              : 'Open to meaningful exchange offers'}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-[11px] font-bold text-[#0B1120]">
                        <span>{item.ownerDisplayName}</span>
                        <span className="text-[#FF5733] group-hover:underline">View →</span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-[#0D9488]" />
                  Approximate neighborhood zones shown for safety.
                </span>
                <div className="flex flex-wrap items-center gap-4 font-bold">
                  <Link
                    href={`/${country.slug}/exchanges`}
                    className="text-[#FF5733] hover:underline"
                  >
                    {country.name} Exchanges →
                  </Link>
                  <Link
                    href={`/${country.slug}/give-away`}
                    className="text-[#0D9488] hover:underline"
                  >
                    {country.name} Give Aways →
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
