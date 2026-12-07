'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeftRight, Bookmark, CheckCircle2, Flag, Gift } from 'lucide-react';
import { ListingIntention } from '@/lib/types';
import { useAuth } from '@/components/AuthContext';

export function ListingDetailActions({
  listingId,
  intention,
}: {
  listingId: string;
  intention: ListingIntention;
}) {
  const { user, openAuthModal } = useAuth();
  const [saved, setSaved] = useState(false);
  const [reported, setReported] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState('');
  const [giveawayStatus, setGiveawayStatus] = useState<string | null>(null);
  const [giveawayErr, setGiveawayErr] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('babbal_saved_listings');
      const ids: string[] = raw ? JSON.parse(raw) : [];
      setSaved(ids.includes(listingId));
    } catch {
      // ignore
    }
  }, [listingId]);

  function toggleSave() {
    try {
      const raw = localStorage.getItem('babbal_saved_listings');
      const ids: string[] = raw ? JSON.parse(raw) : [];
      const next = ids.includes(listingId)
        ? ids.filter((id) => id !== listingId)
        : [...ids, listingId];
      localStorage.setItem('babbal_saved_listings', JSON.stringify(next));
      setSaved(next.includes(listingId));
    } catch {
      setSaved((s) => !s);
    }
  }

  async function submitGiveawayRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      openAuthModal({ mode: 'signin', redirectTo: `/listings/${listingId}` });
      return;
    }
    setGiveawayErr(null);
    setGiveawayStatus(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/giveaways', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          requesterId: user.id,
          requesterName: user.displayName,
          note,
        }),
      });
      const data = await res.json();
      if (!res.ok) setGiveawayErr(data.error || 'Could not submit request');
      else {
        setGiveawayStatus('Your Give Away request has been sent privately to the giver!');
        setNote('');
      }
    } catch {
      setGiveawayErr('Network error sending request.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      {intention === 'GIVE_AWAY' ? (
        <form onSubmit={submitGiveawayRequest} className="space-y-2.5">
          {giveawayErr && (
            <p className="rounded-xl bg-red-50 p-2.5 text-xs font-bold text-red-700">{giveawayErr}</p>
          )}
          {giveawayStatus && (
            <p className="flex items-center gap-1.5 rounded-xl bg-emerald-50 p-2.5 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {giveawayStatus}
            </p>
          )}
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional private note for pickup / collection (no personal hardship required)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0D9488] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-teal-700 disabled:opacity-50"
          >
            <Gift className="h-4 w-4" />
            {submitting ? 'Sending Request...' : 'Request Free Give Away Item'}
          </button>
        </form>
      ) : (
        <Link
          href={`/exchange?target=${listingId}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5733] py-3.5 text-sm font-extrabold uppercase tracking-wider text-white shadow-md transition hover:bg-[#E64622]"
        >
          <ArrowLeftRight className="h-4 w-4" /> Make an Exchange Offer
        </Link>
      )}

      <div className="grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          onClick={toggleSave}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 font-bold transition ${
            saved
              ? 'border-[#FF5733] bg-[#FF5733]/10 text-[#FF5733]'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          {saved ? 'Saved' : 'Save Listing'}
        </button>

        <button
          type="button"
          onClick={async () => {
            if (reported || reporting) return;
            setReporting(true);
            try {
              const res = await fetch('/api/reports', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  resourceType: 'listing',
                  resourceId: listingId,
                  reason: 'Flagged by public visitor on listing detail page',
                }),
              });
              if (res.ok) setReported(true);
            } finally {
              setReporting(false);
            }
          }}
          disabled={reported || reporting}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 font-bold text-slate-600 transition hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
        >
          <Flag className="h-3.5 w-3.5" />
          {reported ? 'Reported to Mods' : reporting ? 'Reporting...' : 'Report Listing'}
        </button>
      </div>
    </div>
  );
}
