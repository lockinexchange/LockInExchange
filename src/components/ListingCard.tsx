import Link from 'next/link';
import { ArrowLeftRight, Building2, Gift, MapPin, Sparkles, UserCheck } from 'lucide-react';
import { Listing } from '@/lib/types';

const LISTING_TYPE_LABELS: Record<string, string> = {
  physical_product: 'Product',
  household_possession: 'Household',
  professional_service: 'Pro Service',
  personal_skill: 'Skill',
  business_service: 'B2B Service',
  equipment: 'Equipment',
  land: 'Land',
  house: 'House',
  commercial_property: 'Commercial',
  agricultural_asset: 'Agricultural',
  other_asset: 'Asset',
};

export function ListingCard({ listing }: { listing: Listing }) {
  const isGiveAway = listing.listingIntention === 'GIVE_AWAY';
  const image =
    listing.mediaUrls[0] ||
    'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#0B1120]/25 hover:shadow-lg">
      <Link href={`/listings/${listing.id}`} className="relative block aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt={`${listing.title} available for ${isGiveAway ? 'free give away' : 'exchange'} in ${listing.city}`}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {isGiveAway ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0D9488] px-3 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white shadow">
              <Gift className="h-3 w-3" />
              FREE · GIVE AWAY
            </span>
          ) : (
            <span className="rounded-full bg-[#0B1120]/85 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur">
              {LISTING_TYPE_LABELS[listing.listingType] || 'Exchange'}
            </span>
          )}
          {listing.division === 'business' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF5733] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
              <Building2 className="h-3 w-3" />
              Business EX
            </span>
          )}
        </div>
        {listing.isGuestListing && (
          <span className="absolute right-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold text-slate-700">
            Guest EX
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
          <Link href={`/explore/${listing.categorySlug}`} className="font-medium text-teal-700 hover:underline">
            {listing.categoryName}
          </Link>
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" />
            {listing.city}, {listing.countryCode}
          </span>
        </div>

        <Link href={`/listings/${listing.id}`}>
          <h3 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-teal-700">
            {listing.title}
          </h3>
        </Link>
        <p className="mt-1 line-clamp-2 text-xs text-slate-600">{listing.description}</p>

        {/* Preferred Exchange Options OR Give Away Free Notice */}
        {isGiveAway ? (
          <div className="mt-3 rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200/80">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
              FREE — NO EXCHANGE REQUIRED
            </p>
            <p className="mt-1 text-xs text-emerald-900">
              {listing.collectionInstructions || 'Direct collection arranged with the giver.'}
            </p>
          </div>
        ) : (
          <div className="mt-3 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-100">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <span className="inline-flex items-center gap-1 text-teal-700">
                <ArrowLeftRight className="h-3 w-3" />
                Wants in Exchange
              </span>
              {listing.openToOtherOffers && (
                <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                  Open to Offers
                </span>
              )}
            </div>
            <ul className="space-y-1 text-xs text-slate-700">
              {listing.preferences.slice(0, 3).map((pref) => (
                <li key={pref.slotNumber} className="flex items-center gap-1.5 truncate">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[10px] font-bold text-teal-800">
                    {pref.slotNumber}
                  </span>
                  <span className="truncate font-medium">{pref.targetTitle}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <UserCheck className="h-3.5 w-3.5 text-teal-600" />
            <span className="font-medium">{listing.ownerDisplayName}</span>
            {listing.ownerBadge && (
              <span className="inline-flex items-center gap-0.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                <Sparkles className="h-2.5 w-2.5" />
                {listing.ownerBadge}
              </span>
            )}
          </div>
          <Link
            href={isGiveAway ? `/listings/${listing.id}` : `/exchange?target=${listing.id}`}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-white transition ${
              isGiveAway
                ? 'bg-[#0D9488] hover:bg-teal-700'
                : 'bg-[#0B1120] hover:bg-[#FF5733]'
            }`}
          >
            {isGiveAway ? 'Request Item' : 'Make Offer'}
          </Link>
        </div>
      </div>
    </article>
  );
}
