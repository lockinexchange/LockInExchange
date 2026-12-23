import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { sbRest } from '@/lib/supabase/server-rest';
import { requireAdminPermission } from '@/lib/auth/admin-session';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { store } from '@/lib/data/store';

interface DbEventRow {
  id: string;
  slug: string;
  title: string;
  edition: string | null;
  category: string | null;
  description: string | null;
  event_date: string;
  venue: string | null;
  city: string;
  country_code: string;
  capacity: number | null;
  is_official: boolean;
  approval_status: string;
  impact_metrics: { registeredCount?: number } | null;
}

function mapEvent(r: DbEventRow) {
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    edition: r.edition || 'Community Edition',
    category: r.category || 'general',
    description: r.description || '',
    eventDate: r.event_date,
    venue: r.venue || r.city,
    city: r.city,
    countryCode: r.country_code || 'NP',
    capacity: r.capacity || 200,
    registeredCount: Number(r.impact_metrics?.registeredCount || 0),
    isOfficial: Boolean(r.is_official),
    approvalStatus: r.approval_status,
  };
}

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || 'public';
  if (scope === 'admin') {
    const auth = await requireAdminPermission('events:approve');
    if (auth.errorResponse) return auth.errorResponse;
    const res = await sbRest('events?select=*&order=created_at.desc&limit=100');
    if (res && res.ok) {
      const rows = (await res.json()) as DbEventRow[];
      return NextResponse.json({ events: rows.map(mapEvent) });
    }
    return NextResponse.json({ events: store.events });
  }

  const res = await sbRest(
    'events?select=*&approval_status=eq.approved&order=event_date.asc&limit=50'
  );
  if (res && res.ok) {
    const rows = (await res.json()) as DbEventRow[];
    if (rows.length > 0) {
      return NextResponse.json({ events: rows.map(mapEvent) });
    }
  }
  return NextResponse.json({ events: store.events });
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(`events-post:${getClientIp(req)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please try again shortly.' }, { status: 429 });
  }
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const title = String(body.title || '').trim();
    const city = String(body.city || '').trim();
    const venue = String(body.venue || city).trim();
    const description = String(
      body.description || 'Community-proposed cashless EX Changeable gathering.'
    ).trim();

    if (title.length < 4 || city.length < 2) {
      return NextResponse.json(
        { error: 'Please provide an event title (4+ chars) and city/venue.' },
        { status: 400 }
      );
    }

    const slug = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}-${Date.now().toString().slice(-4)}`;
    const eventDate =
      typeof body.eventDate === 'string' && body.eventDate
        ? body.eventDate
        : new Date(Date.now() + 21 * 86400_000).toISOString();

    const dbRes = await sbRest('events', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        slug,
        title,
        edition: 'Community Proposal',
        category: 'community',
        description,
        event_date: eventDate,
        venue,
        city,
        country_code: 'NP',
        capacity: Math.max(20, Number(body.capacity || 150)),
        is_official: false,
        approval_status: 'pending',
        impact_metrics: { registeredCount: 0 },
      }),
    });

    if (dbRes && dbRes.ok) {
      const rows = (await dbRes.json()) as DbEventRow[];
      revalidatePath('/ex-changeable');
      return NextResponse.json(
        {
          ok: true,
          event: mapEvent(rows[0]),
          notice: 'Proposal saved to the Event Moderation Queue for admin review.',
        },
        { status: 201 }
      );
    }

    return NextResponse.json(
      { error: 'Could not save event proposal right now.' },
      { status: 400 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Invalid event proposal' },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      eventId?: string;
      action?: 'register' | 'approve' | 'reject';
    };
    const eventId = String(body.eventId || '');
    if (!eventId) {
      return NextResponse.json({ error: 'eventId is required' }, { status: 400 });
    }

    if (body.action === 'approve' || body.action === 'reject') {
      const auth = await requireAdminPermission('events:approve');
      if (auth.errorResponse) return auth.errorResponse;
      const approval_status = body.action === 'approve' ? 'approved' : 'rejected';
      const upd = await sbRest(`events?id=eq.${encodeURIComponent(eventId)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ approval_status }),
      });
      if (!upd || !upd.ok) {
        return NextResponse.json({ error: 'Could not update event status' }, { status: 400 });
      }
      await recordSecurityAudit({
        actorId: auth.session.userId,
        actorEmail: auth.session.email,
        actorRole: auth.session.roles[0],
        action: `event.${body.action}`,
        targetType: 'event',
        targetId: eventId,
      });
      revalidatePath('/ex-changeable');
      const rows = (await upd.json()) as DbEventRow[];
      return NextResponse.json({ ok: true, event: rows[0] ? mapEvent(rows[0]) : null });
    }

    // Public interest registration — persists count in DB or audit_logs
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRe.test(eventId)) {
      const getRes = await sbRest(
        `events?id=eq.${encodeURIComponent(eventId)}&select=id,impact_metrics&limit=1`
      );
      if (getRes && getRes.ok) {
        const rows = (await getRes.json()) as Array<{
          id: string;
          impact_metrics: { registeredCount?: number } | null;
        }>;
        if (rows[0]) {
          const nextCount = Number(rows[0].impact_metrics?.registeredCount || 0) + 1;
          await sbRest(`events?id=eq.${encodeURIComponent(eventId)}`, {
            method: 'PATCH',
            body: JSON.stringify({
              impact_metrics: { ...(rows[0].impact_metrics || {}), registeredCount: nextCount },
            }),
          });
          revalidatePath('/ex-changeable');
          return NextResponse.json({ ok: true, registeredCount: nextCount });
        }
      }
    }

    // Fallback for static showcase event registration — record audit log in Supabase
    await sbRest('audit_logs', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        action: 'event_interest_registered',
        resource_type: 'event',
        resource_id: eventId,
        details: { registeredAt: new Date().toISOString() },
      }),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Event action failed' },
      { status: 400 }
    );
  }
}
