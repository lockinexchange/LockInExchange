'use client';

import { useState } from 'react';
import { Bell, CheckCircle2, KeyRound, User } from 'lucide-react';

export default function ProfilePage() {
  const [claimEmail, setClaimEmail] = useState('');
  const [claimResult, setClaimResult] = useState<string | null>(null);
  const [prefs, setPrefs] = useState({
    proposals: true,
    counteroffers: true,
    matches: true,
    community: true,
    exRewards: true,
    quietHours: '22:00 - 07:00',
  });

  async function handleClaim(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch('/api/guest/manage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: 'usr-aarav', email: claimEmail }),
    });
    const data = await res.json();
    setClaimResult(
      data.claimedCount > 0
        ? `Claimed ${data.claimedCount} guest listing(s) into your account!`
        : 'No unclaimed guest listings found for that email.'
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-8">
      <div className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-600 text-white">
          <User className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Aarav Shrestha</h1>
          <p className="text-xs text-slate-500">
            Founding Exchanger · Kathmandu, NP · Personal contact hidden by default
          </p>
        </div>
      </div>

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
          <h2 className="text-sm font-extrabold">EX Notification Settings & Quiet Hours</h2>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 text-xs">
          {[
            ['proposals', 'New EX Proposals'],
            ['counteroffers', 'EX Counteroffers'],
            ['matches', 'Wishlist & Preferred Matches'],
            ['community', 'Community & Event Buzz'],
            ['exRewards', 'EXs Earned & Achievements'],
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
