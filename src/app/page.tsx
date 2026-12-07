import Link from 'next/link';
import {
  Archive,
  ArrowRight,
  Award,
  Calendar,
  Gift,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { getPublicCmsState } from '@/lib/cms/store';
import { ListingCard } from '@/components/ListingCard';
import { ExchangeInspirationWidget } from '@/components/ExchangeInspirationWidget';
import { HeroSearchBar } from '@/components/HeroSearchBar';
import { SignatureExchangeMotion } from '@/components/SignatureExchangeMotion';
import { HomepageNearbySection } from '@/components/HomepageNearbySection';
import { CmsBannerList } from '@/components/CmsBannerStrip';
import { BRAND } from '@/lib/brand/config';

export const dynamic = 'force-dynamic';

const VISUAL_CATEGORIES = [
  {
    name: 'Electronics & Tech',
    slug: 'electronics-technology',
    image:
      'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Home & Living',
    slug: 'home-living',
    image:
      'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Books & Learning',
    slug: 'books-education',
    image:
      'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Services & Skills',
    slug: 'it-technology-services',
    image:
      'https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Bikes & Mobility',
    slug: 'automobiles-mobility',
    image:
      'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?auto=format&fit=crop&w=700&q=80',
  },
  {
    name: 'Property & Land',
    slug: 'land-property',
    image:
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=700&q=80',
  },
];

export default async function HomePage() {
  const [dbListings, cms] = await Promise.all([
    listActiveDbListings(),
    getPublicCmsState(),
  ]);
  const activeListings = dbListings ?? store.listings.filter((l) => l.status === 'active');
  const exchangeListings = activeListings
    .filter((l) => (l.listingIntention || 'EXCHANGE') === 'EXCHANGE')
    .slice(0, 6);
  const giveAwayListings = activeListings
    .filter((l) => l.listingIntention === 'GIVE_AWAY')
    .slice(0, 3);
  const topBanners = cms.announcements.filter((a) => a.placement === 'homepage_top');
  const midBanners = cms.announcements.filter((a) => a.placement === 'homepage_section');

  return (
    <div className="space-y-20 pb-20">
      {/* DYNAMIC CMS ANNOUNCEMENT BANNERS (Admin -> Public Live Sync) */}
      {topBanners.length > 0 && (
        <div className="space-y-2 bg-[#0B1120] px-4 pt-3">
          {topBanners.map((b) => (
            <div
              key={b.id}
              className={`mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs ${
                b.tone === 'coral'
                  ? 'bg-[#FF5733] text-white'
                  : b.tone === 'amber'
                    ? 'bg-amber-400 text-slate-950'
                    : b.tone === 'navy'
                      ? 'bg-slate-800 text-white ring-1 ring-white/15'
                      : 'bg-[#0D9488] text-white'
              }`}
            >
              <div>
                <span className="font-extrabold">{b.title}</span>{' '}
                <span className="opacity-95">{b.body}</span>
              </div>
              {b.cta_label && b.cta_href && (
                <Link
                  href={b.cta_href}
                  className="shrink-0 rounded-xl bg-white/95 px-3 py-1.5 text-xs font-extrabold text-[#0B1120] hover:bg-white"
                >
                  {b.cta_label} →
                </Link>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 1. PREMIUM EDITORIAL HERO (Community & Everyday Exchange) */}
      <section className="relative overflow-hidden bg-[#0B1120] text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-cover bg-center opacity-20"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80')",
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#0B1120]/85 via-[#0B1120]/80 to-[#0B1120] bg-editorial-grid"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-4 py-16 text-center sm:py-24 lg:py-28">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#FF5733] ring-1 ring-white/15">
            <span className="h-2 w-2 rounded-full bg-[#14B8A6]" />
            {cms.homepage.hero_badge}
          </div>

          <h1 className="font-display mx-auto mt-6 max-w-4xl text-4xl font-extrabold tracking-tight leading-[1.08] sm:text-5xl lg:text-6xl">
            {cms.homepage.hero_title}
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-lg">
            {cms.homepage.hero_subtitle}
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={cms.homepage.secondary_cta_href || '/explore'}
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#FF5733]/25 transition hover:bg-[#E64622]"
            >
              {cms.homepage.secondary_cta_label || 'Find What I Need'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href={cms.homepage.primary_cta_href || '/list'}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#0B1120] shadow-lg transition hover:bg-slate-100"
            >
              {cms.homepage.primary_cta_label || 'Offer What I Have'}
            </Link>
          </div>

          {/* Functional Natural-Language Search */}
          <HeroSearchBar />

          <p className="mt-5 text-[11px] font-medium text-slate-400">
            Zero asking prices. Zero cash top-ups. Guest listing available in under 60 seconds.
          </p>
        </div>
      </section>

      {/* DYNAMIC CMS MID-SECTION BANNERS (Admin -> Public Live Sync) */}
      {midBanners.length > 0 && (
        <section className="mx-auto max-w-7xl px-4">
          <CmsBannerList banners={midBanners} />
        </section>
      )}

      {/* 2. VISUAL CATEGORY DISCOVERY */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0D9488]">
              EXPLORE BY CATEGORY
            </span>
            <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#0B1120] sm:text-3xl">
              Discover Useful Things & Skills
            </h2>
          </div>
          <Link
            href="/explore"
            className="text-xs font-extrabold uppercase tracking-wider text-[#FF5733] hover:underline"
          >
            View All 20 Categories →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {VISUAL_CATEGORIES.map((cat) => (
            <Link
              key={cat.slug}
              href={`/explore/${cat.slug}`}
              className="group relative aspect-[4/5] overflow-hidden rounded-2xl bg-[#0B1120] shadow-sm"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cat.image}
                alt={cat.name}
                loading="lazy"
                className="h-full w-full object-cover opacity-80 transition duration-500 group-hover:scale-105 group-hover:opacity-95"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0B1120] via-[#0B1120]/30 to-transparent" />
              <div className="absolute bottom-3.5 left-3.5 right-3.5">
                <span className="font-display block text-sm font-extrabold leading-tight text-white">
                  {cat.name}
                </span>
                <span className="mt-1 inline-block font-mono text-[10px] font-bold uppercase tracking-wider text-[#14B8A6]">
                  Explore →
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 2B. NEARBY EXCHANGE DISCOVERY PREVIEW */}
      <HomepageNearbySection />

      {/* 3. FEATURED EXCHANGE LISTINGS OR EDITORIAL LAUNCH SHOWCASE (Zero Dummy Data) */}
      <section className="mx-auto max-w-7xl px-4">
        {exchangeListings.length > 0 ? (
          <>
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5733]">
                  LIVE EXCHANGE CATALOG
                </span>
                <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#0B1120] sm:text-3xl">
                  Featured Exchange Listings
                </h2>
              </div>
              <div className="flex items-center gap-5">
                <Link
                  href="/matches"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#0D9488] hover:underline"
                >
                  Your Potential Matches →
                </Link>
                <Link
                  href="/explore"
                  className="text-xs font-extrabold uppercase tracking-wider text-[#0B1120] hover:underline"
                >
                  All Listings →
                </Link>
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {exchangeListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </>
        ) : (
          <div className="space-y-8">
            <div className="text-center max-w-2xl mx-auto">
              <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5733]">
                TWO WAYS TO PARTICIPATE · 100% CASHLESS
              </span>
              <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0B1120] sm:text-3xl">
                Choose Exchange or Give Away — Start the First Wave.
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Babbal Exchange is live and opening to our founding community. Every listing you see here
                comes from real people—never placeholder items.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="flex flex-col justify-between rounded-3xl border border-[#E5E2DC] bg-white p-8 shadow-sm">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5733]/10 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#FF5733]">
                    EXCHANGE · MUTUAL VALUE
                  </span>
                  <h3 className="font-display mt-4 text-2xl font-extrabold text-[#0B1120]">
                    Have Something Useful? Exchange It for What You Need.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    List electronics, bikes, books, furniture, creative skills, or business equipment
                    with zero asking prices. Our Babbal Match engine surfaces reciprocal opportunities
                    automatically.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/list"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E64622]"
                  >
                    Post First Exchange <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Browse Catalog
                  </Link>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-[#0D9488]/25 bg-[#063B37] p-8 text-white shadow-sm">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#14B8A6]">
                    <Gift className="h-3.5 w-3.5" /> GIVE AWAY · FREE
                  </span>
                  <h3 className="font-display mt-4 text-2xl font-extrabold">
                    Good Things Deserve Another Life.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-teal-100/90">
                    Not everything needs something in return. Offer useful items freely to neighbours,
                    students, and schools who can put them to work—and earn non-monetary ExP upon
                    confirmed handover.
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/list"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#14B8A6] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0B1120] transition hover:bg-teal-300"
                  >
                    Give Something Away <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/nepal/give-away"
                    className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-xs font-bold text-white ring-1 ring-white/20 hover:bg-white/20"
                  >
                    Explore Give Aways
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 4. GIVE AWAY SECTION — GOOD THINGS DESERVE ANOTHER LIFE */}
      {giveAwayListings.length > 0 && (
        <section className="bg-white py-16 border-y border-[#E5E2DC] bg-editorial-grid-light">
          <div className="mx-auto max-w-7xl px-4">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0D9488]/10 px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-widest text-[#0D9488]">
                  <Gift className="h-3.5 w-3.5" /> FREE — NO EXCHANGE REQUIRED
                </span>
                <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight text-[#0B1120] sm:text-3xl">
                  Good Things Deserve Another Life.
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
                  Not everything needs something in return. Give useful things a new home with
                  neighbours, students, and schools who can put them to work.
                </p>
              </div>
              <Link
                href="/list"
                className="rounded-xl bg-[#0D9488] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-teal-700"
              >
                Give Something Away
              </Link>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {giveAwayListings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. THE BABBAL MATCH (SIGNATURE EXCHANGE ANIMATION) */}
      <section className="mx-auto max-w-7xl px-4 space-y-8">
        <SignatureExchangeMotion />
        <ExchangeInspirationWidget listings={activeListings} />
      </section>

      {/* 6. BABBAL BRAND STORY EDITORIAL BAND (Universal Community & Reuse) */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid overflow-hidden rounded-3xl bg-[#0B1120] text-white shadow-xl lg:grid-cols-12">
          <div className="relative min-h-[280px] lg:col-span-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1000&q=80"
              alt="Community members connecting and exchanging everyday items"
              loading="lazy"
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0B1120]/90 hidden lg:block" />
          </div>

          <div className="flex flex-col justify-center space-y-5 p-8 sm:p-12 lg:col-span-6">
            <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#FF5733]">
              THE BABBAL STORY
            </span>
            <h2 className="font-display text-3xl font-extrabold tracking-tight leading-tight sm:text-4xl">
              What Sits Unused in Your Home Could Be Someone&apos;s Next Great Find.
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              In everyday Nepali conversation, when something is genuinely brilliant, we call it{' '}
              <strong>Babbal</strong>. From books, laptops, and cameras to furniture, creative
              skills, and business equipment—Babbal Exchange brings people together so useful
              things keep moving and every exchange matters.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/list"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-5 py-3 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E64622]"
              >
                List What I Have <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-xs font-bold uppercase tracking-wider text-white ring-1 ring-white/20 hover:bg-white/20"
              >
                About Babbal Exchange
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7. HOW BABBAL WORKS (4 CLEAR STEPS) */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="mb-8 text-center">
          <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#0D9488]">
            HOW BABBAL WORKS
          </span>
          <h2 className="font-display mt-1 text-2xl font-extrabold tracking-tight text-[#0B1120] sm:text-3xl">
            Four Simple Steps to Make an Exchange
          </h2>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              title: 'List what you have',
              body: 'Choose Exchange or Give Away. Add photos and details—no account required to start.',
            },
            {
              step: '02',
              title: 'Discover what you need',
              body: 'Search naturally or let The Babbal Match surface compatible reciprocal opportunities.',
            },
            {
              step: '03',
              title: 'Connect & agree',
              body: 'Send an offer, counteroffer, and chat privately. Contact info stays hidden until you click SHARE MY INFO.',
            },
            {
              step: '04',
              title: 'Complete & earn ExP',
              body: 'Arrange the handoff and independently confirm completion to earn non-monetary ExP.',
            },
          ].map((s) => (
            <div
              key={s.step}
              className="rounded-2xl border border-[#E5E2DC] bg-white p-6 shadow-sm"
            >
              <span className="font-display text-2xl font-black text-[#FF5733]">{s.step}</span>
              <h3 className="mt-2 font-display text-base font-extrabold text-[#0B1120]">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. ECOSYSTEM PILLARS: EX CHANGEABLE, VAULT, ExP, FOUNDING */}
      <section className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-between rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
          <div>
            <Calendar className="h-5 w-5 text-[#0D9488]" />
            <h3 className="font-display mt-3 text-lg font-extrabold text-[#0B1120]">
              EX Changeable & School
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Physical community exchange markets and the supervised EX Changeable School campaign.
            </p>
          </div>
          <Link
            href="/ex-changeable"
            className="mt-5 text-xs font-extrabold uppercase tracking-wider text-[#0D9488] hover:underline"
          >
            Upcoming Events →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
          <div>
            <Archive className="h-5 w-5 text-[#FF5733]" />
            <h3 className="font-display mt-3 text-lg font-extrabold text-[#0B1120]">
              The Exchange Vault
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Submit eligible items for review and physical QR-tracked intake to display at future
              events.
            </p>
          </div>
          <Link
            href="/exchange-vault"
            className="mt-5 text-xs font-extrabold uppercase tracking-wider text-[#FF5733] hover:underline"
          >
            Submit to Vault →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-[#E5E2DC] bg-white p-6 shadow-sm">
          <div>
            <Award className="h-5 w-5 text-[#0D9488]" />
            <h3 className="font-display mt-3 text-lg font-extrabold text-[#0B1120]">
              ExP — Exchange Points
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Non-monetary recognition points earned on dual-confirmed exchanges and Give Away
              handovers.
            </p>
          </div>
          <Link
            href="/exp"
            className="mt-5 text-xs font-extrabold uppercase tracking-wider text-[#0D9488] hover:underline"
          >
            View ExP Ledger →
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-3xl bg-[#0B1120] p-6 text-white shadow-sm">
          <div>
            <Sparkles className="h-5 w-5 text-[#FF5733]" />
            <h3 className="font-display mt-3 text-lg font-extrabold">
              First 1,000 Founding Exchangers
            </h3>
            <p className="mt-1.5 text-xs text-slate-300">
              Earned through verified participation—never purchased.
            </p>
            <div className="mt-3 space-y-1">
              <div className="flex justify-between font-mono text-[10px] font-bold">
                <span>{store.foundingExchangersCount} VERIFIED</span>
                <span>1,000 GOAL</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#FF5733]"
                  style={{
                    width: `${Math.min(100, (store.foundingExchangersCount / 1000) * 100)}%`,
                  }}
                />
              </div>
            </div>
          </div>
          <Link
            href="/founding-exchangers"
            className="mt-5 text-xs font-extrabold uppercase tracking-wider text-[#FF5733] hover:underline"
          >
            Claim Eligibility →
          </Link>
        </div>
      </section>

      {/* 9. TRUST, SAFETY & SECONDARY CSR LINK */}
      <section className="mx-auto max-w-7xl px-4">
        <div className="grid gap-4 rounded-3xl border border-[#E5E2DC] bg-white p-7 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0B1120]">Private Contact by Default</h3>
              <p className="mt-1 text-xs text-slate-600">
                Personal details stay hidden until you explicitly confirm via SHARE MY INFO.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#FF5733]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0B1120]">Dual Completion Confirmation</h3>
              <p className="mt-1 text-xs text-slate-600">
                Both parties independently confirm completion before ExP are recorded in the ledger.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <HeartHandshake className="mt-0.5 h-5 w-5 shrink-0 text-[#0D9488]" />
            <div>
              <h3 className="text-sm font-extrabold text-[#0B1120]">CSR & Community Impact</h3>
              <p className="mt-1 text-xs text-slate-600">
                Explore verified community reuse and school sharing campaigns.{' '}
                <Link href="/csr" className="font-bold text-[#0D9488] underline">
                  View CSR →
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 10. CLOSING CTA */}
      <section className="mx-auto max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-3xl bg-[#0B1120] px-6 py-14 text-center text-white shadow-2xl sm:px-12 bg-editorial-grid">
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.22em] text-[#14B8A6]">
            {BRAND.name.toUpperCase()} · {BRAND.signature.toUpperCase()}
          </span>
          <h2 className="font-display mx-auto mt-3 max-w-3xl text-3xl font-extrabold tracking-tight sm:text-4xl">
            What You Have Could Be Exactly What Someone Needs.
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-[#FF5733] px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[#E64622]"
            >
              Find What I Need <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/list"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-7 py-3.5 text-xs font-extrabold uppercase tracking-wider text-[#0B1120] transition hover:bg-slate-100"
            >
              Offer What I Have
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
