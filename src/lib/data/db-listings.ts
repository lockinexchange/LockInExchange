import { sbRest } from '@/lib/supabase/server-rest';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import {
  GiveawayAllocationMethod,
  Listing,
  ListingIntention,
  ListingType,
} from '@/lib/types';

type ListingPreferenceItem = Listing['preferences'][number];

interface DbListingRow {
  id: string;
  owner_id: string | null;
  guest_token_id: string | null;
  division: 'community' | 'business';
  listing_intention: ListingIntention;
  giveaway_allocation_method: GiveawayAllocationMethod | null;
  collection_instructions: string | null;
  custody_status: string;
  title: string;
  description: string;
  category_id: string;
  listing_type: ListingType;
  condition: string | null;
  specifications: Record<string, string> | null;
  country_code: string;
  province: string | null;
  city: string;
  locality: string | null;
  availability: string | null;
  open_to_other_offers: boolean;
  excluded_preferences: string | null;
  status: Listing['status'];
  view_count: number;
  created_at: string;
  categories?: { slug?: string; name_en?: string } | null;
  listing_media?: Array<{ url: string; sort_order?: number }> | null;
  listing_preferences?: Array<{
    slot_number: number;
    target_title: string;
    description?: string | null;
    categories?: { slug?: string } | null;
  }> | null;
}

const LISTING_SELECT =
  '*,categories:categories!listings_category_id_fkey(slug,name_en),listing_media(url,sort_order),listing_preferences(slot_number,target_title,description,categories:categories!listing_preferences_category_id_fkey(slug))';

export function mapDbListingRow(r: DbListingRow): Listing {
  const catSlug = r.categories?.slug || 'miscellaneous';
  const catName =
    r.categories?.name_en ||
    INITIAL_CATEGORIES.find((c) => c.slug === catSlug)?.nameEn ||
    catSlug;

  const mediaUrls = Array.isArray(r.listing_media)
    ? [...r.listing_media]
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
        .map((m) => m.url)
        .filter(Boolean)
    : [];

  const preferences: ListingPreferenceItem[] = Array.isArray(r.listing_preferences)
    ? [...r.listing_preferences]
        .sort((a, b) => a.slot_number - b.slot_number)
        .map((p) => ({
          slotNumber: (p.slot_number >= 1 && p.slot_number <= 3 ? p.slot_number : 1) as 1 | 2 | 3,
          categorySlug: p.categories?.slug || 'miscellaneous',
          targetTitle: p.target_title,
          description: p.description || undefined,
        }))
    : [];

  return {
    id: r.id,
    ownerId: r.owner_id || null,
    ownerDisplayName: r.guest_token_id ? 'Guest Exchanger' : 'Babbal Member',
    isGuestListing: Boolean(r.guest_token_id),
    division: r.division,
    listingIntention: r.listing_intention || 'EXCHANGE',
    giveawayAllocationMethod: r.giveaway_allocation_method || undefined,
    collectionInstructions: r.collection_instructions || undefined,
    custodyStatus: (r.custody_status || 'NOT_APPLICABLE') as Listing['custodyStatus'],
    title: r.title,
    description: r.description,
    categorySlug: catSlug,
    categoryName: catName,
    listingType: r.listing_type,
    condition: r.condition || 'Good',
    specifications:
      r.specifications && typeof r.specifications === 'object' ? r.specifications : {},
    countryCode: r.country_code,
    province: r.province || undefined,
    city: r.city,
    locality: r.locality || undefined,
    availability: r.availability || undefined,
    mediaUrls,
    preferences,
    openToOtherOffers: Boolean(r.open_to_other_offers),
    excludedPreferences: r.excluded_preferences || undefined,
    status: r.status,
    viewCount: r.view_count || 0,
    createdAt: r.created_at,
  };
}

export async function listActiveDbListings(filters?: {
  q?: string;
  division?: string | null;
  category?: string | null;
  intention?: string | null;
  city?: string;
}): Promise<Listing[] | null> {
  const res = await sbRest(
    `listings?select=${encodeURIComponent(LISTING_SELECT)}&status=eq.active&order=created_at.desc&limit=200`
  );
  if (!res || !res.ok) return null;
  const rows = (await res.json()) as DbListingRow[];
  const mapped = rows.map(mapDbListingRow);

  if (!filters) return mapped;
  const q = (filters.q || '').toLowerCase().trim();
  const city = (filters.city || '').toLowerCase().trim();
  return mapped.filter((l) => {
    if (filters.division && l.division !== filters.division) return false;
    if (filters.category && l.categorySlug !== filters.category) return false;
    if (filters.intention && l.listingIntention !== filters.intention) return false;
    if (city && !l.city.toLowerCase().includes(city)) return false;
    if (q) {
      const prefHay = l.preferences.map((p) => p.targetTitle).join(' ');
      const hay = `${l.title} ${l.description} ${l.categoryName} ${prefHay}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export async function getDbListingById(
  id: string,
  options?: { includeNonActive?: boolean }
): Promise<Listing | null> {
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRe.test(id)) return null;
  const statusFilter = options?.includeNonActive ? '' : '&status=eq.active';
  const res = await sbRest(
    `listings?select=${encodeURIComponent(LISTING_SELECT)}&id=eq.${encodeURIComponent(id)}${statusFilter}&limit=1`
  );
  if (!res || !res.ok) return null;
  const rows = (await res.json()) as DbListingRow[];
  return rows[0] ? mapDbListingRow(rows[0]) : null;
}

export async function resolveCategoryUuid(categorySlug: string): Promise<string | null> {
  const res = await sbRest(`categories?select=id&slug=eq.${encodeURIComponent(categorySlug)}&limit=1`);
  if (res && res.ok) {
    const rows = (await res.json()) as Array<{ id: string }>;
    if (rows[0]?.id) return rows[0].id;
  }
  const fallback = await sbRest('categories?select=id&limit=1');
  if (fallback && fallback.ok) {
    const rows = (await fallback.json()) as Array<{ id: string }>;
    if (rows[0]?.id) return rows[0].id;
  }
  return null;
}

export async function saveDbListingExtras(
  listingId: string,
  mediaUrls: string[],
  preferences: ListingPreferenceItem[]
): Promise<void> {
  if (mediaUrls.length > 0) {
    const mediaRows = mediaUrls.slice(0, 6).map((url, idx) => ({
      listing_id: listingId,
      media_type: 'image',
      url,
      sort_order: idx,
    }));
    await sbRest('listing_media', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify(mediaRows),
    });
  }

  if (preferences.length > 0) {
    const prefRows = [];
    for (let i = 0; i < Math.min(3, preferences.length); i++) {
      const p = preferences[i];
      if (!p.targetTitle?.trim()) continue;
      const catId = p.categorySlug ? await resolveCategoryUuid(p.categorySlug) : null;
      prefRows.push({
        listing_id: listingId,
        slot_number: p.slotNumber || i + 1,
        category_id: catId,
        target_title: p.targetTitle.trim(),
        description: p.description?.trim() || null,
      });
    }
    if (prefRows.length > 0) {
      await sbRest('listing_preferences', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(prefRows),
      });
    }
  }
}
