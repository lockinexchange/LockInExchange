import { sbRest } from '@/lib/supabase/server-rest';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { GiveawayAllocationMethod, Listing, ListingIntention, ListingType } from '@/lib/types';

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
}

export async function listActiveDbListings(filters?: {
  q?: string;
  division?: string | null;
  category?: string | null;
  intention?: string | null;
  city?: string;
}): Promise<Listing[] | null> {
  const res = await sbRest(
    'listings?select=*,categories(slug,name_en)&status=eq.active&order=created_at.desc&limit=200'
  );
  if (!res || !res.ok) return null;
  const rows = (await res.json()) as DbListingRow[];
  const mapped: Listing[] = rows.map((r) => {
    const catSlug = r.categories?.slug || 'miscellaneous';
    const catName =
      r.categories?.name_en ||
      INITIAL_CATEGORIES.find((c) => c.slug === catSlug)?.nameEn ||
      catSlug;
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
      specifications: {},
      countryCode: r.country_code,
      province: r.province || undefined,
      city: r.city,
      locality: r.locality || undefined,
      availability: r.availability || undefined,
      mediaUrls: [],
      preferences: [],
      openToOtherOffers: Boolean(r.open_to_other_offers),
      excludedPreferences: r.excluded_preferences || undefined,
      status: r.status,
      viewCount: r.view_count || 0,
      createdAt: r.created_at,
    };
  });

  if (!filters) return mapped;
  const q = (filters.q || '').toLowerCase().trim();
  const city = (filters.city || '').toLowerCase().trim();
  return mapped.filter((l) => {
    if (filters.division && l.division !== filters.division) return false;
    if (filters.category && l.categorySlug !== filters.category) return false;
    if (filters.intention && l.listingIntention !== filters.intention) return false;
    if (city && !l.city.toLowerCase().includes(city)) return false;
    if (q) {
      const hay = `${l.title} ${l.description} ${l.categoryName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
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
