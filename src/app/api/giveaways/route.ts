import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';

export async function GET(req: NextRequest) {
  const listingId = req.nextUrl.searchParams.get('listingId');
  const requests = listingId
    ? store.giveawayRequests.filter((r) => r.listingId === listingId)
    : store.giveawayRequests;
  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      listingId: string;
      requesterId?: string;
      requesterName?: string;
      note?: string;
    };
    const created = store.requestGiveaway({
      listingId: body.listingId,
      requesterId: body.requesterId || 'usr-maya',
      requesterName: body.requesterName || 'Maya Gurung',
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
  try {
    const body = (await req.json()) as {
      requestId: string;
      actorId: string;
      action: 'select_recipient' | 'confirm_completion';
    };

    if (body.action === 'select_recipient') {
      const updated = store.selectGiveawayRecipient(body.requestId, body.actorId);
      return NextResponse.json({ request: updated });
    }

    if (body.action === 'confirm_completion') {
      const result = store.confirmGiveawayCompletion(body.requestId, body.actorId);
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
