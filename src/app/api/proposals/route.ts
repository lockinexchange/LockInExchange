import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { assertNoMonetaryFields, createProposalSchema } from '@/lib/validation/no-cash';
import { ProposalStatus } from '@/lib/types';

export async function GET(req: NextRequest) {
  const userId = req.nextUrl.searchParams.get('userId');
  const proposals = userId
    ? store.proposals.filter((p) => p.proposerId === userId || p.receiverId === userId)
    : store.proposals;
  return NextResponse.json({ proposals });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    assertNoMonetaryFields(body);

    const parsed = createProposalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid proposal' },
        { status: 400 }
      );
    }

    const proposerId = String(body.proposerId || 'usr-demo');
    const proposerName = String(body.proposerName || 'Demo Exchanger');

    const offeredItems: Array<{ listingId?: string; title: string; description?: string }> = [];
    for (const lid of parsed.data.offeredListingIds) {
      const found = store.listings.find((l) => l.id === lid);
      if (found) offeredItems.push({ listingId: found.id, title: found.title });
    }
    if (parsed.data.customOfferTitle) {
      offeredItems.push({
        title: parsed.data.customOfferTitle,
        description: parsed.data.customOfferDescription,
      });
    }

    if (offeredItems.length === 0) {
      return NextResponse.json(
        { error: 'Select at least one listing or describe an item/service to offer' },
        { status: 400 }
      );
    }

    const proposal = store.createProposal({
      targetListingId: parsed.data.targetListingId,
      proposerId,
      proposerName,
      offeredItems,
      message: parsed.data.message,
    });

    return NextResponse.json({ proposal }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to create proposal' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      proposalId: string;
      actorId: string;
      action: 'transition' | 'confirm_completion';
      nextStatus?: ProposalStatus;
      counterItems?: Array<{ listingId?: string; title: string; description?: string }>;
    };

    if (body.action === 'confirm_completion') {
      const result = store.confirmCompletion(body.proposalId, body.actorId);
      return NextResponse.json(result);
    }

    if (!body.nextStatus) {
      return NextResponse.json({ error: 'nextStatus required' }, { status: 400 });
    }

    const updated = store.transitionProposal(
      body.proposalId,
      body.actorId,
      body.nextStatus,
      body.counterItems
    );
    return NextResponse.json({ proposal: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid proposal update' },
      { status: 400 }
    );
  }
}
