import Link from 'next/link';
import { Building2, CheckCircle2 } from 'lucide-react';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { sbRest } from '@/lib/supabase/server-rest';
import { ListingCard } from '@/components/ListingCard';

export const dynamic = 'force-dynamic';

export default async function BusinessExchangePage() {
  const [dbListings, bizRes] = await Promise.all([
    listActiveDbListings({ division: 'business' }),
    sbRest('business_profiles?select=id&verification_status=eq.verified'),
  ]);
  const listings =
    dbListings ?? store.listings.filter((l) => l.division === 'business' && l.status === 'active');
  const verifiedBusinessCount =
    bizRes && bizRes.ok ? ((await bizRes.json()) as Array<{ id: string }>).length : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Building2 className="h-4 w-4" /> Business Exchange
        </span>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
          Cashless B2B Resource, Service & Inventory Exchange
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Exchange marketing for photography, venue access for event management, or surplus
          equipment for technical services. Verified business profiles and team accounts.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/list"
            className="rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950"
          >
            Post Business EX Listing
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Verified Businesses</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{verifiedBusinessCount}</p>
          <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" /> KYB Verification Workflow Active
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Active B2B Listings</p>
          <p className="mt-1 text-2xl font-extrabold text-slate-900">{listings.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Cash Settlement</p>
          <p className="mt-1 text-2xl font-extrabold text-teal-700">0% (Strictly Barter)</p>
        </div>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">Business Exchange Opportunities</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      </section>
    </div>
  );
}
