import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About LOCK IN EXCHANGE — Global Cashless Barter Ecosystem',
  description:
    'Factual overview of LOCK IN EXCHANGE: Community Exchange, Business Exchange, EX Changeable markets, EX Changeable School, and the non-monetary EXs recognition system.',
  alternates: { canonical: 'https://lockinexchange.com/about' },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8 text-sm leading-relaxed text-slate-700">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-teal-700">
          About LOCK IN EXCHANGE
        </span>
        <h1 className="font-display mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">
          An Exchange-First Economy Built on Mutual Value
        </h1>
      </div>

      <p>
        <strong>LOCK IN EXCHANGE</strong> (<code>lockinexchange.com</code>, brand abbreviation{' '}
        <strong>EX</strong>) is a global, barter-first exchange ecosystem that enables people and
        organisations to exchange products, household possessions, professional skills, services,
        equipment, and legally exchangeable property without using cash.
      </p>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">Community Exchange</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Designed for individuals, families, students, freelancers, and local communities to
            exchange unused items and personal skills.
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
          <h2 className="text-base font-extrabold text-slate-900">EX Changeable & School</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Physical community exchange markets and the nested EX Changeable School programme
            operating with strict coordinator oversight and minor safeguarding.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-base font-extrabold text-slate-900">EXs Recognition Points</h2>
          <p className="mt-1.5 text-xs text-slate-600">
            Non-monetary participation points earned upon dual-confirmed completed exchanges and
            approved community contributions. Never sold or converted into cash.
          </p>
        </div>
      </section>

      <p className="text-xs text-slate-500">
        LOCK IN EXCHANGE is non-custodial: it facilitates discovery, negotiation, and tracking, and
        does not buy, sell, own, inspect, or execute legal title transfers for listed assets. See{' '}
        <Link href="/legal" className="font-semibold text-teal-700 underline">
          Legal & Trust Guidelines
        </Link>
        .
      </p>
    </div>
  );
}
