import Link from 'next/link';
import {
  Archive,
  ArrowRight,
  Award,
  Building2,
  Calendar,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { store } from '@/lib/data/store';
import { ListingCard } from '@/components/ListingCard';
import { ExchangeInspirationWidget } from '@/components/ExchangeInspirationWidget';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

const UNUSED_EXAMPLES = [
  'Old electronics',
  'Furniture',
  'Sports equipment',
  'Books',
  'Musical instruments',
  'Clothing',
  'Skills & tutoring',
  'Professional services',
  'Business inventory',
  'Agricultural equipment',
];

const NEED_EXAMPLES = [
  { label: 'Products & Electronics', href: '/explore/electronics-technology' },
  { label: 'Services & Creative Skills', href: '/explore/creative-services' },
  { label: 'IT & Tech Services', href: '/explore/it-technology-services' },
  { label: 'Property & Land', href: '/explore/land-property' },
  { label: 'Construction & Equipment', href: '/explore/construction-equipment' },
  { label: 'Business Assets', href: '/business-exchange' },
];

export default function HomePage() {
  const activeListings = store.listings.filter((l) => l.status === 'active');
  const exchangeListings = activeListings
    .filter((l) => (l.listingIntention || 'EXCHANGE') === 'EXCHANGE')
    .slice(0, 6);
  const giveAwayListings = activeListings
    .filter((l) => l.listingIntention === 'GIVE_AWAY')
    .slice(0, 3);

  return (
    <div className="space-y-16 pb-16">
      {/* 5.1 HERO SECTION — Clean, inspiring, focused */}
      <section className="ex-gradient-hero text-white">
        <div className="mx-auto max-w-5xl px-4 py-16 text-center sm:py-24">
          <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Have Something. Need Something.{' '}
            <span className="text-amber-300">Exchange Something.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-lg">
            Find people who have what you need. Offer what you have. Or give something away to
            someone who can use it.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/list"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg transition hover:bg-amber-300"
            >
              Offer What I Have
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-6 py-3.5 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/20"
            >
              Find What I Need
            </Link>
          </div>
          <p className="mt-5 text-xs text-teal-100/90">
            No asking prices. No cash top-ups. Publish your first listing as a guest in under 60 seconds.
          </p>
        </div>
      </section>

      {/* 5.2 INTERACTIVE EXCHANGE INSPIRATION (I HAVE ↔ I NEED) */}
      <section className="mx-auto -mt-8 max-w-6xl px-4">
        <ExchangeInspirationWidget listings={activeListings} />
      </section>

      {/* 5.3 "WHAT DO YOU HAVE?" & 5.4 "WHAT DO YOU NEED?" CONVERSION SECTIONS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 lg:grid-cols-2">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
              What Do You Have?
            </span>
            <h2 className="font-display mt-2 text-2xl font-extrabold text-slate-900">
              That thing sitting unused in your home might be exactly what someone else needs.
            </h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {UNUSED_EXAMPLES.map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
          <div className="mt-7">
            <Link
              href="/list"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-xs font-extrabold text-white transition hover:bg-teal-700"
            >
              List What I Have <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-3xl bg-slate-900 p-7 text-white shadow-sm sm:p-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
              What Do You Need?
            </span>
            <h2 className="font-display mt-2 text-2xl font-extrabold">
              Stop limiting your options to buying. Discover what people are willing to exchange.
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {NEED_EXAMPLES.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  className="flex items-center justify-between rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-slate-100 transition hover:bg-white/15"
                >
                  <span className="truncate">{item.label}</span>
                  <Search className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                </Link>
              ))}
            </div>
          </div>
          <div className="mt-7">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-teal-500 px-5 py-3 text-xs font-extrabold text-slate-950 transition hover:bg-teal-400"
            >
              Explore Available Exchanges <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5.5 REAL EXCHANGE POSSIBILITIES */}
      <section className="mx-auto max-w-7xl px-4 space-y-12">
        <div>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-extrabold text-slate-900">
                Exchange Listings
              </h2>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Recently listed products, services, and assets—each showing preferred exchange options instead of prices.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/matches" className="text-xs font-extrabold text-amber-700 hover:underline">
                View Potential Matches →
              </Link>
              <Link href="/explore" className="text-xs font-bold text-teal-700 hover:underline">
                Explore all →
              </Link>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {exchangeListings.map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </div>

        {/* GIVE AWAY LISTINGS */}
        {giveAwayListings.length > 0 && (
          <div>
            <div className="mb-6 flex items-end justify-between">
              <div>
                <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-[11px] font-extrabold text-emerald-800">
                  FREE — NO EXCHANGE REQUIRED
                </span>
                <h2 className="font-display mt-2 text-2xl font-extrabold text-slate-900">
                  Give Away Listings
                </h2>
                <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                  Items people no longer need and are sharing freely with neighbours, students, and schools.
                </p>
              </div>
              <Link href="/explore" className="text-xs font-bold text-emerald-700 hover:underline">
                See all Give Aways →
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {giveAwayListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 5.7 FOUR-STEP HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-10">
          <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Simple 4-Step Process
              </span>
              <h2 className="font-display mt-1 text-2xl font-extrabold text-slate-900">
                How {BRAND.name} Works
              </h2>
            </div>
            <Link href="/how-it-works" className="text-xs font-bold text-teal-700 hover:underline">
              Read full guide & FAQs →
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: '01',
                title: 'List what you have',
                body: 'Add an item, service, skill, or asset you are willing to exchange—no account required to start.',
              },
              {
                step: '02',
                title: 'Tell us what you want',
                body: 'Select up to three preferred exchange options, or stay open to creative alternative offers.',
              },
              {
                step: '03',
                title: 'Connect and negotiate',
                body: 'Send an exchange proposal, counteroffer, and communicate privately with contact privacy by default.',
              },
              {
                step: '04',
                title: 'Complete the exchange',
                body: 'Agree on details, arrange the handoff, and independently confirm completion to earn ExP.',
              },
            ].map((s) => (
              <div key={s.step} className="rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200/70">
                <span className="font-display text-2xl font-black text-teal-600">{s.step}</span>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5.8 COMMUNITY & BUSINESS EXCHANGE */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
            <Users className="h-3.5 w-3.5" /> Community Exchange
          </span>
          <h3 className="font-display mt-3 text-xl font-extrabold text-slate-900">
            For Individuals, Families, Students & Professionals
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Give unused possessions a second life and turn personal skills into practical value
            within trusted local communities.
          </p>
          <Link
            href="/community-exchange"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:underline"
          >
            Enter Community Exchange <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
            <Building2 className="h-3.5 w-3.5" /> Business Exchange
          </span>
          <h3 className="font-display mt-3 text-xl font-extrabold text-slate-900">
            For Companies Exchanging Inventory, Equipment & Services
          </h3>
          <p className="mt-2 text-sm text-slate-600">
            Trade surplus equipment, venue access, creative production, or professional capabilities
            directly with verified business partners.
          </p>
          <Link
            href="/business-exchange"
            className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 hover:underline"
          >
            Enter Business Exchange <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* 5.6 ONLINE EXCHANGE VAULT */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-teal-200 bg-gradient-to-br from-slate-900 to-teal-950 p-7 text-white shadow-sm sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
              <Archive className="h-3.5 w-3.5" /> The Exchange Vault
            </span>
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              Not Finding the Right Exchange? Don&apos;t Give Up on What You Have.
            </h2>
            <p className="text-sm text-slate-200">
              Submit your item to the Exchange Vault. With your approval and successful physical
              intake, it can become available for discovery at future <strong>EX Changeable</strong>{' '}
              events.
            </p>
            <p className="text-[11px] text-teal-200/80">
              Online submission is a review request—not automatic acceptance or guaranteed physical storage.
            </p>
          </div>
          <Link
            href="/exchange-vault"
            className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300"
          >
            Submit to the Exchange Vault <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 5.7 EX CHANGEABLE (WITH NESTED SCHOOL) + 5.8 ExP + 5.9 FOUNDING EXCHANGERS */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 lg:grid-cols-3">
        <div className="rounded-3xl bg-teal-50 p-7 ring-1 ring-teal-200 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-800">
              <Calendar className="h-4 w-4" /> EX Changeable
            </span>
            <h3 className="font-display mt-2 text-xl font-extrabold text-slate-900">
              Physical Markets & School Programme
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              Meet neighbours at live EX Changeable markets or apply to become a recognised{' '}
              <strong>EX Changeable School</strong> for student book and gear swaps.
            </p>
          </div>
          <Link href="/ex-changeable" className="mt-5 inline-block text-xs font-bold text-teal-800 hover:underline">
            Explore Events & School Campaign →
          </Link>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-7 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
              <Award className="h-4 w-4" /> ExP — Exchange Points
            </span>
            <h3 className="font-display mt-2 text-xl font-extrabold text-slate-900">
              Every Genuine Exchange Counts.
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Non-monetary recognition points credited when both parties confirm a real exchange.
              Unlock ExP Achievements and track your auditable ExP History.
            </p>
          </div>
          <Link href="/exp" className="mt-5 inline-block text-xs font-bold text-teal-700 hover:underline">
            View ExP Balance & Achievements →
          </Link>
        </div>

        <div className="rounded-3xl bg-slate-900 p-7 text-white flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-4 w-4" /> Founding Community
            </span>
            <h3 className="font-display mt-2 text-xl font-extrabold">
              First 1,000 Founding Exchangers
            </h3>
            <p className="mt-2 text-xs text-slate-300">
              Earned through verified participation—never purchased.
            </p>
            <div className="mt-4 space-y-1.5">
              <div className="flex justify-between text-[11px] font-bold">
                <span>{store.foundingExchangersCount} Verified</span>
                <span>1,000 Goal</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${Math.min(100, (store.foundingExchangersCount / 1000) * 100)}%` }}
                />
              </div>
            </div>
          </div>
          <Link href="/founding-exchangers" className="mt-5 inline-block text-xs font-bold text-amber-300 hover:underline">
            View Eligibility & Benefits →
          </Link>
        </div>
      </section>

      {/* 5.12 FINAL CONVERSION SECTION */}
      <section className="mx-auto max-w-5xl px-4">
        <div className="rounded-3xl bg-teal-700 px-6 py-12 text-center text-white shadow-lg sm:px-12">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
            You already have something someone needs. What are you waiting for?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-teal-100">
            Start with one item, one skill, or one service. Your next opportunity might already be
            waiting on LOCK IN EXCHANGE.
          </p>
          <div className="mt-6">
            <Link
              href="/list"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-amber-300"
            >
              Start Your First Exchange <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
