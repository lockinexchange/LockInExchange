'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Archive, Bell, CheckCircle2, KeyRound, Lock, User } from 'lucide-react';
import { VaultSubmission } from '@/lib/vault/state-machine';
import { useAuth } from '@/components/AuthContext';

export default function ProfilePage() {
  const { user, authReady, openAuthModal } = useAuth();
  const [claimEmail, setClaimEmail] = useState('');
  const [claimResult, setClaimResult] = useState<string | null>(null);
  const [vaultItems, setVaultItems] = useState<VaultSubmission[]>([]);
  const [vaultMsg, setVaultMsg] = useState<string | null>(null);
  const [prefs, setPrefs] = useState({
    proposals: true,
    counteroffers: true,
    matches: true,
    community: true,
    expRewards: true,
    vaultUpdates: true,
    quietHours: '22:00 - 07:00',
  });

  async function loadMyVault() {
    const res = await fetch('/api/vault?scope=mine');
    if (res.ok) {
      const data = await res.json();
      setVaultItems(data.items || []);
    }
  }

  useEffect(() => {
    if (user) {
      setClaimEmail(user.email || '');
      loadMyVault();
    }
  }, [user]);

  async function withdrawVaultSubmission(id: string) {
    setVaultMsg(null);
    const res = await fetch('/api/vault', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, nextStatus: 'withdrawn' }),
    });
    const data = await res.json();
    if (res.ok) {
      setVaultMsg('Vault request withdrawn prior to physical intake.');
      loadMyVault();
    } else {
      setVaultMsg(data.error);
    }
  }

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/guest/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    const data = await res.json();
    if (!res.ok) {
      setClaimResult(data.error || 'Could not claim guest listings.');
      return;
    }
    setClaimResult(
      data.claimedCount > 0
        ? `Claimed ${data.claimedCount} guest listing(s) matching ${user?.email} into your account!`
        : `No unclaimed guest listings found for ${user?.email}.`
    );
  }

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-500">
        Loading your Babbal Exchange profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-xl font-extrabold text-slate-900">Sign In to Your Profile</h1>
          <p className="text-xs text-slate-600">
            Your Babbal Exchange profile, Exchange Vault submissions, and guest listing claims are
            protected and require an authenticated session.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal({ mode: 'signin', redirectTo: '/profile' })}
            className="w-full rounded-xl bg-teal-700 px-5 py-3 text-sm font-extrabold text-white hover:bg-teal-800"
          >
            Sign In / Create Account
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <div className="flex items-center justify-between rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">{user.displayName}</h1>
            <p className="text-xs text-slate-500">
              {user.accountType} · {user.city || 'Kathmandu'}, {user.countryCode || 'NP'} · Personal contact hidden by default
            </p>
          </div>
        </div>
        <Link
          href="/exp"
          className="rounded-xl bg-amber-50 px-4 py-2 text-xs font-extrabold text-amber-800 ring-1 ring-amber-200"
        >
          View ExP
        </Link>
      </div>

      {/* My Exchange Vault */}
      <section id="vault" className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900">
            <Archive className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-extrabold">My Exchange Vault</h2>
          </div>
          <Link href="/exchange-vault" className="text-xs font-bold text-teal-700 hover:underline">
            + Submit New Item
          </Link>
        </div>
        {vaultMsg && <p className="text-xs font-bold text-teal-700">{vaultMsg}</p>}
        {vaultItems.length === 0 ? (
          <p className="text-xs text-slate-500">No Exchange Vault submissions yet.</p>
        ) : (
          <div className="space-y-3">
            {vaultItems.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-200 p-4 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">{v.title}</span>
                  <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                    {v.status.replaceAll('_', ' ')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500">
                  Ref: <span className="font-mono">{v.submissionRef}</span>
                  {v.inventoryId ? ` · Inventory ID: ${v.inventoryId}` : ''}
                </p>
                {v.allocatedEventTitle && (
                  <p className="text-[11px] font-semibold text-amber-800">
                    Allocated Event: {v.allocatedEventTitle}
                  </p>
                )}
                {['submission_requested', 'info_required', 'approved'].includes(v.status) && (
                  <button
                    type="button"
                    onClick={() => withdrawVaultSubmission(v.id)}
                    className="mt-1 rounded-lg border border-red-200 px-3 py-1 text-[11px] font-bold text-red-700 hover:bg-red-50"
                  >
                    Withdraw Request (Pre-Intake)
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Claim Guest Listings */}
      <form onSubmit={handleClaim} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="flex items-center gap-2 text-teal-800">
          <KeyRound className="h-4 w-4" />
          <h2 className="text-sm font-extrabold">Claim Your Guest Listings</h2>
        </div>
        <p className="text-xs text-slate-600">
          Published a listing as a guest earlier? Enter the email you used to link it to your
          registered account and unlock in-app chat.
        </p>
        <div className="flex gap-2">
          <input
            type="email"
            required
            value={claimEmail}
            onChange={(e) => setClaimEmail(e.target.value)}
            placeholder="guest@example.com"
            className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white">
            Claim Listings
          </button>
        </div>
        {claimResult && (
          <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" /> {claimResult}
          </p>
        )}
      </form>

      {/* Notification Preferences */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-slate-900">
          <Bell className="h-4 w-4 text-teal-600" />
          <h2 className="text-sm font-extrabold">Notification Settings & Quiet Hours</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {[
            ['proposals', 'New Exchange Proposals'],
            ['counteroffers', 'Counteroffers'],
            ['matches', 'Wishlist & Preferred Matches'],
            ['vaultUpdates', 'Exchange Vault Custody Updates'],
            ['community', 'Community & Event Buzz'],
            ['expRewards', 'ExP Earned & Achievements'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 font-semibold">
              <input
                type="checkbox"
                checked={Boolean(prefs[key as keyof typeof prefs])}
                onChange={(e) => setPrefs({ ...prefs, [key]: e.target.checked })}
              />
              {label}
            </label>
          ))}
        </div>
        <div className="text-xs">
          <label className="font-bold text-slate-700">Quiet Hours: </label>
          <input
            value={prefs.quietHours}
            onChange={(e) => setPrefs({ ...prefs, quietHours: e.target.value })}
            className="ml-2 rounded-lg border border-slate-200 px-2.5 py-1"
          />
        </div>
      </div>
    </div>
  );
}
