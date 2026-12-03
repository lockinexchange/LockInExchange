import { Listing } from '@/lib/types';
import { DistanceUnit, GLOBAL_COUNTRIES } from '@/lib/regions/config';

export interface PublicNearbyListing {
  id: string;
  title: string;
  description: string;
  listingIntention: 'EXCHANGE' | 'GIVE_AWAY';
  categorySlug: string;
  categoryName: string;
  condition?: string;
  city: string;
  locality?: string;
  countryCode: string;
  mediaUrl: string;
  preferences: string[];
  openToOtherOffers: boolean;
  ownerDisplayName: string;
  ownerBadge?: string;
  status: string;
  /** Coarsened neighborhood coordinates — NEVER exact private home coordinates */
  publicLat: number;
  publicLng: number;
  distanceKm: number;
  distanceLabel: string;
}

const LOCALITY_OFFSETS: Record<string, { lat: number; lng: number }> = {
  patan: { lat: 27.6726, lng: 85.3253 },
  thamel: { lat: 27.7154, lng: 85.3123 },
  godawari: { lat: 27.5955, lng: 85.3887 },
  baneshwor: { lat: 27.6915, lng: 85.342 },
  jhamsikhel: { lat: 27.6805, lng: 85.3081 },
  lakeside: { lat: 28.209, lng: 83.9595 },
};

/**
 * Deterministically derives coarsened neighborhood-level public coordinates
 * (~400m–700m privacy jitter) so exact residential addresses are NEVER exposed.
 */
export function getCoarsenedPublicCoords(listing: Listing): { publicLat: number; publicLng: number } {
  const locKey = (listing.locality || '').toLowerCase().trim();
  let baseLat = 27.7172;
  let baseLng = 85.324;

  if (LOCALITY_OFFSETS[locKey]) {
    baseLat = LOCALITY_OFFSETS[locKey].lat;
    baseLng = LOCALITY_OFFSETS[locKey].lng;
  } else {
    const country = GLOBAL_COUNTRIES.find((c) => c.code === listing.countryCode);
    const cityMatch = country?.cities.find(
      (ct) => ct.name.toLowerCase() === listing.city.toLowerCase()
    );
    if (cityMatch) {
      baseLat = cityMatch.lat;
      baseLng = cityMatch.lng;
    } else if (country) {
      baseLat = country.defaultCenter.lat;
      baseLng = country.defaultCenter.lng;
    }
  }

  // Deterministic small privacy offset (~0.004 deg ≈ 440m) keyed on listing.id
  let hash = 0;
  for (let i = 0; i < listing.id.length; i++) {
    hash = (hash * 31 + listing.id.charCodeAt(i)) % 1000;
  }
  const latOffset = ((hash % 19) - 9) * 0.0005;
  const lngOffset = (((Math.floor(hash / 19) % 19) - 9)) * 0.0005;

  return {
    publicLat: Number((baseLat + latOffset).toFixed(3)),
    publicLng: Number((baseLng + lngOffset).toFixed(3)),
  };
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatApproxDistance(km: number, unit: DistanceUnit = 'km'): string {
  if (unit === 'mi') {
    const mi = km * 0.621371;
    return mi < 0.5 ? 'Under 0.5 mi away' : `~${mi.toFixed(1)} mi away`;
  }
  return km < 0.5 ? 'Under 0.5 km away' : `~${km.toFixed(1)} km away`;
}

export function queryNearbyListings(params: {
  listings: Listing[];
  centerLat: number;
  centerLng: number;
  radiusKm: number; // 0 = entire country/region
  countryCode?: string;
  intention?: 'ALL' | 'EXCHANGE' | 'GIVE_AWAY';
  categorySlug?: string;
  unit?: DistanceUnit;
  bounds?: { north: number; south: number; east: number; west: number };
}): PublicNearbyListing[] {
  const unit = params.unit || 'km';
  const results: PublicNearbyListing[] = [];

  for (const l of params.listings) {
    if (l.status !== 'active') continue;
    if (params.countryCode && l.countryCode.toUpperCase() !== params.countryCode.toUpperCase()) {
      continue;
    }
    const intent = l.listingIntention || 'EXCHANGE';
    if (params.intention && params.intention !== 'ALL' && intent !== params.intention) {
      continue;
    }
    if (params.categorySlug && l.categorySlug !== params.categorySlug) {
      continue;
    }

    const { publicLat, publicLng } = getCoarsenedPublicCoords(l);

    if (params.bounds) {
      if (
        publicLat > params.bounds.north ||
        publicLat < params.bounds.south ||
        publicLng > params.bounds.east ||
        publicLng < params.bounds.west
      ) {
        continue;
      }
    }

    const dist = haversineKm(params.centerLat, params.centerLng, publicLat, publicLng);
    if (params.radiusKm > 0 && dist > params.radiusKm) continue;

    results.push({
      id: l.id,
      title: l.title,
      description: l.description,
      listingIntention: intent,
      categorySlug: l.categorySlug,
      categoryName: l.categoryName,
      condition: l.condition,
      city: l.city,
      locality: l.locality,
      countryCode: l.countryCode,
      mediaUrl:
        l.mediaUrls[0] ||
        'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80',
      preferences: l.preferences.map((p) => p.targetTitle),
      openToOtherOffers: l.openToOtherOffers,
      ownerDisplayName: l.ownerDisplayName,
      ownerBadge: l.ownerBadge,
      status: l.status,
      publicLat,
      publicLng,
      distanceKm: Number(dist.toFixed(1)),
      distanceLabel: formatApproxDistance(dist, unit),
    });
  }

  return results.sort((a, b) => a.distanceKm - b.distanceKm);
}
