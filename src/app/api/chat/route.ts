import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/data/store';
import { shareContactSchema } from '@/lib/validation/no-cash';

export async function GET(req: NextRequest) {
  const conversationId = req.nextUrl.searchParams.get('conversationId') || 'conv-default';
  const messages = store.messages.filter((m) => m.conversationId === conversationId);
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const conversationId = String(body.conversationId || 'conv-default');
    const senderId = String(body.senderId || '');
    const senderName = String(body.senderName || 'Exchanger');

    if (!senderId) {
      return NextResponse.json(
        { error: 'In-app chat is restricted to authenticated registered users.' },
        { status: 401 }
      );
    }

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
        sharerId: senderId,
        sharerName: senderName,
        recipientId: String(body.recipientId || 'usr-other'),
        phone: parsed.data.sharePhone ? String(body.phone || '+977-9800000000') : undefined,
        email: parsed.data.shareEmail ? String(body.email || 'member@babbalexchange.com') : undefined,
        otherInfo: parsed.data.otherInfo,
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
      senderId,
      senderName,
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
