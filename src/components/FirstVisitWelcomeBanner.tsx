'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Compass, Gift, Sparkles, X } from 'lucide-react';
import { useAuth } from '@/components/AuthContext';

const STORAGE_KEY = 'babbal_welcome_dismissed_v1';

export function FirstVisitWelcomeBanner() {
  const { user, authReady } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!authReady || user) {
      setVisible(false);
      return;
    }
    try {
      const dismissed = window.localStorage.getItem(STORAGE_KEY);
      if (!dismissed) setVisible(true);
    } catch {
      // Storage unavailable — stay non-intrusive and show once in memory
      setVisible(true);
    }
  }, [authReady, user]);

  function dismiss() {
    setVisible(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      // ignore storage restrictions
    }
  }

  if (!visible) return null;

  return (
    <section
      aria-label="Welcome to Babbal Exchange"
      className="border-b border-teal-200/80 bg-gradient-to-r from-teal-50 via-white to-orange-50/70"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 pr-6 sm:pr-0">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5733]" />
          <div className="text-xs">
            <p className="font-extrabold text-[#0B1120]">
              Welcome to Babbal Exchange!{' '}
              <span className="font-normal text-slate-600">
                Discover useful things, exchange what you no longer need, or Give Away freely —
                no account required to explore.
              </span>
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1 font-semibold text-[#0B1120]">
                <ArrowLeftRight className="h-3 w-3 text-[#FF5733]" /> EXCHANGE: Swap what you have for what you need
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-teal-800">
                <Gift className="h-3 w-3 text-[#0D9488]" /> GIVE AWAY: Offer useful items freely (zero cash)
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/explore"
            onClick={dismiss}
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          >
            <Compass className="h-3.5 w-3.5 text-[#0D9488]" /> Explore Exchanges
          </Link>
          <Link
            href="/list"
            onClick={dismiss}
            className="rounded-xl bg-[#FF5733] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#E64622]"
          >
            Create a Listing
          </Link>
          <Link
            href="/how-it-works"
            onClick={dismiss}
            className="rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-900"
          >
            How It Works
          </Link>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss welcome message"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
