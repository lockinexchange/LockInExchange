import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { store } from '@/lib/data/store';
import { GLOBAL_COUNTRIES } from '@/lib/regions/config';
import { BRAND } from '@/lib/brand/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const startMs = Date.now();
  const activeListings = store.listings.filter((l) => l.status === 'active');
  const pausedListings = store.listings.filter((l) => l.status === 'paused');
  const exchangeCount = activeListings.filter(
    (l) => (l.listingIntention || 'EXCHANGE') === 'EXCHANGE'
  ).length;
  const giveawayCount = activeListings.filter((l) => l.listingIntention === 'GIVE_AWAY').length;

  const byCountry: Record<string, number> = {};
  for (const l of activeListings) {
    byCountry[l.countryCode] = (byCountry[l.countryCode] || 0) + 1;
  }

  const totalExpAwarded = store.exLedger.reduce((sum, entry) => sum + entry.delta, 0);

  return NextResponse.json({
    metrics: {
      totalListings: store.listings.length,
      activeListings: activeListings.length,
      pausedListings: pausedListings.length,
      exchangeListings: exchangeCount,
      giveawayListings: giveawayCount,
      totalProposals: store.proposals.length,
      completedProposals: store.proposals.filter((p) => p.status === 'completed').length,
      giveawayRequests: store.giveawayRequests.length,
      totalExpAwarded,
      foundingExchangersCount: store.foundingExchangersCount,
      apiResponseMs: Math.max(1, Date.now() - startMs),
    },
    analytics: {
      gtmId: process.env.NEXT_PUBLIC_GTM_ID || 'GTM-KQKG2C3T',
      ga4Id: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || 'G-MN8QWGRQ43',
      canonicalDomain: BRAND.url,
      piiGuardActive: true,
      zeroCashGuardActive: true,
    },
    listings: store.listings.map((l) => ({
      id: l.id,
      title: l.title,
      categoryName: l.categoryName,
      listingIntention: l.listingIntention || 'EXCHANGE',
      city: l.city,
      countryCode: l.countryCode,
      ownerDisplayName: l.ownerDisplayName,
      status: l.status,
      isGuest: !l.ownerId,
      createdAt: l.createdAt,
    })),
    regions: GLOBAL_COUNTRIES.map((c) => ({
      code: c.code,
      slug: c.slug,
      name: c.name,
      flag: c.flag,
      regionGroup: c.regionGroup,
      isEnabled: c.isEnabled,
      activeListingsCount: byCountry[c.code] || 0,
      defaultDistanceUnit: c.defaultDistanceUnit,
    })),
  });
}

export async function PATCH(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!hasPermission(session.roles, 'listings:moderate')) {
    return NextResponse.json({ error: 'Forbidden: listings:moderate required.' }, { status: 403 });
  }

  const body = (await req.json()) as {
    listingId?: string;
    nextStatus?: 'active' | 'paused' | 'removed';
  };

  if (!body.listingId || !body.nextStatus) {
    return NextResponse.json({ error: 'listingId and nextStatus are required.' }, { status: 400 });
  }

  const listing = store.listings.find((l) => l.id === body.listingId);
  if (!listing) {
    return NextResponse.json({ error: 'Listing not found.' }, { status: 404 });
  }

  listing.status = body.nextStatus;
  return NextResponse.json({ ok: true, listing: { id: listing.id, status: listing.status } });
}
