'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Lock, Plus, Shield, Trash2 } from 'lucide-react';
import { INITIAL_CATEGORIES, SUPPORTED_COUNTRIES } from '@/lib/data/categories';
import { ListingType, PreferredExchangeOption } from '@/lib/types';

export default function CreateListingPage() {
  const [isGuest, setIsGuest] = useState(true);
  const [division, setDivision] = useState<'community' | 'business'>('community');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics-technology');
  const [listingType, setListingType] = useState<ListingType>('physical_product');
  const [condition, setCondition] = useState('Good');
  const [countryCode, setCountryCode] = useState('NP');
  const [city, setCity] = useState('Kathmandu');
  const [openToOtherOffers, setOpenToOtherOffers] = useState(true);
  const [preferences, setPreferences] = useState<PreferredExchangeOption[]>([
    { slotNumber: 1, categorySlug: 'electronics-technology', targetTitle: '' },
  ]);

  // Guest-specific fields
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'email' | 'phone'>('email');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');

  // Property-specific declaration
  const isProperty = ['land', 'house', 'commercial_property', 'agricultural_asset'].includes(listingType);
  const [propertyLegalAck, setPropertyLegalAck] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    listingId: string;
    guestNotice?: string;
    managementLinkPreview?: string;
  } | null>(null);

  function addPreference() {
    if (preferences.length >= 3) return;
    const nextSlot = (preferences.length + 1) as 1 | 2 | 3;
    setPreferences([
      ...preferences,
      { slotNumber: nextSlot, categorySlug: 'electronics-technology', targetTitle: '' },
    ]);
  }

  function removePreference(idx: number) {
    if (preferences.length <= 1) return;
    const next = preferences
      .filter((_, i) => i !== idx)
      .map((p, i) => ({ ...p, slotNumber: (i + 1) as 1 | 2 | 3 }));
    setPreferences(next);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isProperty && !propertyLegalAck) {
      setError('Please acknowledge the property due-diligence and non-title-transfer notice.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isGuest,
          division,
          title,
          description,
          categorySlug,
          listingType,
          condition,
          countryCode,
          city,
          preferences: preferences.filter((p) => p.targetTitle.trim().length > 0),
          openToOtherOffers,
          ...(isGuest
            ? {
                contactEmail,
                contactPhone,
                preferredChannel,
                acceptedTerms,
                captchaToken: captchaToken || 'human-verified-demo',
              }
            : {
                ownerId: 'usr-aarav',
                ownerDisplayName: 'Aarav Shrestha',
              }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish listing');
      } else {
        setResult({
          listingId: data.listing.id,
          guestNotice: data.guestNotice,
          managementLinkPreview: data.managementLinkPreview,
        });
      }
    } catch {
      setError('Network error while publishing listing.');
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm space-y-4">
          <div className="flex items-center gap-2 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
            <h1 className="text-xl font-extrabold">Your EX Listing is Live!</h1>
          </div>
          <p className="text-sm text-slate-600">
            {result.guestNotice || 'Your listing is now discoverable in the cashless exchange feed.'}
          </p>
          {result.managementLinkPreview && (
            <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-900 ring-1 ring-amber-200 space-y-2">
              <p className="font-bold">Private Guest Management Link (Do not share publicly):</p>
              <Link
                href={result.managementLinkPreview}
                className="block break-all font-mono text-teal-800 underline"
              >
                {result.managementLinkPreview}
              </Link>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <Link
              href="/explore"
              className="rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-bold text-white"
            >
              View in Explore
            </Link>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setTitle('');
                setDescription('');
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700"
            >
              Create Another Listing
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">List Something to Exchange</h1>
          <p className="text-xs text-slate-600 sm:text-sm">
            No asking price. Specify up to 3 things you want in return.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setIsGuest(true)}
            className={`rounded-lg px-3 py-1.5 ${isGuest ? 'bg-teal-600 text-white' : 'text-slate-600'}`}
          >
            Guest (No Account)
          </button>
          <button
            type="button"
            onClick={() => setIsGuest(false)}
            className={`rounded-lg px-3 py-1.5 ${!isGuest ? 'bg-teal-600 text-white' : 'text-slate-600'}`}
          >
            Registered User
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        {error && (
          <div className="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-xs font-semibold text-red-700 ring-1 ring-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Exchange Division</label>
            <select
              value={division}
              onChange={(e) => setDivision(e.target.value as 'community' | 'business')}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="community">Community Exchange</option>
              <option value="business">Business Exchange (B2B)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Listing Type</label>
            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value as ListingType)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="physical_product">Physical Product</option>
              <option value="household_possession">Household Possession</option>
              <option value="professional_service">Professional Service</option>
              <option value="personal_skill">Personal Skill</option>
              <option value="business_service">Business Service</option>
              <option value="equipment">Equipment</option>
              <option value="land">Land (Property Workflow)</option>
              <option value="house">House (Property Workflow)</option>
              <option value="commercial_property">Commercial Property</option>
              <option value="agricultural_asset">Agricultural Asset</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">Listing Title *</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Canon EOS R50 Mirrorless Camera or 20h Graphic Design"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Main Category *</label>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {INITIAL_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nameEn}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">Condition (if applicable)</label>
            <input
              value={condition}
              onChange={(e) => setCondition(e.target.value)}
              placeholder="Like New / Good / Service"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700">Description *</label>
          <textarea
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe condition, specifications, or service scope. Never include a monetary price."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-slate-700">Country</label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {SUPPORTED_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700">City *</label>
            <input
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
        </div>

        {isProperty && (
          <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-200 space-y-2">
            <p className="text-xs font-bold text-amber-900">
              Property & High-Value Asset Due-Diligence Notice
            </p>
            <p className="text-xs text-amber-800">
              LOCK IN EXCHANGE does not perform legal title transfer or guarantee ownership. Both
              parties must use qualified legal professionals and official land-registration
              procedures.
            </p>
            <label className="flex items-center gap-2 text-xs font-semibold text-amber-950">
              <input
                type="checkbox"
                checked={propertyLegalAck}
                onChange={(e) => setPropertyLegalAck(e.target.checked)}
              />
              I declare ownership and acknowledge independent legal due-diligence is required.
            </label>
          </div>
        )}

        {/* 3 Preferred Exchange Options */}
        <div className="rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900">
                Preferred Exchange Options (Max 3)
              </h2>
              <p className="text-[11px] text-slate-500">
                Preferences are suggestions, not guaranteed acceptance conditions.
              </p>
            </div>
            {preferences.length < 3 && (
              <button
                type="button"
                onClick={addPreference}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-teal-700 ring-1 ring-slate-200"
              >
                <Plus className="h-3.5 w-3.5" /> Add Option
              </button>
            )}
          </div>

          {preferences.map((pref, idx) => (
            <div key={pref.slotNumber} className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white">
                {pref.slotNumber}
              </span>
              <input
                required={idx === 0}
                value={pref.targetTitle}
                onChange={(e) => {
                  const next = [...preferences];
                  next[idx].targetTitle = e.target.value;
                  setPreferences(next);
                }}
                placeholder={`Preferred exchange #${pref.slotNumber} (e.g., Mountain Bicycle)`}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              {preferences.length > 1 && (
                <button
                  type="button"
                  onClick={() => removePreference(idx)}
                  className="p-2 text-slate-400 hover:text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}

          <label className="flex items-center gap-2 pt-1 text-xs font-bold text-teal-800">
            <input
              type="checkbox"
              checked={openToOtherOffers}
              onChange={(e) => setOpenToOtherOffers(e.target.checked)}
            />
            OPEN TO OTHER OFFERS (Allow alternative exchange proposals)
          </label>
        </div>

        {/* Guest Contact & Privacy */}
        {isGuest && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-teal-800">
              <Lock className="h-4 w-4" />
              <h2 className="text-sm font-extrabold">Private Guest Contact & Recovery</h2>
            </div>
            <p className="text-[11px] text-slate-600">
              Your contact info stays private and is never shown publicly. Email is the active
              automated notification channel.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Email address"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="Phone number (optional)"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="font-semibold text-slate-700">Preferred channel:</span>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  checked={preferredChannel === 'email'}
                  onChange={() => setPreferredChannel('email')}
                />
                Email (Automated)
              </label>
              <label className="flex items-center gap-1">
                <input
                  type="radio"
                  checked={preferredChannel === 'phone'}
                  onChange={() => setPreferredChannel('phone')}
                />
                Phone
              </label>
            </div>
            <input
              value={captchaToken}
              onChange={(e) => setCaptchaToken(e.target.value)}
              placeholder="Bot check: Type LOCKINEX (or any 6+ chars)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
              />
              I accept the Terms of Service, Privacy Notice, and Guest Listing Terms.
            </label>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-teal-700 disabled:opacity-50"
        >
          <Shield className="h-4 w-4" />
          {submitting ? 'Publishing Exchange Listing...' : 'Publish Exchange Listing'}
        </button>
      </form>
    </div>
  );
}
