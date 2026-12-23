import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { assertNoMonetaryFields, createProposalSchema } from '@/lib/validation/no-cash';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { ProposalStatus } from '@/lib/types';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.errorResponse) {
    const proposals = store.proposals.filter(
      (p) => p.proposerId === auth.user.id || p.receiverId === auth.user.id
    );
    return NextResponse.json({ proposals });
  }

  const admin = await getServerAdminSession();
  if (admin && hasPermission(admin.roles, 'exchanges:investigate')) {
    return NextResponse.json({ proposals: store.proposals });
  }

  return auth.errorResponse;
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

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
      proposerId: user.id,
      proposerName: user.displayName,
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
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = (await req.json()) as {
      proposalId: string;
      action: 'transition' | 'confirm_completion';
      nextStatus?: ProposalStatus;
      counterItems?: Array<{ listingId?: string; title: string; description?: string }>;
    };

    if (body.action === 'confirm_completion') {
      const result = store.confirmCompletion(body.proposalId, user.id);
      return NextResponse.json(result);
    }

    if (!body.nextStatus) {
      return NextResponse.json({ error: 'nextStatus required' }, { status: 400 });
    }

    const updated = store.transitionProposal(
      body.proposalId,
      user.id,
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
