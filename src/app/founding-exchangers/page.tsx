import Link from 'next/link';
import { Award, CheckCircle2, Sparkles } from 'lucide-react';
import { store } from '@/lib/data/store';

export const dynamic = 'force-dynamic';

export default function FoundingExchangersPage() {
  const benefits = [
    'Free verified profile for the initial founding period (subject to verification)',
    'Exclusive Founding Exchanger badge on all listings & proposals',
    'Featured community introductions & early participation recognition',
    'Priority access to new ecosystem features & offline EX Changeable invitations',
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="ex-gradient-hero rounded-3xl p-8 text-white sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Sparkles className="h-3.5 w-3.5" /> Launch Campaign
        </span>
        <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
          Become One of the First 1,000 Founding Exchangers
        </h1>
        <p className="mt-3 text-sm text-slate-200">
          Earned strictly through verified participation—never a paid privilege. Join the pioneers
          building a global cashless exchange economy.
        </p>

        <div className="mt-6 rounded-2xl bg-white/10 p-5 ring-1 ring-white/20">
          <div className="flex justify-between text-xs font-bold">
            <span>{store.foundingExchangersCount} Verified Founding Exchangers</span>
            <span>1,000 Limit</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-900/50">
            <div
              className="h-full rounded-full bg-amber-400"
              style={{ width: `${(store.foundingExchangersCount / 1000) * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Award className="h-5 w-5 text-amber-500" /> Founding Exchanger Benefits
        </h2>
        <ul className="space-y-2.5 text-sm text-slate-700">
          {benefits.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <span>{b}</span>
            </li>
          ))}
        </ul>
        <div className="pt-3">
          <Link
            href="/list"
            className="inline-flex rounded-xl bg-teal-600 px-5 py-3 text-sm font-extrabold text-white hover:bg-teal-700"
          >
            Publish Your First Exchange to Qualify
          </Link>
        </div>
      </div>
    </div>
  );
}
