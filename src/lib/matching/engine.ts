import { Listing } from '@/lib/types';

export type MatchKind = 'direct_match' | 'potential_match' | 'alternative_match';

export interface ExchangeMatch {
  id: string;
  matchKind: MatchKind;
  score: number;
  sourceListing: Listing;
  candidateListing: Listing;
  reason: string;
  sameCity: boolean;
}

const SYNONYM_GROUPS: string[][] = [
  ['laptop', 'macbook', 'ultrabook', 'notebook', 'computer'],
  ['bicycle', 'bike', 'mtb', 'mountain bike', 'cycle'],
  ['camera', 'dslr', 'mirrorless', 'sony', 'fuji', 'canon'],
  ['design', 'ui/ux', 'web', 'graphic', 'branding', 'logo'],
  ['book', 'textbook', 'books', 'study', 'guide'],
  ['phone', 'smartphone', 'iphone', 'mobile'],
  ['guitar', 'instrument', 'musical', 'keyboard'],
  ['land', 'plot', 'property', 'house', 'apartment'],
];

function expandTokens(text: string): Set<string> {
  const lower = text.toLowerCase();
  const words = lower.split(/[^a-z0-9]+/).filter((w) => w.length >= 3);
  const set = new Set<string>(words);
  for (const group of SYNONYM_GROUPS) {
    if (group.some((term) => lower.includes(term))) {
      for (const term of group) set.add(term);
    }
  }
  return set;
}

function doesOfferMatchWants(offered: Listing, seeker: Listing): boolean {
  const offerTokens = expandTokens(`${offered.title} ${offered.categoryName} ${offered.subcategoryName || ''}`);
  for (const pref of seeker.preferences) {
    const wantTokens = expandTokens(`${pref.targetTitle} ${pref.description || ''}`);
    for (const wt of wantTokens) {
      if (offerTokens.has(wt)) return true;
    }
    if (pref.categorySlug === offered.categorySlug) return true;
  }
  return false;
}

/**
 * Computes Direct (reciprocal), Potential (one-way), and Alternative matches
 * across active EXCHANGE listings. Never auto-accepts or guarantees a match.
 */
export function computeExchangeMatches(
  allListings: Listing[],
  forOwnerId?: string
): ExchangeMatch[] {
  const exchangeListings = allListings.filter(
    (l) => l.status === 'active' && (l.listingIntention || 'EXCHANGE') === 'EXCHANGE'
  );

  const sources = forOwnerId
    ? exchangeListings.filter((l) => l.ownerId === forOwnerId)
    : exchangeListings;

  const matches: ExchangeMatch[] = [];
  const seenPairs = new Set<string>();

  for (const src of sources) {
    for (const cand of exchangeListings) {
      if (src.id === cand.id) continue;
      if (src.ownerId && cand.ownerId && src.ownerId === cand.ownerId) continue;

      const pairKey = [src.id, cand.id].sort().join('::');
      if (!forOwnerId && seenPairs.has(pairKey)) continue;
      seenPairs.add(pairKey);

      const srcWantsCand = doesOfferMatchWants(cand, src);
      const candWantsSrc = doesOfferMatchWants(src, cand);
      const sameCity = src.city.toLowerCase() === cand.city.toLowerCase();

      if (srcWantsCand && candWantsSrc) {
        matches.push({
          id: `m-${src.id}-${cand.id}`,
          matchKind: 'direct_match',
          score: sameCity ? 98 : 90,
          sourceListing: src,
          candidateListing: cand,
          sameCity,
          reason: `Reciprocal match: Both listings align with each other's stated exchange preferences${sameCity ? ` in ${src.city}` : ''}.`,
        });
      } else if (srcWantsCand) {
        matches.push({
          id: `m-${src.id}-${cand.id}`,
          matchKind: 'potential_match',
          score: sameCity ? 78 : 70,
          sourceListing: src,
          candidateListing: cand,
          sameCity,
          reason: `You are looking for something similar to "${cand.title}", and ${cand.ownerDisplayName} has listed it.`,
        });
      } else if (candWantsSrc) {
        matches.push({
          id: `m-${src.id}-${cand.id}`,
          matchKind: 'potential_match',
          score: sameCity ? 76 : 68,
          sourceListing: src,
          candidateListing: cand,
          sameCity,
          reason: `${cand.ownerDisplayName} wants something compatible with your "${src.title}".`,
        });
      } else if (cand.openToOtherOffers && src.categorySlug === cand.categorySlug) {
        matches.push({
          id: `m-${src.id}-${cand.id}`,
          matchKind: 'alternative_match',
          score: sameCity ? 58 : 50,
          sourceListing: src,
          candidateListing: cand,
          sameCity,
          reason: `Same category (${cand.categoryName}) and owner is open to alternative exchange offers.`,
        });
      }
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}

/**
 * Future-ready graph helper: detects 3-party reciprocal cycles (A -> B -> C -> A)
 * where A has what B wants, B has what C wants, and C has what A wants.
 */
export function findThreePartyCycles(allListings: Listing[]): Array<[Listing, Listing, Listing]> {
  const active = allListings.filter(
    (l) => l.status === 'active' && (l.listingIntention || 'EXCHANGE') === 'EXCHANGE'
  );
  const cycles: Array<[Listing, Listing, Listing]> = [];
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      if (!doesOfferMatchWants(active[i], active[j])) continue;
      for (let k = j + 1; k < active.length; k++) {
        if (
          doesOfferMatchWants(active[j], active[k]) &&
          doesOfferMatchWants(active[k], active[i])
        ) {
          cycles.push([active[i], active[j], active[k]]);
        }
      }
    }
  }
  return cycles;
}
