import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { assertNoMonetaryFields } from '@/lib/validation/no-cash';

export async function GET(req: NextRequest) {
  const listingId = req.nextUrl.searchParams.get('listingId') || '';
  const token = req.nextUrl.searchParams.get('token') || '';

  const valid = store.verifyGuestTokenForListing(listingId, token);
  if (!valid) {
    return NextResponse.json({ error: 'Invalid or expired guest management token' }, { status: 403 });
  }

  const listing = store.listings.find((l) => l.id === listingId);
  if (!listing) {
    return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
  }

  return NextResponse.json({ listing, preferredChannel: valid.preferredChannel });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);

    const listingId = String(body.listingId || '');
    const token = String(body.token || '');

    const valid = store.verifyGuestTokenForListing(listingId, token);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid or expired guest management token' }, { status: 403 });
    }

    const listing = store.listings.find((l) => l.id === listingId);
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }

    if (typeof body.title === 'string' && body.title.length >= 3) listing.title = body.title;
    if (typeof body.description === 'string' && body.description.length >= 10)
      listing.description = body.description;
    if (body.status === 'paused' || body.status === 'active' || body.status === 'removed') {
      listing.status = body.status;
    }

    return NextResponse.json({ listing });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Bad request' },
      { status: 400 }
    );
  }
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as { userId?: string; email?: string };
  if (!body.userId || !body.email) {
    return NextResponse.json({ error: 'userId and email are required to claim listings' }, { status: 400 });
  }
  const claimedCount = store.claimGuestListings(body.userId, body.email);
  return NextResponse.json({ claimedCount });
}
