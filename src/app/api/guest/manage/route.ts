import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { store } from '@/lib/data/store';
import { assertNoMonetaryFields } from '@/lib/validation/no-cash';
import { isGuestTokenValid } from '@/lib/auth/guest-token';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { sbRest } from '@/lib/supabase/server-rest';
import { getDbListingById } from '@/lib/data/db-listings';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function verifyDbGuestListing(listingId: string, rawToken: string) {
  if (!UUID_RE.test(listingId) || !rawToken) return null;
  const lstRes = await sbRest(
    `listings?id=eq.${encodeURIComponent(listingId)}&select=id,guest_token_id&limit=1`
  );
  if (!lstRes || !lstRes.ok) return null;
  const lstRows = (await lstRes.json()) as Array<{ id: string; guest_token_id: string | null }>;
  const guestTokenId = lstRows[0]?.guest_token_id;
  if (!guestTokenId) return null;

  const tokRes = await sbRest(
    `guest_tokens?id=eq.${encodeURIComponent(guestTokenId)}&select=id,token_hash,preferred_channel,expires_at,revoked_at&limit=1`
  );
  if (!tokRes || !tokRes.ok) return null;
  const tokRows = (await tokRes.json()) as Array<{
    id: string;
    token_hash: string;
    preferred_channel: string;
    expires_at: string;
    revoked_at: string | null;
  }>;
  const tok = tokRows[0];
  if (!tok) return null;

  const ok = isGuestTokenValid(
    {
      tokenHash: tok.token_hash,
      expiresAt: tok.expires_at,
      revokedAt: tok.revoked_at,
    },
    rawToken
  );
  if (!ok) return null;
  return { guestTokenId: tok.id, preferredChannel: tok.preferred_channel };
}

export async function GET(req: NextRequest) {
  const listingId = req.nextUrl.searchParams.get('listingId') || '';
  const token = req.nextUrl.searchParams.get('token') || '';

  const dbAuth = await verifyDbGuestListing(listingId, token);
  if (dbAuth) {
    const listing = await getDbListingById(listingId, { includeNonActive: true });
    if (!listing) {
      return NextResponse.json({ error: 'Listing not found' }, { status: 404 });
    }
    return NextResponse.json({ listing, preferredChannel: dbAuth.preferredChannel });
  }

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

    const dbAuth = await verifyDbGuestListing(listingId, token);
    if (dbAuth) {
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.title === 'string' && body.title.trim().length >= 3) {
        patch.title = body.title.trim();
      }
      if (typeof body.description === 'string' && body.description.trim().length >= 10) {
        patch.description = body.description.trim();
      }
      if (body.status === 'paused' || body.status === 'active' || body.status === 'removed') {
        patch.status = body.status;
      }

      const updRes = await sbRest(`listings?id=eq.${encodeURIComponent(listingId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify(patch),
      });
      if (!updRes || !updRes.ok) {
        return NextResponse.json({ error: 'Could not update listing' }, { status: 400 });
      }
      revalidatePath('/');
      revalidatePath('/explore');
      revalidatePath(`/listings/${listingId}`);
      const updated = await getDbListingById(listingId, { includeNonActive: true });
      return NextResponse.json({ listing: updated });
    }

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
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  if (!user.email) {
    return NextResponse.json(
      { error: 'A verified account email is required to claim guest listings.' },
      { status: 400 }
    );
  }

  let dbClaimed = 0;
  if (UUID_RE.test(user.id)) {
    const emailLower = user.email.trim().toLowerCase();
    const tokRes = await sbRest(
      `guest_tokens?contact_email=ilike.${encodeURIComponent(emailLower)}&revoked_at=is.null&select=id`
    );
    if (tokRes && tokRes.ok) {
      const toks = (await tokRes.json()) as Array<{ id: string }>;
      for (const tok of toks) {
        await sbRest(`listings?guest_token_id=eq.${encodeURIComponent(tok.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            owner_id: user.id,
            guest_token_id: null,
            updated_at: new Date().toISOString(),
          }),
        });
        await sbRest(`guest_tokens?id=eq.${encodeURIComponent(tok.id)}`, {
          method: 'PATCH',
          body: JSON.stringify({
            claimed_by: user.id,
            claimed_at: new Date().toISOString(),
            revoked_at: new Date().toISOString(),
          }),
        });
        dbClaimed++;
      }
    }
  }

  const memClaimed = store.claimGuestListings(user.id, user.email);
  const total = dbClaimed + memClaimed;
  await recordSecurityAudit({
    actorId: user.id,
    actorEmail: user.email,
    actorRole: user.userType,
    action: 'guest_listings.claimed',
    targetType: 'listing',
    status: 'success',
    metadata: { claimedCount: total },
  });
  return NextResponse.json({ claimedCount: total });
}
