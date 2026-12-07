import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getCountryBySlug } from '@/lib/regions/config';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { ListingCard } from '@/components/ListingCard';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ country: string }>;
}): Promise<Metadata> {
  const { country } = await params;
  const cfg = getCountryBySlug(country);
  if (!cfg) return { title: 'Region Not Found', robots: { index: false } };

  return {
    title: `Exchanges in ${cfg.name} — Cashless Barter & Swaps`,
    description: `Discover products, skills, and services available for cashless exchange in ${cfg.name} on ${BRAND.name}.`,
    alternates: { canonical: `${BRAND.url}/${cfg.slug}/exchanges` },
  };
}

export default async function RegionalExchangesPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const cfg = getCountryBySlug(country);
  if (!cfg) notFound();

  const dbListings = await listActiveDbListings({ intention: 'EXCHANGE' });
  const pool = dbListings ?? store.listings;
  const listings = pool.filter(
    (l) =>
      l.status === 'active' &&
      l.countryCode.toUpperCase() === cfg.code &&
      (l.listingIntention || 'EXCHANGE') === 'EXCHANGE'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
      <div className="rounded-3xl bg-[#0B1120] p-8 text-white">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-[#14B8A6]">
          {cfg.flag} {cfg.regionGroup} · {cfg.adminHierarchyLabel}
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
          Exchanges in {cfg.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Browse cashless product, service, and skill exchanges across {cfg.cities.map((c) => c.name).join(', ')}.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/nearby"
            className="rounded-xl bg-[#FF5733] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white"
          >
            Open Nearby Map
          </Link>
          <Link
            href={`/${cfg.slug}/give-away`}
            className="rounded-xl bg-white/10 px-4 py-2.5 text-xs font-bold text-white ring-1 ring-white/20"
          >
            View Give Aways in {cfg.name}
          </Link>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="font-display text-lg font-extrabold text-[#0B1120]">
            {cfg.name} is just getting started.
          </p>
          <p className="text-xs text-slate-600">
            Be among the first exchangers in your community—publish a listing in under 60 seconds.
          </p>
          <Link
            href="/list"
            className="inline-flex rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            List What I Have
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
