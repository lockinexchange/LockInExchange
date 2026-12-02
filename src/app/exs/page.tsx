import { Award, ShieldCheck, Sparkles } from 'lucide-react';
import { store } from '@/lib/data/store';
import { EX_ACHIEVEMENTS, getUnlockedAchievements } from '@/lib/ex-rewards/ledger';

export const dynamic = 'force-dynamic';

export default function ExsRewardsPage() {
  const userId = 'usr-aarav';
  const entries = store.exLedger.filter((e) => e.userId === userId);
  const balance = store.getExBalance(userId);
  const unlocked = getUnlockedAchievements(balance);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <Sparkles className="h-4 w-4" /> EXs Recognition Economy
        </span>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-4xl">
          &ldquo;How many EXs do you have?&rdquo;
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          EXs are non-monetary recognition points earned by completing real exchanges, attending EX
          Changeable markets, and building community trust. EXs are never money and cannot be sold
          or converted to cash.
        </p>
        <div className="mt-6 inline-flex items-baseline gap-3 rounded-2xl bg-white/10 px-6 py-4 ring-1 ring-white/20">
          <span className="text-3xl font-black text-amber-400">{balance} EXs</span>
          <span className="text-xs font-semibold text-slate-300">
            ({unlocked.length} / {EX_ACHIEVEMENTS.length} Achievements Unlocked)
          </span>
        </div>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">EX Achievement Tiers</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EX_ACHIEVEMENTS.map((ach) => {
            const isUnlocked = balance >= ach.minExs;
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-4 ${
                  isUnlocked
                    ? 'border-amber-300 bg-amber-50/70'
                    : 'border-slate-200 bg-white opacity-75'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Award className={`h-5 w-5 ${isUnlocked ? 'text-amber-600' : 'text-slate-400'}`} />
                  <span className="text-[11px] font-bold text-slate-600">{ach.minExs} EXs</span>
                </div>
                <h3 className="mt-2 text-sm font-extrabold text-slate-900">{ach.name}</h3>
                <p className="mt-1 text-xs text-slate-600">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900">Immutable EXs Transaction Ledger</h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
            <ShieldCheck className="h-4 w-4" /> Append-Only Auditable Ledger
          </span>
        </div>
        <div className="divide-y divide-slate-100 text-xs">
          {entries.map((e) => (
            <div key={e.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-bold text-slate-900">{e.reason}</p>
                <p className="text-[11px] text-slate-500">
                  {e.activityType} · {new Date(e.createdAt).toLocaleString()}
                </p>
              </div>
              <span className="font-mono text-sm font-extrabold text-emerald-700">
                +{e.delta} EXs
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
