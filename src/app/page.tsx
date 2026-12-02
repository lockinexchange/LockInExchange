import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Building2,
  Calendar,
  GraduationCap,
  Repeat,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { store } from '@/lib/data/store';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { ListingCard } from '@/components/ListingCard';

export const dynamic = 'force-dynamic';

export default function HomePage() {
  const recentListings = store.listings.filter((l) => l.status === 'active').slice(0, 6);
  const popularCategories = INITIAL_CATEGORIES.slice(0, 8);
  const wishlistItems = recentListings.flatMap((l) =>
    l.preferences.map((p) => ({ targetTitle: p.targetTitle, offeredTitle: l.title, city: l.city, id: l.id }))
  ).slice(0, 6);

  return (
    <div className="space-y-16 pb-16">
      {/* 1. HERO SECTION + 2. LIST SOMETHING TO EXCHANGE */}
      <section className="ex-gradient-hero text-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-amber-300 ring-1 ring-white/20">
                <Sparkles className="h-3.5 w-3.5" />
                Exchange Value, Not Money — 100% Cashless Ecosystem
              </div>
              <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
                Have Something. Need Something.{' '}
                <span className="text-amber-300">Lock In an Exchange.</span>
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                Your unused things have a new opportunity. Your skills are worth exchanging. Swap
                products, services, equipment, and property directly with people and businesses—no
                asking prices, no cash top-ups, no payment gateways.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/list"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300"
                >
                  List Something to Exchange
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20"
                >
                  Explore Exchanges
                </Link>
              </div>
              <p className="text-xs text-teal-100">
                Guest-friendly: Publish your first exchange listing in under 60 seconds without creating an account.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white/10 p-6 backdrop-blur ring-1 ring-white/20 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Founding Community Campaign
                  </span>
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
                    Verified Counter
                  </span>
                </div>
                <p className="text-lg font-bold">
                  Become One of the First 1,000 Founding Exchangers
                </p>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{store.foundingExchangersCount} Verified Founding Exchangers</span>
                    <span>1,000 Goal</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/50">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${Math.min(100, (store.foundingExchangersCount / 1000) * 100)}%` }}
                    />
                  </div>
                </div>
                <Link
                  href="/founding-exchangers"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:underline"
                >
                  Claim Your Founding Exchanger Eligibility <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 & 4. POPULAR CATEGORIES */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Popular Categories</h2>
            <p className="text-xs text-slate-600 sm:text-sm">20+ categories across products, skills, services, and property.</p>
          </div>
          <Link href="/explore" className="text-xs font-bold text-teal-700 hover:underline">
            View all 20 categories →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {popularCategories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/explore?category=${cat.slug}`}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-500 hover:shadow"
            >
              <span className="block text-sm font-bold text-slate-900">{cat.nameEn}</span>
              <span className="mt-1 block text-[11px] text-slate-500">
                {cat.subcategories.slice(0, 2).join(' · ')}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. RECENTLY LISTED */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">Recently Listed EXs</h2>
            <p className="text-xs text-slate-600 sm:text-sm">Every listing shows up to 3 preferred exchange options—never a price.</p>
          </div>
          <Link href="/explore" className="text-xs font-bold text-teal-700 hover:underline">
            Explore all →
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recentListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      </section>

      {/* 6. WHAT PEOPLE ARE LOOKING FOR */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="rounded-3xl bg-slate-900 p-6 text-white sm:p-8">
          <h2 className="text-xl font-extrabold sm:text-2xl">What People Are Looking For</h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            Live exchange wishlists from active listings. Have one of these? Make an EX proposal.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistItems.map((w, idx) => (
              <Link
                key={`${w.id}-${idx}`}
                href={`/exchange?target=${w.id}`}
                className="rounded-xl bg-white/10 p-3.5 transition hover:bg-white/15"
              >
                <span className="block text-xs font-bold text-amber-300">Wanted: {w.targetTitle}</span>
                <span className="mt-1 block truncate text-xs text-slate-200">
                  Offering: {w.offeredTitle}
                </span>
                <span className="mt-1 block text-[10px] text-slate-400">{w.city}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 7 & 8. COMMUNITY EXCHANGE & BUSINESS EXCHANGE */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
            <Users className="h-3.5 w-3.5" /> Community Exchange
          </span>
          <h3 className="mt-3 text-xl font-extrabold text-slate-900">
            For Individuals, Families, Students & Freelancers
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Swap household possessions, electronics, books, and personal skills locally. Build trust
            and earn individual EXs.
          </p>
          <Link
            href="/community-exchange"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-teal-700 hover:underline"
          >
            Enter Community Exchange <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <Building2 className="h-3.5 w-3.5" /> Business Exchange
          </span>
          <h3 className="mt-3 text-xl font-extrabold text-slate-900">
            For Companies, Agencies, Retailers & Hospitality
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Exchange marketing for photography, venue access for event management, or surplus
            inventory for equipment—completely cashless.
          </p>
          <Link
            href="/business-exchange"
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 hover:underline"
          >
            Enter Business Exchange <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 9 & 10. EX CHANGEABLE EVENTS & EX CHANGEABLE SCHOOL */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-2">
        <div className="rounded-3xl bg-teal-50 p-7 ring-1 ring-teal-200">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
            <Calendar className="h-4 w-4" /> EX Changeable
          </span>
          <h3 className="mt-2 text-xl font-extrabold text-slate-900">
            Where the Digital Exchange Comes to Life
          </h3>
          <p className="mt-2 text-sm text-slate-700">
            Join physical community exchange markets or apply to organise an approved EX Changeable
            edition in your city.
          </p>
          <Link href="/ex-changeable" className="mt-4 inline-block text-sm font-bold text-teal-800 hover:underline">
            Discover Upcoming Markets →
          </Link>
        </div>

        <div className="rounded-3xl bg-amber-50 p-7 ring-1 ring-amber-200">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
            <GraduationCap className="h-4 w-4" /> EX Changeable School
          </span>
          <h3 className="mt-2 text-xl font-extrabold text-slate-900">
            Exchange. Reuse. Learn. Repeat.
          </h3>
          <p className="mt-2 text-sm text-slate-700">
            Safe, coordinator-supervised student clubs for exchanging textbooks, stationery, and
            sports gear with strict child safeguarding.
          </p>
          <Link href="/school" className="mt-4 inline-block text-sm font-bold text-amber-800 hover:underline">
            Explore School Programme →
          </Link>
        </div>
      </section>

      {/* 11 & 12. HOW IT WORKS & EXs REWARDS */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-2">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 sm:text-2xl">How LOCK IN EXCHANGE Works</h2>
              <ol className="mt-4 space-y-3 text-sm text-slate-700">
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">1</span>
                  <span><strong>List in Seconds:</strong> Post a product, service, skill, or property with up to 3 preferred exchange options.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">2</span>
                  <span><strong>Propose & Counteroffer:</strong> Send an EX proposal and negotiate in private in-app chat.</span>
                </li>
                <li className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">3</span>
                  <span><strong>Lock In & Earn EXs:</strong> Both parties independently confirm completion and earn non-monetary EXs recognition points.</span>
                </li>
              </ol>
            </div>

            <div className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-200">
              <div className="flex items-center gap-2 text-amber-600">
                <Award className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">EXs Rewards Economy</span>
              </div>
              <h3 className="mt-2 text-lg font-extrabold text-slate-900">
                &ldquo;How many EXs do you have?&rdquo;
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                EXs are permanent, auditable recognition points earned by completing real exchanges,
                attending EX Changeable markets, and contributing to your community. Never money,
                never sold.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['First EX', 'EX Explorer', 'EX Champion', 'EX Legend'].map((b) => (
                  <span key={b} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                    {b}
                  </span>
                ))}
              </div>
              <Link href="/exs" className="mt-4 inline-block text-xs font-bold text-teal-700 hover:underline">
                View EXs Ledger & Achievements →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 14 & 15. EXCHANGE STORIES & TRUST */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Repeat className="h-5 w-5 text-teal-600" />
            <h4 className="mt-2 text-sm font-bold">Zero-Cash Commitment</h4>
            <p className="mt-1 text-xs text-slate-600">
              No asking prices, no cash differences, and no monetary valuation fields anywhere in our database.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <ShieldCheck className="h-5 w-5 text-teal-600" />
            <h4 className="mt-2 text-sm font-bold">Privacy by Default</h4>
            <p className="mt-1 text-xs text-slate-600">
              Contact details stay hidden until you explicitly press &ldquo;SHARE MY INFO&rdquo; inside chat.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <Sparkles className="h-5 w-5 text-amber-500" />
            <h4 className="mt-2 text-sm font-bold">Global & Multilingual</h4>
            <p className="mt-1 text-xs text-slate-600">
              Built for Nepal and the world with English & नेपाली support and country-aware rules.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
