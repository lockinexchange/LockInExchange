import { GiveawayAllocationMethod, ListingIntention, ListingType, PreferredExchangeOption } from '@/lib/types';

export const LISTING_DRAFT_STORAGE_KEY = 'babbal_listing_draft_v1';

/**
 * Privacy-conscious temporary listing draft stored locally for uninterrupted multi-step
 * and OAuth redirect continuity. NEVER stores passwords, OAuth tokens, or guest secrets.
 */
export interface ListingDraftState {
  listingIntention: ListingIntention;
  giveawayAllocationMethod: GiveawayAllocationMethod;
  collectionInstructions: string;
  division: 'community' | 'business';
  title: string;
  description: string;
  categorySlug: string;
  listingType: ListingType;
  condition: string;
  countryCode: string;
  province: string;
  city: string;
  locality: string;
  openToOtherOffers: boolean;
  preferences: PreferredExchangeOption[];
  guideStep: number;
  updatedAt: string;
}

export function sanitizeDraftForStorage(draft: ListingDraftState): ListingDraftState {
  return {
    listingIntention: draft.listingIntention === 'GIVE_AWAY' ? 'GIVE_AWAY' : 'EXCHANGE',
    giveawayAllocationMethod: draft.giveawayAllocationMethod || 'owner_selects_recipient',
    collectionInstructions: (draft.collectionInstructions || '').slice(0, 500),
    division: draft.division === 'business' ? 'business' : 'community',
    title: (draft.title || '').slice(0, 140),
    description: (draft.description || '').slice(0, 2000),
    categorySlug: draft.categorySlug || 'electronics-technology',
    listingType: draft.listingType || 'physical_product',
    condition: draft.condition || 'Good',
    countryCode: draft.countryCode || 'NP',
    province: (draft.province || '').slice(0, 80),
    city: (draft.city || '').slice(0, 80),
    locality: (draft.locality || '').slice(0, 80),
    openToOtherOffers: Boolean(draft.openToOtherOffers),
    preferences: Array.isArray(draft.preferences) ? draft.preferences.slice(0, 3) : [],
    guideStep: Math.max(0, Math.min(7, Number(draft.guideStep) || 0)),
    updatedAt: new Date().toISOString(),
  };
}

export function loadListingDraft(): ListingDraftState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LISTING_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ListingDraftState;
    if (!parsed || typeof parsed !== 'object') return null;
    return sanitizeDraftForStorage(parsed);
  } catch {
    return null;
  }
}

export function saveListingDraft(draft: ListingDraftState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LISTING_DRAFT_STORAGE_KEY,
      JSON.stringify(sanitizeDraftForStorage(draft))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearListingDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LISTING_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
