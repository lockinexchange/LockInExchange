import Link from 'next/link';
import { Award, Lock, ShieldCheck } from 'lucide-react';
import { store } from '@/lib/data/store';
import { EXP_ACHIEVEMENTS, getUnlockedAchievements } from '@/lib/ex-rewards/ledger';
import { getAuthenticatedUser } from '@/lib/auth/user-session';
import { sbRest } from '@/lib/supabase/server-rest';
import { ExpIcon } from '@/components/BrandLogo';

export const dynamic = 'force-dynamic';

interface DbLedgerRow {
  id: string;
  reason: string;
  activity_type: string;
  delta: number;
  created_at: string;
}

export default async function ExpRewardsPage() {
  const user = await getAuthenticatedUser();
  let entries: Array<{ id: string; reason: string; activityType: string; delta: number; createdAt: string }> = [];
  let balance = 0;

  if (user) {
    const dbRes = await sbRest(
      `ex_ledger?user_id=eq.${encodeURIComponent(user.id)}&select=id,reason,activity_type,delta,created_at&order=created_at.desc`
    );
    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as DbLedgerRow[];
      entries = rows.map((r) => ({
        id: r.id,
        reason: r.reason,
        activityType: r.activity_type,
        delta: r.delta,
        createdAt: r.created_at,
      }));
      balance = entries.reduce((sum, e) => sum + e.delta, 0);
    } else {
      entries = store.exLedger.filter((e) => e.userId === user.id);
      balance = store.getExBalance(user.id);
    }
  }

  const unlocked = getUnlockedAchievements(balance);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-8">
      <div className="rounded-3xl bg-slate-900 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
          <ExpIcon size={16} /> ExP — Exchange Points
        </span>
        <h1 className="font-display mt-2 text-2xl font-extrabold sm:text-4xl">
          Every Genuine Exchange Counts.
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-300">
          <strong>ExP (Exchange Points)</strong> are non-monetary participation and recognition
          points earned when both parties confirm a genuine exchange or participate in approved EX
          Changeable events. ExP are never money, never cryptocurrency, and cannot be bought, sold,
          or converted into cash.
        </p>
        {user ? (
          <div className="mt-6 inline-flex items-baseline gap-3 rounded-2xl bg-white/10 px-6 py-4 ring-1 ring-white/20">
            <span className="text-3xl font-black text-amber-400">{balance} ExP</span>
            <span className="text-xs font-semibold text-slate-300">
              {user.displayName}&apos;s ExP Balance ({unlocked.length} / {EXP_ACHIEVEMENTS.length} ExP Achievements Unlocked)
            </span>
          </div>
        ) : (
          <div className="mt-6 inline-flex items-center gap-3 rounded-2xl bg-white/10 px-5 py-3 ring-1 ring-white/20">
            <Lock className="h-4 w-4 text-amber-400" />
            <span className="text-xs font-semibold text-slate-200">
              Sign in via your{' '}
              <Link href="/profile" className="underline text-amber-300">
                Member Profile
              </Link>{' '}
              to view your personal ExP balance and auditable ledger.
            </span>
          </div>
        )}
      </div>

      <section>
        <h2 className="font-display mb-4 text-lg font-extrabold text-slate-900">ExP Achievements</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {EXP_ACHIEVEMENTS.map((ach) => {
            const isUnlocked = Boolean(user) && balance >= ach.minExp;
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
                  <span className="text-[11px] font-bold text-slate-600">{ach.minExp} ExP</span>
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
          <h2 className="text-base font-extrabold text-slate-900">ExP History (Auditable Ledger)</h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
            <ShieldCheck className="h-4 w-4" /> Append-Only Immutable Ledger
          </span>
        </div>
        {!user ? (
          <p className="text-xs text-slate-500">
            Personal ExP ledger entries are private to authenticated members.
          </p>
        ) : entries.length === 0 ? (
          <p className="text-xs text-slate-500">
            No ExP entries recorded yet. Complete a dual-confirmed exchange to earn your first ExP!
          </p>
        ) : (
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
                  +{e.delta} ExP
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
