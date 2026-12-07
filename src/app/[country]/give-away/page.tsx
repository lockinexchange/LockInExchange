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
    title: `Free Give Away Items in ${cfg.name} — No Exchange Required`,
    description: `Discover free Give Away items shared by neighbours, families, and schools in ${cfg.name} on ${BRAND.name}.`,
    alternates: { canonical: `${BRAND.url}/${cfg.slug}/give-away` },
  };
}

export default async function RegionalGiveAwayPage({
  params,
}: {
  params: Promise<{ country: string }>;
}) {
  const { country } = await params;
  const cfg = getCountryBySlug(country);
  if (!cfg) notFound();

  const dbListings = await listActiveDbListings({ intention: 'GIVE_AWAY' });
  const pool = dbListings ?? store.listings;
  const listings = pool.filter(
    (l) =>
      l.status === 'active' &&
      l.countryCode.toUpperCase() === cfg.code &&
      l.listingIntention === 'GIVE_AWAY'
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 space-y-8">
      <div className="rounded-3xl bg-[#0D9488] p-8 text-white">
        <span className="font-mono text-xs font-bold uppercase tracking-widest text-white/80">
          {cfg.flag} FREE — NO EXCHANGE REQUIRED
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold sm:text-4xl">
          Give Away Items in {cfg.name}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-teal-50">
          Good things are happening around you. Discover items shared freely by people in {cfg.name}.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/nearby"
            className="rounded-xl bg-[#0B1120] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white"
          >
            Explore Nearby Map
          </Link>
          <Link
            href={`/${cfg.slug}/exchanges`}
            className="rounded-xl bg-white/15 px-4 py-2.5 text-xs font-bold text-white"
          >
            View Exchanges in {cfg.name}
          </Link>
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="font-display text-lg font-extrabold text-[#0B1120]">
            No Give Away items in {cfg.name} yet.
          </p>
          <p className="text-xs text-slate-600">
            Have something useful sitting at home? Give it another life in your community.
          </p>
          <Link
            href="/list"
            className="inline-flex rounded-xl bg-[#0D9488] px-5 py-2.5 text-xs font-extrabold text-white"
          >
            Give Something Away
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
