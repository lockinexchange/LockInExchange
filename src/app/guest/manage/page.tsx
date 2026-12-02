'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { CheckCircle2, PauseCircle, ShieldAlert, Trash2 } from 'lucide-react';
import { Listing } from '@/lib/types';

function GuestManageContent() {
  const searchParams = useSearchParams();
  const listingId = searchParams.get('listingId') || '';
  const token = searchParams.get('token') || '';

  const [listing, setListing] = useState<Listing | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!listingId || !token) return;
    fetch(`/api/guest/manage?listingId=${encodeURIComponent(listingId)}&token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else {
          setListing(data.listing);
          setTitle(data.listing.title);
          setDescription(data.listing.description);
        }
      });
  }, [listingId, token]);

  async function updateListing(status?: 'active' | 'paused' | 'removed') {
    setNotice(null);
    const res = await fetch('/api/guest/manage', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ listingId, token, title, description, ...(status ? { status } : {}) }),
    });
    const data = await res.json();
    if (res.ok) {
      setListing(data.listing);
      setNotice('Guest listing updated securely.');
    } else {
      setError(data.error);
    }
  }

  if (!listingId || !token) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center text-sm text-slate-600">
        Missing listing ID or private management token.
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <div className="flex items-center gap-2 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700 ring-1 ring-red-200">
          <ShieldAlert className="h-5 w-5" /> {error}
        </div>
      </div>
    );
  }

  if (!listing) {
    return <div className="mx-auto max-w-xl px-4 py-12 text-sm text-slate-500">Verifying guest ownership token...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 space-y-6">
      <div>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-700">
          Private Guest Management
        </span>
        <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Manage Your Guest EX Listing</h1>
        <p className="text-xs text-slate-500">Current status: <strong>{listing.status}</strong></p>
      </div>

      {notice && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {notice}
        </div>
      )}

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <label className="block text-xs font-bold text-slate-700">Title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700">Description</label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => updateListing()}
            className="rounded-xl bg-teal-600 px-4 py-2 text-xs font-bold text-white"
          >
            Save Changes
          </button>
          <button
            type="button"
            onClick={() => updateListing(listing.status === 'paused' ? 'active' : 'paused')}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700"
          >
            <PauseCircle className="h-4 w-4" />
            {listing.status === 'paused' ? 'Reactivate' : 'Pause Listing'}
          </button>
          <button
            type="button"
            onClick={() => updateListing('removed')}
            className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-4 py-2 text-xs font-bold text-red-700"
          >
            <Trash2 className="h-4 w-4" /> Remove
          </button>
        </div>
      </div>
    </div>
  );
}

export default function GuestManagePage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading...</div>}>
      <GuestManageContent />
    </Suspense>
  );
}
