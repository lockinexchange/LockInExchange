import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { ListingCard } from '@/components/ListingCard';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const cat = INITIAL_CATEGORIES.find((c) => c.slug === category);
  if (!cat) return { title: 'Category Not Found', robots: { index: false } };

  return {
    title: `${cat.nameEn} Exchange — Barter & Swap Without Cash`,
    description: `Explore ${cat.nameEn.toLowerCase()} available for direct cashless exchange on ${BRAND.name}. Subcategories include ${cat.subcategories.join(', ')}.`,
    alternates: { canonical: `${BRAND.url}/explore/${cat.slug}` },
  };
}

export default async function CategoryLandingPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const cat = INITIAL_CATEGORIES.find((c) => c.slug === category);
  if (!cat) notFound();

  const dbListings = await listActiveDbListings({ category: cat.slug });
  const listings =
    dbListings ?? store.listings.filter((l) => l.status === 'active' && l.categorySlug === cat.slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-teal-700">Home</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link href="/explore" className="hover:text-teal-700">Explore</Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-semibold text-slate-900">{cat.nameEn}</span>
      </nav>

      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
          Category Exchange Directory · {cat.nameNe}
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl">
          {cat.nameEn} Exchange
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          Exchange {cat.subcategories.join(', ').toLowerCase()} directly with community members and
          businesses—no asking prices, no cash settlement.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {cat.subcategories.map((sub) => (
            <span
              key={sub}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-100"
            >
              {sub}
            </span>
          ))}
        </div>
      </div>

      {listings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
          <p className="text-base font-extrabold text-slate-900">
            Be the first to list in {cat.nameEn}
          </p>
          <p className="text-xs text-slate-600">
            Have something in {cat.nameEn.toLowerCase()}? Publish it in under 60 seconds and state up
            to 3 things you want in exchange.
          </p>
          <Link
            href="/list"
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            List What I Have <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}
    </div>
  );
}
