import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';

export async function GET(req: NextRequest) {
  const listingId = req.nextUrl.searchParams.get('listingId');
  const auth = await requireAuthenticatedUser(req);

  if (!auth.errorResponse) {
    const userId = auth.user.id;
    const filtered = store.giveawayRequests.filter((r) => {
      if (listingId && r.listingId !== listingId) return false;
      const listing = store.listings.find((l) => l.id === r.listingId);
      return r.requesterId === userId || listing?.ownerId === userId;
    });
    return NextResponse.json({ requests: filtered });
  }

  const admin = await getServerAdminSession();
  if (admin && hasPermission(admin.roles, 'giveaways:manage')) {
    const requests = listingId
      ? store.giveawayRequests.filter((r) => r.listingId === listingId)
      : store.giveawayRequests;
    return NextResponse.json({ requests });
  }

  return auth.errorResponse;
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = (await req.json()) as {
      listingId: string;
      note?: string;
    };
    const created = store.requestGiveaway({
      listingId: body.listingId,
      requesterId: user.id,
      requesterName: user.displayName,
      note: body.note,
    });
    return NextResponse.json({ request: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Give Away request failed' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = (await req.json()) as {
      requestId: string;
      action: 'select_recipient' | 'confirm_completion';
    };

    if (body.action === 'select_recipient') {
      const updated = store.selectGiveawayRecipient(body.requestId, user.id);
      return NextResponse.json({ request: updated });
    }

    if (body.action === 'confirm_completion') {
      const result = store.confirmGiveawayCompletion(body.requestId, user.id);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Give Away update failed' },
      { status: 400 }
    );
  }
}
