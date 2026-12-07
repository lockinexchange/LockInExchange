import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { computeExchangeMatches } from '@/lib/matching/engine';

export async function GET(req: NextRequest) {
  const ownerId = req.nextUrl.searchParams.get('ownerId') || undefined;
  const dbListings = await listActiveDbListings();
  const matches = computeExchangeMatches(dbListings ?? store.listings, ownerId);
  return NextResponse.json({
    matches,
    total: matches.length,
    disclaimer: 'Matches are suggested based on listing preferences and categories; final agreement is always up to participants.',
  });
}
