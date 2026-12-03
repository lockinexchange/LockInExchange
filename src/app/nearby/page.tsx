'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowLeftRight,
  Crosshair,
  Gift,
  List as ListIcon,
  Map as MapIcon,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useRegion } from '@/components/RegionContext';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { PublicNearbyListing } from '@/lib/geo/nearby';
import { trackEvent } from '@/lib/analytics/events';

const LeafletMapCanvas = dynamic(
  () => import('@/components/LeafletMapCanvas').then((m) => m.LeafletMapCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-slate-100 text-xs font-semibold text-slate-500">
        Loading interactive map...
      </div>
    ),
  }
);

const RADIUS_OPTIONS = [
  { value: 1, label: '1 km' },
  { value: 3, label: '3 km' },
  { value: 5, label: '5 km' },
  { value: 10, label: '10 km' },
  { value: 25, label: '25 km' },
  { value: 50, label: '50 km' },
  { value: 100, label: '100 km' },
  { value: 0, label: 'Entire region' },
];

export default function NearbyExchangesPage() {
  const { country, distanceUnit, setModalOpen } = useRegion();

  const [center, setCenter] = useState(country.defaultCenter);
  const [locationLabel, setLocationLabel] = useState(country.cities[0]?.name || country.name);
  const [radiusKm, setRadiusKm] = useState<number>(25);
  const [intention, setIntention] = useState<'ALL' | 'EXCHANGE' | 'GIVE_AWAY'>('ALL');
  const [category, setCategory] = useState('');
  const [items, setItems] = useState<PublicNearbyListing[]>([]);
  const [selectedItem, setSelectedItem] = useState<PublicNearbyListing | null>(null);
  const [mobileView, setMobileView] = useState<'map' | 'list'>('map');
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCenter(country.defaultCenter);
    setLocationLabel(country.cities[0]?.name || country.name);
    trackEvent('nearby_viewed', { countryCode: country.code });
  }, [country]);

  const fetchNearby = useCallback(
    async (bounds?: { north: number; south: number; east: number; west: number }) => {
      setLoading(true);
      const sp = new URLSearchParams({
        lat: String(center.lat),
        lng: String(center.lng),
        radiusKm: String(bounds ? 0 : radiusKm),
        countryCode: country.code,
        intention,
        unit: distanceUnit,
      });
      if (category) sp.set('category', category);
      if (bounds) {
        sp.set('north', String(bounds.north));
        sp.set('south', String(bounds.south));
        sp.set('east', String(bounds.east));
        sp.set('west', String(bounds.west));
      }
      try {
        const res = await fetch(`/api/nearby?${sp.toString()}`);
        const data = await res.json();
        setItems(data.items || []);
      } finally {
        setLoading(false);
      }
    },
    [center.lat, center.lng, radiusKm, country.code, intention, distanceUnit, category]
  );

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  function handleUseMyLocation() {
    if (!navigator.geolocation) {
      setPermissionNotice('Geolocation is not supported in this browser. Choose a city manually.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationLabel('Your Current Area');
        setPermissionNotice(null);
        trackEvent('location_permission_granted', { countryCode: country.code });
      },
      () => {
        setPermissionNotice(
          'Location access was declined. You can freely explore by selecting any city or moving the map.'
        );
        trackEvent('location_permission_denied', { countryCode: country.code });
      },
      { timeout: 8000 }
    );
  }

  function handleCitySelect(cityName: string) {
    const found = country.cities.find((c) => c.name === cityName);
    if (found) {
      setCenter({ lat: found.lat, lng: found.lng });
      setLocationLabel(found.name);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-5">
      {/* Header & Location Prompt */}
      <div className="flex flex-col gap-4 rounded-3xl bg-[#0B1120] p-6 text-white lg:flex-row lg:items-center lg:justify-between">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#14B8A6]">
            {country.flag} {country.name} · INTERACTIVE MAP DISCOVERY
          </span>
          <h1 className="font-display mt-1 text-2xl font-extrabold sm:text-3xl">
            Find Nearby Exchanges
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            {radiusKm === 0
              ? `Showing exchanges across ${country.name}.`
              : `Showing exchanges within ${radiusKm} ${distanceUnit} of ${locationLabel}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={handleUseMyLocation}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF5733] px-4 py-2.5 font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E64622]"
          >
            <Crosshair className="h-3.5 w-3.5" /> Use My Location
          </button>

          <select
            value={locationLabel}
            onChange={(e) => handleCitySelect(e.target.value)}
            aria-label="Choose city manually"
            className="rounded-xl bg-white/10 px-3 py-2.5 font-bold text-white ring-1 ring-white/20 focus:outline-none"
          >
            {country.cities.map((c) => (
              <option key={c.name} value={c.name} className="text-slate-900">
                {c.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="rounded-xl bg-white/10 px-3.5 py-2.5 font-bold text-slate-200 ring-1 ring-white/20 hover:bg-white/20"
          >
            Change Region
          </button>
        </div>
      </div>

      {permissionNotice && (
        <div className="rounded-2xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900 ring-1 ring-amber-200">
          {permissionNotice}
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm text-xs">
        <div className="inline-flex rounded-xl bg-slate-100 p-1 font-extrabold">
          {(['ALL', 'EXCHANGE', 'GIVE_AWAY'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setIntention(tab)}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                intention === tab ? 'bg-[#0B1120] text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab === 'EXCHANGE' ? 'Exchange' : 'Give Away (Free)'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={radiusKm}
            onChange={(e) => {
              const r = Number(e.target.value);
              setRadiusKm(r);
              trackEvent('radius_changed', { radiusKm: r });
            }}
            aria-label="Search radius"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700"
          >
            {RADIUS_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                Radius: {r.label}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Category filter"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-700"
          >
            <option value="">All Categories</option>
            {INITIAL_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.nameEn}
              </option>
            ))}
          </select>

          {/* Mobile Map/List Toggle */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                mobileView === 'map' ? 'bg-[#0B1120] text-white' : 'text-slate-600'
              }`}
            >
              <MapIcon className="h-3.5 w-3.5" /> Map
            </button>
            <button
              type="button"
              onClick={() => setMobileView('list')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-bold ${
                mobileView === 'list' ? 'bg-[#0B1120] text-white' : 'text-slate-600'
              }`}
            >
              <ListIcon className="h-3.5 w-3.5" /> List
            </button>
          </div>
        </div>
      </div>

      {/* Main Split View: Left Synchronized Panel + Right Interactive Map */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Panel */}
        <div
          className={`space-y-3 lg:col-span-5 lg:max-h-[600px] lg:overflow-y-auto lg:pr-1 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-3">
              <p className="font-display text-base font-extrabold text-[#0B1120]">
                {country.name} is just getting started.
              </p>
              <p className="text-xs text-slate-600">
                No active listings found in this radius yet. Be among the first exchangers in your
                community or widen the search radius.
              </p>
              <Link
                href="/list"
                className="inline-flex rounded-xl bg-[#FF5733] px-4 py-2 text-xs font-extrabold text-white"
              >
                List What I Have
              </Link>
            </div>
          ) : (
            items.map((item) => {
              const isSelected = selectedItem?.id === item.id;
              const isGiveAway = item.listingIntention === 'GIVE_AWAY';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedItem(item);
                    trackEvent('map_marker_selected', {
                      listingId: item.id,
                      intention: item.listingIntention,
                    });
                  }}
                  className={`flex w-full gap-3.5 rounded-2xl border p-3.5 text-left transition ${
                    isSelected
                      ? 'border-[#0B1120] bg-white ring-2 ring-[#0B1120]/15 shadow-md'
                      : 'border-[#E5E2DC] bg-white hover:border-slate-400'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.mediaUrl}
                    alt={item.title}
                    className="h-20 w-24 shrink-0 rounded-xl object-cover bg-slate-100"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase text-white ${
                          isGiveAway ? 'bg-[#0D9488]' : 'bg-[#FF5733]'
                        }`}
                      >
                        {isGiveAway ? <Gift className="h-2.5 w-2.5" /> : <ArrowLeftRight className="h-2.5 w-2.5" />}
                        {isGiveAway ? 'GIVE AWAY' : 'EXCHANGE'}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        {item.distanceLabel}
                      </span>
                    </div>
                    <h3 className="truncate text-sm font-extrabold text-[#0B1120]">{item.title}</h3>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3 w-3 text-[#0D9488]" />
                      {item.locality ? `${item.locality}, ` : ''}
                      {item.city}
                    </p>
                    <p className="truncate text-[11px] text-slate-600">
                      {isGiveAway
                        ? 'FREE — No exchange required'
                        : `Looking for: ${item.preferences.slice(0, 2).join(', ') || 'Open to offers'}`}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right Interactive Map + Floating Product Preview Card */}
        <div
          className={`relative h-[540px] overflow-hidden rounded-3xl border border-[#E5E2DC] bg-slate-100 shadow-sm lg:col-span-7 lg:h-[600px] ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          <LeafletMapCanvas
            center={center}
            items={items}
            selectedId={selectedItem?.id || null}
            onSelect={(it) => {
              setSelectedItem(it);
              trackEvent('map_marker_selected', { listingId: it.id, intention: it.listingIntention });
            }}
            onSearchBounds={(b) => {
              trackEvent('search_this_area', { countryCode: country.code });
              fetchNearby(b);
            }}
          />

          {/* Floating Listing Preview Card Directly on Map */}
          {selectedItem && (
            <div className="absolute bottom-4 left-4 right-4 z-[450] mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close preview"
                className="absolute right-3 top-3 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-4 w-4" />
              </button>
              <div className="flex gap-3.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedItem.mediaUrl}
                  alt={selectedItem.title}
                  className="h-24 w-24 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1 space-y-1 pr-5">
                  <span
                    className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold uppercase text-white ${
                      selectedItem.listingIntention === 'GIVE_AWAY' ? 'bg-[#0D9488]' : 'bg-[#FF5733]'
                    }`}
                  >
                    {selectedItem.listingIntention === 'GIVE_AWAY' ? 'GIVE AWAY · FREE' : 'EXCHANGE'}
                  </span>
                  <h3 className="truncate font-display text-sm font-extrabold text-[#0B1120]">
                    {selectedItem.title}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-500">
                    {selectedItem.categoryName} · {selectedItem.distanceLabel}
                  </p>
                  <p className="line-clamp-1 text-xs text-slate-600">
                    {selectedItem.listingIntention === 'GIVE_AWAY'
                      ? 'Available for someone who needs it.'
                      : `Looking for: ${selectedItem.preferences.slice(0, 2).join(', ') || 'Open to offers'}`}
                  </p>
                  <div className="pt-1.5">
                    <Link
                      href={`/listings/${selectedItem.id}`}
                      className="inline-flex rounded-lg bg-[#0B1120] px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-white hover:bg-[#FF5733]"
                    >
                      View Listing →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Location Privacy Notice */}
      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-slate-500">
        <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
        Location Privacy: Map markers show approximate neighborhood areas only. Exact handover
        addresses are never published publicly.
      </p>
    </div>
  );
}
