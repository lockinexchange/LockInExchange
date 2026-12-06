'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gift,
  ImagePlus,
  Lock,
  MapPin,
  Plus,
  Search,
  Share2,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { INITIAL_CATEGORIES, SUPPORTED_COUNTRIES } from '@/lib/data/categories';
import { BRAND } from '@/lib/brand/config';
import {
  GiveawayAllocationMethod,
  ListingIntention,
  ListingType,
  PreferredExchangeOption,
} from '@/lib/types';
import { useAuth } from '@/components/AuthContext';
import {
  clearListingDraft,
  loadListingDraft,
  saveListingDraft,
} from '@/lib/listings/draft';
import { trackEvent } from '@/lib/analytics/events';

interface UploadedPhoto {
  id: string;
  name: string;
  previewUrl: string;
  sizeBytes: number;
}

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export default function CreateListingPage() {
  const { user, openAuthModal } = useAuth();

  // Mode: 'guide' (interactive beginner-friendly steps) or 'direct' (full single-page form)
  const [mode, setMode] = useState<'guide' | 'direct'>('guide');
  // 0 = Intro, 1 = Exchange/GiveAway, 2 = Category, 3 = Details & Photos,
  // 4 = Preferences (Exchange only), 5 = Location, 6 = Review, 7 = Account/Guest & Publish
  const [step, setStep] = useState<number>(0);
  const [draftRestored, setDraftRestored] = useState(false);

  // Listing core fields (shared seamlessly between Guided and Direct modes)
  const [listingIntention, setListingIntention] = useState<ListingIntention>('EXCHANGE');
  const [giveawayAllocationMethod, setGiveawayAllocationMethod] =
    useState<GiveawayAllocationMethod>('owner_selects_recipient');
  const [collectionInstructions, setCollectionInstructions] = useState('');
  const [division, setDivision] = useState<'community' | 'business'>('community');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categorySlug, setCategorySlug] = useState('electronics-technology');
  const [categoryQuery, setCategoryQuery] = useState('');
  const [listingType, setListingType] = useState<ListingType>('physical_product');
  const [condition, setCondition] = useState('Good');
  const [countryCode, setCountryCode] = useState('NP');
  const [province, setProvince] = useState('Bagmati');
  const [city, setCity] = useState('Kathmandu');
  const [locality, setLocality] = useState('');
  const [openToOtherOffers, setOpenToOtherOffers] = useState(true);
  const [preferences, setPreferences] = useState<PreferredExchangeOption[]>([
    { slotNumber: 1, categorySlug: 'electronics-technology', targetTitle: '' },
  ]);

  // Multi-image upload preview state
  const [photos, setPhotos] = useState<UploadedPhoto[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);

  // Ownership choice: defaults to registered when signed in, guest otherwise
  const [publishAsGuest, setPublishAsGuest] = useState(true);
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [preferredChannel, setPreferredChannel] = useState<'email' | 'phone'>('email');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Property declaration
  const isProperty = ['land', 'house', 'commercial_property', 'agricultural_asset'].includes(
    listingType
  );
  const [propertyLegalAck, setPropertyLegalAck] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareCopied, setShareCopied] = useState(false);
  const [result, setResult] = useState<{
    listingId: string;
    guestNotice?: string;
    managementLinkPreview?: string;
  } | null>(null);

  // Restore saved draft on mount (survives refresh & OAuth redirects)
  useEffect(() => {
    const saved = loadListingDraft();
    if (saved && (saved.title || saved.description || saved.guideStep > 0)) {
      setListingIntention(saved.listingIntention);
      setGiveawayAllocationMethod(saved.giveawayAllocationMethod);
      setCollectionInstructions(saved.collectionInstructions);
      setDivision(saved.division);
      setTitle(saved.title);
      setDescription(saved.description);
      setCategorySlug(saved.categorySlug);
      setListingType(saved.listingType);
      setCondition(saved.condition);
      setCountryCode(saved.countryCode);
      setProvince(saved.province);
      setCity(saved.city);
      setLocality(saved.locality);
      setOpenToOtherOffers(saved.openToOtherOffers);
      if (saved.preferences.length > 0) setPreferences(saved.preferences);
      setStep(saved.guideStep);
      setDraftRestored(true);
      trackEvent('listing_draft_resumed', { guide_step: saved.guideStep });
    }
  }, []);

  // Automatically switch to registered mode when a real user signs in
  useEffect(() => {
    if (user) {
      setPublishAsGuest(false);
    }
  }, [user]);

  // Persist draft automatically as user edits (zero sensitive fields stored)
  useEffect(() => {
    if (result) return;
    if (!title && !description && step === 0) return;
    saveListingDraft({
      listingIntention,
      giveawayAllocationMethod,
      collectionInstructions,
      division,
      title,
      description,
      categorySlug,
      listingType,
      condition,
      countryCode,
      province,
      city,
      locality,
      openToOtherOffers,
      preferences,
      guideStep: step,
      updatedAt: new Date().toISOString(),
    });
  }, [
    listingIntention,
    giveawayAllocationMethod,
    collectionInstructions,
    division,
    title,
    description,
    categorySlug,
    listingType,
    condition,
    countryCode,
    province,
    city,
    locality,
    openToOtherOffers,
    preferences,
    step,
    result,
  ]);

  const filteredCategories = useMemo(() => {
    const q = categoryQuery.trim().toLowerCase();
    if (!q) return INITIAL_CATEGORIES;
    return INITIAL_CATEGORIES.filter(
      (c) =>
        c.nameEn.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.subcategories.some((s) => s.toLowerCase().includes(q))
    );
  }, [categoryQuery]);

  const selectedCategory = useMemo(
    () => INITIAL_CATEGORIES.find((c) => c.slug === categorySlug) || INITIAL_CATEGORIES[0],
    [categorySlug]
  );

  function goToStep(nextStep: number) {
    // Skip Step 4 (Exchange Preferences) automatically for GIVE_AWAY listings
    let resolved = nextStep;
    if (listingIntention === 'GIVE_AWAY' && resolved === 4) {
      resolved = nextStep > step ? 5 : 3;
    }
    setError(null);
    setStep(resolved);
    trackEvent('listing_guide_step_view', {
      guide_step: resolved,
      listing_type: listingIntention,
    });
  }

  function handleSkipGuide() {
    setMode('direct');
    trackEvent('listing_guide_skipped', {
      guide_step: step,
      listing_type: listingIntention,
    });
  }

  function handleClearDraft() {
    clearListingDraft();
    setDraftRestored(false);
    setTitle('');
    setDescription('');
    setStep(0);
    setPhotos([]);
  }

  function handlePhotoFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setPhotoError(null);
    const nextPhotos: UploadedPhoto[] = [...photos];

    for (const file of Array.from(files)) {
      if (nextPhotos.length >= 5) {
        setPhotoError('You can attach up to 5 photos per listing.');
        break;
      }
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setPhotoError(`"${file.name}" skipped — only JPEG, PNG, and WebP images are supported.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotoError(`"${file.name}" skipped — images must be under 5 MB.`);
        continue;
      }
      nextPhotos.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
        sizeBytes: file.size,
      });
    }

    setPhotos(nextPhotos);
    trackEvent('listing_media_uploaded', {
      listing_type: listingIntention,
      listing_category: categorySlug,
    });
  }

  function movePhoto(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    const copy = [...photos];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setPhotos(copy);
  }

  function removePhoto(id: string) {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  }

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

  async function publishListing(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setError(null);

    if (!title.trim() || title.trim().length < 3) {
      setError('Please enter a clear listing title (at least 3 characters).');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      setError('Please add a brief description (at least 10 characters).');
      return;
    }
    if (!city.trim()) {
      setError('Please enter your city or municipality.');
      return;
    }
    if (isProperty && !propertyLegalAck) {
      setError('Please acknowledge the property due-diligence and non-title-transfer notice.');
      return;
    }

    const effectiveGuest = !user || publishAsGuest;
    if (effectiveGuest) {
      if (!contactEmail.trim() && !contactPhone.trim()) {
        setError('Please provide an email address or phone number so you can manage your listing.');
        return;
      }
      if (!acceptedTerms) {
        setError('Please agree to the zero-cash community rules and Terms of Service.');
        return;
      }
    }

    setSubmitting(true);
    trackEvent('listing_publication_started', {
      listing_type: listingIntention,
      listing_category: categorySlug,
      user_state: effectiveGuest ? 'guest' : 'authenticated',
    });

    try {
      const publicLocation = [locality.trim(), city.trim(), province.trim()]
        .filter(Boolean)
        .join(', ');

      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isGuest: effectiveGuest,
          division,
          listingIntention,
          ...(listingIntention === 'GIVE_AWAY'
            ? { giveawayAllocationMethod, collectionInstructions }
            : {}),
          title: title.trim(),
          description: description.trim(),
          categorySlug,
          listingType,
          condition,
          countryCode,
          city: publicLocation || city.trim(),
          preferences:
            listingIntention === 'EXCHANGE'
              ? preferences.filter((p) => p.targetTitle.trim().length > 0)
              : [],
          openToOtherOffers: listingIntention === 'EXCHANGE' ? openToOtherOffers : false,
          ...(effectiveGuest
            ? {
                contactEmail: contactEmail.trim(),
                contactPhone: contactPhone.trim(),
                preferredChannel,
                acceptedTerms,
                captchaToken: 'human-verified-client',
              }
            : {
                ownerId: user.id,
                ownerDisplayName: user.displayName,
              }),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not publish listing. Please review your details.');
        trackEvent('listing_publication_failed', {
          listing_type: listingIntention,
          user_state: effectiveGuest ? 'guest' : 'authenticated',
        });
      } else {
        clearListingDraft();
        setDraftRestored(false);
        setResult({
          listingId: data.listing.id,
          guestNotice: data.guestNotice,
          managementLinkPreview: data.managementLinkPreview,
        });
        trackEvent('listing_publication_completed', {
          listing_type: listingIntention,
          listing_category: categorySlug,
          user_state: effectiveGuest ? 'guest' : 'authenticated',
        });
        if (effectiveGuest) {
          trackEvent('guest_listing_created', {
            listing_type: listingIntention,
            listing_category: categorySlug,
          });
        }
      }
    } catch {
      setError('Network error while publishing your listing. Your draft is safely preserved.');
      trackEvent('listing_publication_failed', { listing_type: listingIntention });
    } finally {
      setSubmitting(false);
    }
  }

  // ==================== GENUINE SUCCESS SCREEN (STEP 8) ====================
  if (result) {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/listings/${result.listingId}`
        : `${BRAND.url}/listings/${result.listingId}`;

    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm space-y-6 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-extrabold text-[#0B1120] sm:text-3xl">
              Your listing is live!
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Your next exchange could start here. Thank you for putting something useful back into
              circulation.
            </p>
          </div>

          {result.guestNotice && (
            <div className="rounded-2xl bg-amber-50 p-4 text-left text-xs text-amber-950 ring-1 ring-amber-200 space-y-2">
              <p className="font-bold">{result.guestNotice}</p>
              {result.managementLinkPreview && (
                <div className="rounded-xl bg-white p-3 ring-1 ring-amber-200">
                  <p className="text-[11px] font-bold text-slate-600">
                    Your Private Guest Management Link (save this safely):
                  </p>
                  <Link
                    href={result.managementLinkPreview}
                    className="mt-1 block break-all font-mono text-[11px] font-bold text-teal-700 underline"
                  >
                    {result.managementLinkPreview}
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={`/listings/${result.listingId}`}
              className="rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
            >
              View Listing
            </Link>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(shareUrl);
                setShareCopied(true);
                trackEvent('listing_shared', { listing_type: listingIntention });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5" />
              {shareCopied ? 'Link Copied!' : 'Share Listing'}
            </button>
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setTitle('');
                setDescription('');
                setPhotos([]);
                setStep(1);
                setShareCopied(false);
              }}
              className="rounded-xl bg-[#FF5733] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#E64622]"
            >
              Create Another Listing
            </button>
            <Link
              href="/nearby"
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-bold text-teal-800 ring-1 ring-teal-200 hover:bg-teal-100"
            >
              <Compass className="h-3.5 w-3.5" /> Explore Nearby Exchanges
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalSteps = listingIntention === 'GIVE_AWAY' ? 6 : 7;
  const displayStepNum =
    step === 0
      ? 0
      : listingIntention === 'GIVE_AWAY' && step > 4
        ? step - 1
        : step;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      {/* Top Bar: Mode Toggle + Draft Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-teal-800">
            <Sparkles className="h-3 w-3" /> 100% Cashless · Zero Asking Prices
          </span>
          <h1 className="font-display mt-2 text-2xl font-extrabold text-[#0B1120] sm:text-3xl">
            {mode === 'guide' ? 'Guided Listing Creator' : 'Create a Listing'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          {mode === 'guide' ? (
            <button
              type="button"
              onClick={handleSkipGuide}
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Skip Guide → Full Form
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('guide');
                setStep(step === 0 ? 1 : step);
              }}
              className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100"
            >
              ← Use Guided Steps
            </button>
          )}
        </div>
      </div>

      {draftRestored && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-teal-50 px-4 py-3 text-xs text-teal-900 ring-1 ring-teal-200">
          <span className="font-semibold">
            Welcome back! We restored your saved listing progress.
          </span>
          <button
            type="button"
            onClick={handleClearDraft}
            className="font-bold text-teal-800 underline hover:text-red-700"
          >
            Start Fresh
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-2xl bg-red-50 p-4 text-xs font-bold text-red-800 ring-1 ring-red-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ==================== INTERACTIVE GUIDED MODE ==================== */}
      {mode === 'guide' && (
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 space-y-6">
          {/* Progress Bar */}
          {step > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                <span>
                  Step {displayStepNum} of {totalSteps}
                </span>
                <span>{listingIntention === 'GIVE_AWAY' ? 'GIVE AWAY' : 'EXCHANGE'}</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#FF5733] transition-all duration-300"
                  style={{ width: `${Math.round((displayStepNum / totalSteps) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* INTRO SCREEN */}
          {step === 0 && (
            <div className="py-6 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-[#FF5733] ring-1 ring-orange-200">
                <ArrowLeftRight className="h-7 w-7" />
              </div>
              <div className="mx-auto max-w-xl space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-[#0B1120] sm:text-3xl">
                  Let&apos;s put something useful back into circulation!
                </h2>
                <p className="text-sm leading-relaxed text-slate-600">
                  Have something you no longer need? Someone else may be looking for exactly that.
                  You can <strong>Exchange</strong> it for something you need or{' '}
                  <strong>Give It Away</strong> freely — no cash, no fees, and no account required
                  to start.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('listing_guide_started', {
                      user_state: user ? 'authenticated' : 'visitor',
                    });
                    goToStep(1);
                  }}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF5733] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#E64622]"
                >
                  Let&apos;s Get Started <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleSkipGuide}
                  className="rounded-2xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
                >
                  Skip Guide
                </button>
              </div>
            </div>
          )}

          {/* STEP 1 — EXCHANGE vs GIVE AWAY */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  What would you like to do with your item or service?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Choose the option that fits best. You can switch anytime before publishing.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => {
                    setListingIntention('EXCHANGE');
                    trackEvent('listing_type_selected', { listing_type: 'EXCHANGE' });
                    goToStep(2);
                  }}
                  className={`flex flex-col items-start rounded-2xl border-2 p-6 text-left transition ${
                    listingIntention === 'EXCHANGE'
                      ? 'border-[#0B1120] bg-slate-50 shadow-sm'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B1120] text-[#FF5733]">
                    <ArrowLeftRight className="h-5 w-5" />
                  </span>
                  <span className="mt-4 rounded-full bg-orange-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-orange-800">
                    Option A · Barter &amp; Swap
                  </span>
                  <h3 className="font-display mt-2 text-lg font-extrabold text-[#0B1120]">
                    EXCHANGE
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    I have something and would like something useful in return.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#FF5733]">
                    Create an Exchange Listing <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setListingIntention('GIVE_AWAY');
                    trackEvent('listing_type_selected', { listing_type: 'GIVE_AWAY' });
                    goToStep(2);
                  }}
                  className={`flex flex-col items-start rounded-2xl border-2 p-6 text-left transition ${
                    listingIntention === 'GIVE_AWAY'
                      ? 'border-[#0D9488] bg-teal-50/50 shadow-sm'
                      : 'border-slate-200 hover:border-teal-300'
                  }`}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0D9488] text-white">
                    <Gift className="h-5 w-5" />
                  </span>
                  <span className="mt-4 rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-teal-800">
                    Option B · Generosity &amp; Reuse
                  </span>
                  <h3 className="font-display mt-2 text-lg font-extrabold text-[#0B1120]">
                    GIVE AWAY
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    I want to offer something useful without expecting anything in return.
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#0D9488]">
                    Create a Give Away Listing <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 2 — CATEGORY SELECTION */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  What do you want to list?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Search or tap the category that best matches your item or skill.
                </p>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={categoryQuery}
                  onChange={(e) => setCategoryQuery(e.target.value)}
                  placeholder="Search categories (e.g. Electronics, Books, Services, Furniture…)"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-xs focus:border-[#0B1120] focus:outline-none"
                />
              </div>

              <div className="grid max-h-[340px] gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {filteredCategories.map((cat) => {
                  const selected = cat.slug === categorySlug;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => {
                        setCategorySlug(cat.slug);
                        trackEvent('listing_category_selected', {
                          listing_category: cat.slug,
                          listing_type: listingIntention,
                        });
                        goToStep(3);
                      }}
                      className={`rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? 'border-[#0B1120] bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-teal-400 hover:bg-teal-50/40'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{cat.nameEn}</p>
                      <p
                        className={`mt-0.5 text-[11px] ${
                          selected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {cat.subcategories.slice(0, 3).join(' · ')}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(1)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 3 — DETAILS & MULTI-PHOTO UPLOAD */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  Tell us about it
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Clear titles and honest descriptions help your listing find the right match fast.
                </p>
              </div>

              <label className="block text-xs font-bold text-slate-700">
                Listing Title *
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder='e.g. "Football boots — Size 8"'
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700">
                Description *
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder='e.g. "Good condition, used for one season. Looking to exchange for a pair of running shoes." (Do not include private phone numbers or home addresses.)'
                  className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs font-normal focus:border-[#0B1120] focus:outline-none"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-xs font-bold text-slate-700">
                  Condition
                  <select
                    value={condition}
                    onChange={(e) => setCondition(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                  >
                    <option value="New">New</option>
                    <option value="Like New">Like New</option>
                    <option value="Very Good">Very Good</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Service / Skill">Service / Skill</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-700">
                  Item / Asset Type
                  <select
                    value={listingType}
                    onChange={(e) => setListingType(e.target.value as ListingType)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                  >
                    <option value="physical_product">Physical Item / Product</option>
                    <option value="service">Service / Skill</option>
                    <option value="business_inventory">Business Surplus Inventory</option>
                    <option value="land">Land</option>
                    <option value="house">House</option>
                    <option value="commercial_property">Commercial Property</option>
                    <option value="agricultural_asset">Agricultural Asset</option>
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-700">
                  Listing Division
                  <select
                    value={division}
                    onChange={(e) => setDivision(e.target.value as 'community' | 'business')}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
                  >
                    <option value="community">Community Exchange</option>
                    <option value="business">Business Exchange</option>
                  </select>
                </label>
              </div>

              {/* Multi-Photo Upload with Preview, Remove & Reorder */}
              <div className="space-y-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Photos (Optional · Up to 5 JPEG/PNG/WebP images, max 5 MB each)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Never upload private IDs or sensitive documents as public photos.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1120] px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800">
                    <ImagePlus className="h-3.5 w-3.5" /> Add Photos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      className="hidden"
                      onChange={(e) => handlePhotoFiles(e.target.files)}
                    />
                  </label>
                </div>

                {photoError && (
                  <p className="text-[11px] font-bold text-red-700">{photoError}</p>
                )}

                {photos.length > 0 && (
                  <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-5">
                    {photos.map((ph, idx) => (
                      <div
                        key={ph.id}
                        className="relative overflow-hidden rounded-xl border border-slate-200 bg-white"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ph.previewUrl}
                          alt={ph.name}
                          className="h-24 w-full object-cover"
                        />
                        <div className="flex items-center justify-between bg-white px-1.5 py-1">
                          <div className="flex gap-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => movePhoto(idx, -1)}
                              aria-label="Move photo left"
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ChevronLeft className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === photos.length - 1}
                              onClick={() => movePhoto(idx, 1)}
                              aria-label="Move photo right"
                              className="rounded p-0.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                            >
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => removePhoto(ph.id)}
                            aria-label="Remove photo"
                            className="rounded p-0.5 text-red-600 hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {listingIntention === 'GIVE_AWAY' && (
                <div className="grid gap-3 sm:grid-cols-2 rounded-2xl bg-teal-50/70 p-4 ring-1 ring-teal-200">
                  <label className="text-xs font-bold text-teal-950">
                    How should recipients be chosen?
                    <select
                      value={giveawayAllocationMethod}
                      onChange={(e) =>
                        setGiveawayAllocationMethod(e.target.value as GiveawayAllocationMethod)
                      }
                      className="mt-1 w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-normal"
                    >
                      <option value="owner_selects_recipient">I will review &amp; choose a recipient</option>
                      <option value="first_confirmed">First confirmed request</option>
                    </select>
                  </label>
                  <label className="text-xs font-bold text-teal-950">
                    General Pickup / Collection Note
                    <input
                      value={collectionInstructions}
                      onChange={(e) => setCollectionInstructions(e.target.value)}
                      placeholder="e.g. Weekend daytime handover in public area"
                      className="mt-1 w-full rounded-xl border border-teal-200 bg-white px-3 py-2 text-xs font-normal"
                    />
                  </label>
                </div>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(2)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!title.trim() || description.trim().length < 10) {
                      setError('Please enter a title and a description (at least 10 characters).');
                      return;
                    }
                    trackEvent('listing_details_completed', {
                      listing_type: listingIntention,
                      listing_category: categorySlug,
                    });
                    goToStep(4);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 4 — EXCHANGE PREFERENCES (EXCHANGE ONLY) */}
          {step === 4 && listingIntention === 'EXCHANGE' && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  What would you like in exchange?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  These are your preferences, not a guarantee that someone will offer exactly what
                  you want. You can add up to 3 preferences or leave them blank to stay open.
                </p>
              </div>

              <div className="space-y-3">
                {preferences.map((pref, idx) => (
                  <div
                    key={pref.slotNumber}
                    className="grid gap-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-12"
                  >
                    <select
                      value={pref.categorySlug}
                      onChange={(e) => {
                        const copy = [...preferences];
                        copy[idx] = { ...copy[idx], categorySlug: e.target.value };
                        setPreferences(copy);
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-5"
                    >
                      {INITIAL_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.nameEn}
                        </option>
                      ))}
                    </select>
                    <input
                      value={pref.targetTitle}
                      onChange={(e) => {
                        const copy = [...preferences];
                        copy[idx] = { ...copy[idx], targetTitle: e.target.value };
                        setPreferences(copy);
                      }}
                      placeholder={`Preference #${idx + 1} (e.g. Running shoes, Acoustic guitar)`}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs sm:col-span-6"
                    />
                    {preferences.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removePreference(idx)}
                        aria-label="Remove preference"
                        className="flex items-center justify-center rounded-xl text-red-600 hover:bg-red-50 sm:col-span-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}

                {preferences.length < 3 && (
                  <button
                    type="button"
                    onClick={addPreference}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#0D9488] hover:underline"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add another preference (up to 3)
                  </button>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={openToOtherOffers}
                  onChange={(e) => setOpenToOtherOffers(e.target.checked)}
                />
                I am open to other interesting non-cash exchange offers too
              </label>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('exchange_preferences_selected', { listing_type: 'EXCHANGE' });
                    goToStep(5);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 5 — LOCATION */}
          {step === 5 && (
            <div className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  Where is it located?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  We only show your general area publicly for nearby discovery. Never share your
                  exact home address publicly.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-700">
                  Country *
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-normal"
                  >
                    {SUPPORTED_COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs font-bold text-slate-700">
                  Province / State
                  <input
                    value={province}
                    onChange={(e) => setProvince(e.target.value)}
                    placeholder="e.g. Bagmati"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-bold text-slate-700">
                  Municipality / City *
                  <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Kathmandu"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-normal"
                  />
                </label>
                <label className="text-xs font-bold text-slate-700">
                  General Locality / Area (Optional)
                  <input
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Patan, Baneshwor (no exact house number)"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-normal"
                  />
                </label>
              </div>

              {isProperty && (
                <label className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-950 ring-1 ring-amber-200">
                  <input
                    type="checkbox"
                    checked={propertyLegalAck}
                    onChange={(e) => setPropertyLegalAck(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I understand Babbal Exchange does not perform legal property title transfer; all
                    property due diligence is handled independently between parties.
                  </span>
                </label>
              )}

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(4)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!city.trim()) {
                      setError('Please enter your city or municipality.');
                      return;
                    }
                    trackEvent('listing_location_completed', { listing_type: listingIntention });
                    goToStep(6);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#0B1120] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-slate-800"
                >
                  Review Listing <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 6 — REVIEW LISTING */}
          {step === 6 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  Your listing is almost ready!
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Double-check your public preview below. Private contact details and exact home
                  addresses are never shown publicly.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-extrabold uppercase ${
                      listingIntention === 'GIVE_AWAY'
                        ? 'bg-teal-100 text-teal-800'
                        : 'bg-orange-100 text-orange-800'
                    }`}
                  >
                    {listingIntention === 'GIVE_AWAY' ? 'GIVE AWAY · FREE' : 'EXCHANGE · ZERO CASH'}
                  </span>
                  <span className="text-xs font-semibold text-slate-500">
                    {selectedCategory?.nameEn} · {condition}
                  </span>
                </div>

                {photos.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {photos.map((ph) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={ph.id}
                        src={ph.previewUrl}
                        alt={ph.name}
                        className="h-24 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                      />
                    ))}
                  </div>
                )}

                <h3 className="font-display text-lg font-extrabold text-[#0B1120]">{title}</h3>
                <p className="text-xs leading-relaxed text-slate-700">{description}</p>

                <p className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-[#FF5733]" />
                  {[locality, city, province, countryCode].filter(Boolean).join(', ')}
                </p>

                {listingIntention === 'EXCHANGE' && (
                  <div className="border-t border-slate-200 pt-2.5 text-xs">
                    <p className="font-bold text-slate-700">Looking for in return:</p>
                    <p className="mt-0.5 text-slate-600">
                      {preferences
                        .map((p) => p.targetTitle.trim())
                        .filter(Boolean)
                        .join(' · ') || 'Open to suitable non-cash offers'}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => goToStep(3)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Edit Details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    trackEvent('listing_preview_viewed', { listing_type: listingIntention });
                    goToStep(7);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#FF5733] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#E64622]"
                >
                  Choose Account or Guest <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* STEP 7 — ACCOUNT OR GUEST CHOICE + PUBLISH */}
          {step === 7 && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#0B1120]">
                  How would you like to publish?
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Publish with an account to manage all listings in one place, or publish right away
                  as a guest.
                </p>
              </div>

              {user ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                  <div className="flex items-center gap-2 font-extrabold text-emerald-900">
                    <UserCheck className="h-4 w-4" />
                    Signed in as {user.displayName} ({user.email})
                  </div>
                  <p className="mt-1 text-emerald-800">
                    This listing will be linked to your account so you can track offers, messages,
                    and eligible ExP in one place.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {/* Option A: Create Account / Sign In */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <span className="rounded-full bg-[#0B1120] px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Option A · Recommended
                    </span>
                    <h3 className="font-display text-sm font-extrabold text-[#0B1120]">
                      Create a Free Account or Sign In
                    </h3>
                    <ul className="space-y-1 text-[11px] text-slate-600">
                      <li>• Manage all listings &amp; offers in one place</li>
                      <li>• Build your exchange history &amp; earn ExP</li>
                      <li>• Your draft is safely preserved during sign-in</li>
                    </ul>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal({
                            mode: 'signup',
                            reasonTitle: 'Create your free Babbal account',
                            reasonText:
                              'Your listing draft is saved and will be ready to publish immediately after sign-in.',
                            redirectTo: '/list',
                          })
                        }
                        className="rounded-xl bg-[#0B1120] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-slate-800"
                      >
                        Create Account
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openAuthModal({
                            mode: 'signin',
                            reasonTitle: 'Sign in to publish your listing',
                            reasonText: 'Your listing draft will be preserved.',
                            redirectTo: '/list',
                          })
                        }
                        className="rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50"
                      >
                        Sign In
                      </button>
                    </div>
                  </div>

                  {/* Option B: Continue as Guest */}
                  <div className="rounded-2xl border-2 border-[#0D9488] bg-white p-4 space-y-3">
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-800">
                      Option B · No Account Needed
                    </span>
                    <h3 className="font-display text-sm font-extrabold text-[#0B1120]">
                      Continue as Guest
                    </h3>
                    <p className="text-[11px] text-slate-600">
                      Provide an email or phone number to receive your private management link.
                      Contact details stay private by default.
                    </p>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="Private email address"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="Private phone number (optional if email provided)"
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                    />
                    <label className="flex items-start gap-2 text-[11px] text-slate-600">
                      <input
                        type="checkbox"
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I agree to the{' '}
                        <Link href="/legal" className="font-bold text-teal-700 underline">
                          Terms &amp; Zero-Cash Rules
                        </Link>
                        .
                      </span>
                    </label>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => goToStep(6)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-slate-900"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back to Preview
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => publishListing()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#FF5733] px-6 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-[#E64622] disabled:opacity-50"
                >
                  <Shield className="h-4 w-4" />
                  {submitting ? 'Publishing…' : 'Publish My Listing'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== DIRECT FULL LISTING FORM (SKIP GUIDE) ==================== */}
      {mode === 'direct' && (
        <form
          onSubmit={publishListing}
          className="space-y-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
        >
          {/* Intention Switcher */}
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setListingIntention('EXCHANGE')}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left ${
                listingIntention === 'EXCHANGE'
                  ? 'border-[#0B1120] bg-slate-50'
                  : 'border-slate-200'
              }`}
            >
              <ArrowLeftRight className="h-5 w-5 text-[#FF5733]" />
              <div>
                <p className="text-xs font-extrabold text-[#0B1120]">EXCHANGE</p>
                <p className="text-[11px] text-slate-600">Swap for something you need</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setListingIntention('GIVE_AWAY')}
              className={`flex items-center gap-3 rounded-2xl border-2 p-4 text-left ${
                listingIntention === 'GIVE_AWAY'
                  ? 'border-[#0D9488] bg-teal-50/50'
                  : 'border-slate-200'
              }`}
            >
              <Gift className="h-5 w-5 text-[#0D9488]" />
              <div>
                <p className="text-xs font-extrabold text-[#0B1120]">GIVE AWAY</p>
                <p className="text-[11px] text-slate-600">Offer freely without expecting a return</p>
              </div>
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-700 sm:col-span-2">
              Listing Title *
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='e.g. "Football boots — Size 8"'
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700 sm:col-span-2">
              Description *
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe condition, usage, and any helpful details…"
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-xs font-normal"
              />
            </label>
            <label className="text-xs font-bold text-slate-700">
              Category *
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              >
                {INITIAL_CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.nameEn}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-700">
              Condition
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              >
                <option value="New">New</option>
                <option value="Like New">Like New</option>
                <option value="Very Good">Very Good</option>
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Service / Skill">Service / Skill</option>
              </select>
            </label>
            <label className="text-xs font-bold text-slate-700">
              Country *
              <select
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              >
                {SUPPORTED_COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-bold text-slate-700">
              City / Municipality *
              <input
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Kathmandu"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-normal"
              />
            </label>
          </div>

          {!user && (
            <div className="space-y-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0B1120]">
                  <Lock className="h-3.5 w-3.5 text-[#0D9488]" /> Guest Contact Details (Kept Private)
                </p>
                <button
                  type="button"
                  onClick={() => openAuthModal({ mode: 'signin', redirectTo: '/list' })}
                  className="text-xs font-bold text-[#FF5733] hover:underline"
                >
                  Or Sign In instead →
                </button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="Private email address"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="Private phone number"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I agree to the{' '}
                  <Link href="/legal" className="font-bold text-teal-700 underline">
                    Terms of Service
                  </Link>{' '}
                  and confirm this listing has zero cash or price requirements.
                </span>
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-2xl bg-[#FF5733] px-6 py-3 text-sm font-extrabold text-white hover:bg-[#E64622] disabled:opacity-50"
            >
              {submitting ? 'Publishing…' : 'Publish My Listing'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
