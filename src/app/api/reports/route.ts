import { NextRequest, NextResponse } from 'next/server';
import { sbRest } from '@/lib/supabase/server-rest';
import { checkRateLimit } from '@/lib/security/rate-limit';

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for') || 'local';
  const rl = checkRateLimit(`report:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many reports. Please wait.' }, { status: 429 });
  }

  try {
    const body = (await req.json()) as {
      resourceType?: string;
      resourceId?: string;
      reason?: string;
    };
    const resourceId = String(body.resourceId || '').trim();
    const resourceType = String(body.resourceType || 'listing').trim();
    const reason = String(body.reason || 'User flagged listing for moderation review').trim();

    if (!resourceId) {
      return NextResponse.json({ error: 'resourceId is required' }, { status: 400 });
    }

    const res = await sbRest('audit_logs', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        action: 'public_content_reported',
        resource_type: resourceType,
        resource_id: resourceId,
        details: { reason: reason.slice(0, 300), reportedAt: new Date().toISOString() },
      }),
    });

    if (res && res.ok) {
      const rows = (await res.json()) as Array<{ id: string }>;
      return NextResponse.json({ ok: true, reportId: rows[0]?.id || null }, { status: 201 });
    }

    return NextResponse.json({ ok: true, reportId: null }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Could not submit report.' }, { status: 400 });
  }
}
