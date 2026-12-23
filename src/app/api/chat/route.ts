import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { shareContactSchema } from '@/lib/validation/no-cash';
import { requireAuthenticatedUser } from '@/lib/auth/user-session';
import { recordSecurityAudit } from '@/lib/auth/audit';

export async function GET(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  const conversationId = req.nextUrl.searchParams.get('conversationId') || 'conv-default';
  const messages = store.messages.filter(
    (m) =>
      m.conversationId === conversationId &&
      (m.senderId === user.id || m.conversationId.includes(user.id) || m.conversationId === 'conv-demo')
  );
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (auth.errorResponse) return auth.errorResponse;
  const { user } = auth;

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const conversationId = String(body.conversationId || 'conv-default');

    if (body.type === 'share_contact') {
      const parsed = shareContactSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: 'Explicit confirmation is required before sharing personal contact details.' },
          { status: 400 }
        );
      }

      const audit = store.shareContactInfo({
        conversationId,
        sharerId: user.id,
        sharerName: user.displayName,
        recipientId: String(body.recipientId || 'usr-other'),
        phone: parsed.data.sharePhone ? String(body.phone || '+977-9800000000') : undefined,
        email: parsed.data.shareEmail ? user.email : undefined,
        otherInfo: parsed.data.otherInfo,
      });

      await recordSecurityAudit({
        actorId: user.id,
        actorEmail: user.email,
        actorRole: user.userType,
        action: 'chat.contact_shared',
        targetType: 'conversation',
        targetId: conversationId,
      });

      return NextResponse.json({ audit }, { status: 201 });
    }

    const text = String(body.body || '').trim();
    if (!text) {
      return NextResponse.json({ error: 'Message cannot be empty' }, { status: 400 });
    }

    const msg = {
      id: `msg-${Date.now()}`,
      conversationId,
      senderId: user.id,
      senderName: user.displayName,
      messageType: 'text' as const,
      body: text,
      createdAt: new Date().toISOString(),
    };
    store.messages.push(msg);

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Chat error' },
      { status: 400 }
    );
  }
}
