import type { Metadata } from 'next';
import Link from 'next/link';
import { BRAND } from '@/lib/brand/config';

export const metadata: Metadata = {
  title: `About ${BRAND.name} — Global Cashless Exchange Ecosystem`,
  description: `Factual overview of ${BRAND.name}: Community Exchange, Business Exchange, Give Away, Exchange Vault, EX Changeable events, EX Changeable School, and ExP.`,
  alternates: { canonical: `${BRAND.url}/about` },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8 text-sm leading-relaxed text-slate-700">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          About {BRAND.name}
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          An Excellent Way to Exchange — Rooted in Nepal, Built for the World
        </h1>
      </div>

      <p>
        <strong>{BRAND.name}</strong> (<code>{BRAND.domain}</code>) is a global, exchange-first
        ecosystem that enables people and organisations to exchange products, household possessions,
        professional skills, services, equipment, and legally exchangeable property—or give away
        useful items freely—without using cash. Inspired by the everyday Nepali word{' '}
        <em>&ldquo;Babbal&rdquo;</em> (meaning excellent, brilliant, outstanding), the platform is
        built to make every exchange simple, trustworthy, and genuinely rewarding.
      </p>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">Exchange & Give Away</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Two first-class listing intentions: exchange what you have for what you need, or give
            items away freely with zero expectation of return.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">Business Exchange</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Designed for verified companies, agencies, retailers, and hospitality venues exchanging
            surplus inventory, equipment, venue access, and services.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">EX Changeable, Vault & School</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Physical community exchange markets, the Exchange Vault for event display, and the
            supervised EX Changeable School campaign.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">ExP — Exchange Points</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Non-monetary participation points earned upon dual-confirmed completed exchanges, Give
            Away handovers, and approved community contributions. Never sold or converted into cash.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-teal-200 bg-teal-50/70 p-5">
        <h2 className="text-base font-extrabold text-slate-900">Official Contact</h2>
        <p className="mt-1.5 text-xs text-slate-700">
          For general enquiries, community partnerships, school onboarding, CSR collaborations, or
          support, reach the {BRAND.name} team directly at{' '}
          <a
            href={`mailto:${BRAND.supportEmail}`}
            className="font-bold text-teal-700 underline hover:text-teal-800"
          >
            {BRAND.supportEmail}
          </a>
          .
        </p>
      </section>

      <p className="text-xs text-slate-500">
        {BRAND.name} is non-custodial: it facilitates discovery, matching, negotiation, and
        tracking, and does not buy, sell, own, inspect, or execute legal title transfers for listed
        assets. See{' '}
        <Link href="/legal" className="font-semibold text-teal-700 underline">
          Legal & Trust Guidelines
        </Link>
        .
      </p>
    </div>
  );
}
