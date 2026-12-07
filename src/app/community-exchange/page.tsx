import Link from 'next/link';
import { Users } from 'lucide-react';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { ListingCard } from '@/components/ListingCard';

export const dynamic = 'force-dynamic';

export default async function CommunityExchangePage() {
  const dbListings = await listActiveDbListings({ division: 'community' });
  const listings =
    dbListings ?? store.listings.filter((l) => l.division === 'community' && l.status === 'active');
  const communities = store.communities.filter((c) => c.division === 'community');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      <div className="rounded-3xl bg-teal-700 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
          <Users className="h-4 w-4" /> Community Exchange
        </span>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          Swap Possessions, Skills & Services Locally
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-teal-100">
          Built for individuals, families, students, and freelancers. Join interest-based EX
          communities and earn ExP for every completed exchange.
        </p>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">Official EX Communities</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {communities.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">{c.name}</h3>
                <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-bold text-teal-700">
                  {c.memberCount} members
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600">{c.description}</p>
              <Link
                href={`/explore?category=${c.categorySlug}`}
                className="mt-4 inline-block text-xs font-bold text-teal-700 hover:underline"
              >
                Browse {c.activeListingsCount} listings →
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">Community Exchange Listings</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      </section>
    </div>
  );
}
