import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { queryNearbyListings } from '@/lib/geo/nearby';
import { DistanceUnit, getCountryByCode } from '@/lib/regions/config';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const countryCode = sp.get('countryCode') || undefined;
  const countryCfg = getCountryByCode(countryCode || 'NP');

  const centerLat = Number(sp.get('lat')) || countryCfg.defaultCenter.lat;
  const centerLng = Number(sp.get('lng')) || countryCfg.defaultCenter.lng;
  const radiusKm = sp.has('radiusKm') ? Number(sp.get('radiusKm')) : 25;
  const intention = (sp.get('intention') || 'ALL') as 'ALL' | 'EXCHANGE' | 'GIVE_AWAY';
  const categorySlug = sp.get('category') || undefined;
  const unit = (sp.get('unit') === 'mi' ? 'mi' : 'km') as DistanceUnit;

  const north = sp.get('north') ? Number(sp.get('north')) : undefined;
  const south = sp.get('south') ? Number(sp.get('south')) : undefined;
  const east = sp.get('east') ? Number(sp.get('east')) : undefined;
  const west = sp.get('west') ? Number(sp.get('west')) : undefined;

  const bounds =
    north !== undefined && south !== undefined && east !== undefined && west !== undefined
      ? { north, south, east, west }
      : undefined;

  const dbListings = await listActiveDbListings();
  const items = queryNearbyListings({
    listings: dbListings ?? store.listings,
    centerLat,
    centerLng,
    radiusKm: Number.isNaN(radiusKm) ? 25 : radiusKm,
    countryCode,
    intention,
    categorySlug,
    unit,
    bounds,
  });

  return NextResponse.json({
    items,
    total: items.length,
    privacyNotice:
      'Map markers represent approximate neighborhood areas only. Exact addresses are never exposed publicly.',
  });
}
