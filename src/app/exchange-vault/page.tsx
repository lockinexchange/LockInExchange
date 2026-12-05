'use client';

import { useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  QrCode,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { VaultSubmission } from '@/lib/vault/state-machine';

export default function ExchangeVaultPage() {
  const [publicItems, setPublicItems] = useState<VaultSubmission[]>([]);
  const [title, setTitle] = useState('');
  const [inventoryStream, setInventoryStream] = useState<'exchange_inventory' | 'giving_inventory'>('exchange_inventory');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics-technology');
  const [condition, setCondition] = useState('Very Good');
  const [city, setCity] = useState('Kathmandu');
  const [reason, setReason] = useState('');
  const [ownershipDeclared, setOwnershipDeclared] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadPublicVault() {
    const res = await fetch('/api/vault?scope=public');
    const data = await res.json();
    setPublicItems(data.items || []);
  }

  useEffect(() => {
    loadPublicVault();
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/vault', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          inventoryStream,
          description,
          categorySlug,
          condition,
          city,
          reasonForSubmission: reason,
          ownershipDeclared,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Submission failed');
      } else {
        setNotice(
          `Request submitted (${data.submission.submissionRef}). ${data.notice}`
        );
        setTitle('');
        setDescription('');
        setReason('');
        setOwnershipDeclared(false);
      }
    } catch {
      setError('Network error submitting to Exchange Vault.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-12">
      {/* Hero */}
      <section className="rounded-3xl bg-slate-900 p-8 text-white sm:p-12">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
          <Archive className="h-3.5 w-3.5" /> The Exchange Vault
        </span>
        <h1 className="font-display mt-3 text-3xl font-extrabold sm:text-4xl">
          Your Item Deserves Another Opportunity.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
          Some exchanges need the right place and the right moment. If your item has not found a
          match online, request to submit it to the Exchange Vault so it can be displayed at
          upcoming physical <strong>EX Changeable</strong> events after review and physical intake.
        </p>
      </section>

      {/* 4-Stage Custody Clarity */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {[
          {
            step: '1. Submit Request',
            desc: 'Share photos, condition, and ownership declaration. Submission is a request—not automatic acceptance.',
          },
          {
            step: '2. Platform Review',
            desc: 'Vault staff review eligibility, safety, and event suitability before issuing drop-off instructions.',
          },
          {
            step: '3. Physical Intake & QR Tag',
            desc: 'Staff inspect the item in person, assign a unique Inventory ID & QR code, and mark it "Received in Exchange Vault".',
          },
          {
            step: '4. Event Display, Swap or Return',
            desc: 'Allocated to an EX Changeable event. You retain ownership until a valid exchange or agreed return occurs.',
          },
        ].map((s) => (
          <div key={s.step} className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-extrabold text-teal-800">{s.step}</h2>
            <p className="mt-1.5 leading-relaxed text-slate-600">{s.desc}</p>
          </div>
        ))}
      </section>

      {/* Submission Form + Eligible / Prohibited Info */}
      <section className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4 lg:col-span-7"
        >
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-teal-600" />
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Submit an Item to the Exchange Vault
            </h2>
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 p-3 text-xs font-bold text-red-700 ring-1 ring-red-200">
              {error}
            </div>
          )}
          {notice && (
            <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700">Vault Inventory Stream</label>
            <div className="mt-1 grid grid-cols-2 gap-2 text-xs font-bold">
              <button
                type="button"
                onClick={() => setInventoryStream('exchange_inventory')}
                className={`rounded-xl border py-2 ${
                  inventoryStream === 'exchange_inventory'
                    ? 'border-[#0B1120] bg-[#0B1120] text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Exchange Inventory
              </button>
              <button
                type="button"
                onClick={() => setInventoryStream('giving_inventory')}
                className={`rounded-xl border py-2 ${
                  inventoryStream === 'giving_inventory'
                    ? 'border-[#0D9488] bg-[#0D9488] text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                Giving Inventory (Free)
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Item Title *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Canon DSLR Tripod + Camera Bag"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-700">Category</label>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {INITIAL_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">Condition</label>
              <input
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700">City *</label>
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Item Description & Accessories *</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe working condition, included accessories, and handling notes. Never include a monetary price."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700">Reason for Vault Submission</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., No online match yet; prefer physical EX Changeable display"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-950 ring-1 ring-amber-200">
            <input
              type="checkbox"
              required
              checked={ownershipDeclared}
              onChange={(e) => setOwnershipDeclared(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              I declare legal ownership of this item and understand that online submission is a
              review request only—physical custody begins only after authorized intake inspection.
            </span>
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-teal-600 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-teal-700 disabled:opacity-50"
          >
            {submitting ? 'Submitting Request...' : 'Submit to the Exchange Vault'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-5 text-xs">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
            <h3 className="text-sm font-extrabold text-slate-900">Eligible Vault Categories</h3>
            <p className="text-slate-600">
              Working electronics, books, sports equipment, clean household goods, musical
              instruments, toys, clothing, tools, and approved small furniture.
            </p>
          </div>
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 space-y-2">
            <div className="flex items-center gap-2 text-red-800">
              <ShieldAlert className="h-4 w-4" />
              <h3 className="text-sm font-extrabold">Prohibited Items & Custody Terms</h3>
            </div>
            <p className="text-red-900">
              Illegal, hazardous, perishable, stolen, or counterfeit items are strictly prohibited.
              The platform does not claim ownership of stored items; owners retain ownership until
              an authorized exchange or return takes place.
            </p>
          </div>
        </div>
      </section>

      {/* Public Vault Items Allocated to Upcoming Events */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Verified Vault Items Scheduled for EX Changeable Events
          </h2>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700">
            <QrCode className="h-4 w-4" /> Physically Received & QR Tracked
          </span>
        </div>

        {publicItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
            <Archive className="mx-auto h-8 w-8 text-teal-700" />
            <h3 className="font-display mt-3 text-base font-extrabold text-slate-900">
              No Physically Received Vault Items Scheduled Yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-slate-600">
              We never display placeholder or unverified items here. Items appear in the public
              Exchange Vault showcase only after an owner submits a genuine request above, our team
              completes physical inspection and QR tagging, and the item is allocated to an upcoming{' '}
              <strong>EX Changeable</strong> event.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {publicItems.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-800">
                    {item.status === 'allocated_to_event' ? 'Allocated to Event' : 'Received in Vault'}
                  </span>
                  <span className="font-mono font-bold text-slate-500">{item.inventoryId}</span>
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600">{item.description}</p>
                {item.allocatedEventTitle && (
                  <p className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                    <Sparkles className="h-3 w-3" /> {item.allocatedEventTitle}
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
