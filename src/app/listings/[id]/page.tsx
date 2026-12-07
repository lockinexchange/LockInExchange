import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeftRight,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { store } from '@/lib/data/store';
import { getDbListingById, listActiveDbListings } from '@/lib/data/db-listings';
import { ListingCard } from '@/components/ListingCard';
import { ListingDetailActions } from '@/components/ListingDetailActions';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const listing =
    (await getDbListingById(id)) ?? store.listings.find((l) => l.id === id && l.status === 'active');
  if (!listing) return { title: 'Listing Not Found', robots: { index: false } };

  const wants = listing.preferences.map((p) => p.targetTitle).join(', ');
  return {
    title: `${listing.title} — Exchange in ${listing.city}`,
    description: `${listing.description.slice(0, 140)} Looking to exchange for: ${wants || 'open offers'}.`,
    alternates: { canonical: `${BRAND.url}/listings/${listing.id}` },
    openGraph: {
      title: `${listing.title} | ${BRAND.name}`,
      description: `Available for cashless exchange in ${listing.city}.`,
      images: listing.mediaUrls[0] ? [{ url: listing.mediaUrls[0] }] : undefined,
    },
  };
}

export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [dbListing, dbAll] = await Promise.all([getDbListingById(id), listActiveDbListings()]);
  const listing =
    dbListing ?? store.listings.find((l) => l.id === id && l.status === 'active');
  if (!listing) notFound();

  const pool = dbAll ?? store.listings;
  const related = pool
    .filter((l) => l.id !== listing.id && l.status === 'active')
    .slice(0, 3);

  const isProperty = ['land', 'house', 'commercial_property', 'agricultural_asset'].includes(
    listing.listingType
  );

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: BRAND.url },
      { '@type': 'ListItem', position: 2, name: 'Explore', item: `${BRAND.url}/explore` },
      {
        '@type': 'ListItem',
        position: 3,
        name: listing.categoryName,
        item: `${BRAND.url}/explore/${listing.categorySlug}`,
      },
      {
        '@type': 'ListItem',
        position: 4,
        name: listing.title,
        item: `${BRAND.url}/listings/${listing.id}`,
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-teal-700">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/explore" className="hover:text-teal-700">Explore</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href={`/explore/${listing.categorySlug}`} className="hover:text-teal-700">
          {listing.categoryName}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-semibold text-slate-900">{listing.title}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Image & Description */}
        <div className="space-y-6 lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={
                listing.mediaUrls[0] ||
                'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=80'
              }
              alt={`${listing.title} for exchange in ${listing.city}`}
              className="aspect-[16/10] w-full object-cover"
            />
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-extrabold text-slate-900">About This Exchange Listing</h2>
            <p className="text-sm leading-relaxed text-slate-700">{listing.description}</p>

            {Object.keys(listing.specifications).length > 0 && (
              <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-3">
                {Object.entries(listing.specifications).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-slate-50 p-3">
                    <span className="block text-[11px] font-semibold text-slate-500">{k}</span>
                    <span className="block text-xs font-bold text-slate-900">{v}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {isProperty && (
            <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-5 text-xs text-amber-950 ring-1 ring-amber-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div className="space-y-1">
                <p className="font-extrabold">Property Exchange Due-Diligence Notice</p>
                <p>
                  {BRAND.name} does not verify legal title or execute property transfers. Both
                  parties must conduct independent land-registry verification and engage qualified
                  legal professionals.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Exchange Preferences & CTA Sidebar */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="rounded-full bg-teal-50 px-2.5 py-1 font-bold text-teal-800">
                {listing.division === 'business' ? 'Business Exchange' : 'Community Exchange'}
              </span>
              <span className="inline-flex items-center gap-1 font-medium">
                <MapPin className="h-3.5 w-3.5 text-teal-600" />
                {listing.locality ? `${listing.locality}, ` : ''}
                {listing.city}, {listing.countryCode}
              </span>
            </div>

            <h1 className="font-display text-2xl font-extrabold text-slate-900">{listing.title}</h1>

            <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700">
                  <ArrowLeftRight className="h-4 w-4" /> Preferred Exchange Options
                </span>
                {listing.openToOtherOffers && (
                  <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                    Open to Other Offers
                  </span>
                )}
              </div>
              <ul className="space-y-2 text-sm text-slate-800">
                {listing.preferences.map((pref) => (
                  <li key={pref.slotNumber} className="flex items-center gap-2">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-600 text-[11px] font-bold text-white">
                      {pref.slotNumber}
                    </span>
                    <span className="font-semibold">{pref.targetTitle}</span>
                  </li>
                ))}
              </ul>
              <p className="text-[11px] text-slate-500">
                Preferences are suggestions only; all exchanges are mutually negotiated without cash.
              </p>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-slate-100 p-3.5 text-xs">
              <div className="flex items-center gap-2">
                <UserCheck className="h-4 w-4 text-teal-600" />
                <div>
                  <p className="font-bold text-slate-900">{listing.ownerDisplayName}</p>
                  <p className="text-[11px] text-slate-500">Contact private until explicitly shared</p>
                </div>
              </div>
              {listing.ownerBadge && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-800">
                  <Sparkles className="h-3 w-3" /> {listing.ownerBadge}
                </span>
              )}
            </div>

            <ListingDetailActions
              listingId={listing.id}
              intention={listing.listingIntention || 'EXCHANGE'}
            />

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
              Meet safely, inspect items in person, and both confirm completion to earn ExP.
            </p>
          </div>
        </div>
      </div>

      {/* Related Listings */}
      {related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            More Exchange Opportunities
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((l) => (
              <ListingCard key={l.id} listing={l} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
