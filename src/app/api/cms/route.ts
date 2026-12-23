import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminPermission } from '@/lib/auth/admin-session';
import { recordSecurityAudit } from '@/lib/auth/audit';
import { sbRest } from '@/lib/supabase/server-rest';
import { getPublicCmsState } from '@/lib/cms/store';

export async function GET(req: NextRequest) {
  const scope = req.nextUrl.searchParams.get('scope') || 'public';
  if (scope === 'admin') {
    const auth = await requireAdminPermission('communities:manage');
    if (auth.errorResponse) return auth.errorResponse;
    const [settingsRes, annRes] = await Promise.all([
      sbRest('cms_site_settings?id=eq.homepage&select=*&limit=1'),
      sbRest('cms_announcements?select=*&order=created_at.desc&limit=100'),
    ]);
    const settingsRows = settingsRes && settingsRes.ok ? await settingsRes.json() : [];
    const announcements = annRes && annRes.ok ? await annRes.json() : [];
    return NextResponse.json({
      homepage: settingsRows[0] || null,
      announcements,
    });
  }

  const pub = await getPublicCmsState();
  return NextResponse.json(pub);
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminPermission('communities:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const admin = auth.session;
  const body = (await req.json()) as Record<string, unknown>;
  const action = String(body.action || '');

  if (action === 'update_homepage') {
    const patch = {
      hero_badge: String(body.hero_badge || 'MAKE EVERY EXCHANGE BABBAL').trim(),
      hero_title: String(body.hero_title || 'Have This. Need That. EXCHANGE it.').trim(),
      hero_subtitle: String(body.hero_subtitle || '').trim(),
      primary_cta_label: String(body.primary_cta_label || 'Offer What I Have').trim(),
      primary_cta_href: String(body.primary_cta_href || '/list').trim(),
      secondary_cta_label: String(body.secondary_cta_label || 'Explore Exchanges').trim(),
      secondary_cta_href: String(body.secondary_cta_href || '/explore').trim(),
      updated_by: admin.email,
      updated_at: new Date().toISOString(),
    };
    const res = await sbRest('cms_site_settings?id=eq.homepage', {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(patch),
    });
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Failed to update homepage CMS settings.' }, { status: 400 });
    }
    revalidatePath('/');
    const rows = await res.json();
    await recordSecurityAudit({
      actorId: admin.userId,
      actorEmail: admin.email,
      actorRole: admin.roles[0],
      action: 'cms.homepage_updated',
      targetType: 'cms_site_settings',
      targetId: 'homepage',
    });
    return NextResponse.json({ ok: true, homepage: rows[0] });
  }

  if (action === 'create_announcement') {
    const title = String(body.title || '').trim();
    const text = String(body.body || '').trim();
    if (!title || !text) {
      return NextResponse.json({ error: 'Title and message body are required.' }, { status: 400 });
    }
    const res = await sbRest('cms_announcements', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({
        title,
        body: text,
        cta_label: body.cta_label ? String(body.cta_label).trim() : null,
        cta_href: body.cta_href ? String(body.cta_href).trim() : null,
        placement: String(body.placement || 'homepage_top'),
        tone: String(body.tone || 'teal'),
        status: body.status === 'published' ? 'published' : 'draft',
        priority: Number(body.priority || 10),
        starts_at: body.starts_at ? String(body.starts_at) : null,
        ends_at: body.ends_at ? String(body.ends_at) : null,
        created_by: admin.email,
      }),
    });
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Could not create announcement.' }, { status: 400 });
    }
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/ex-changeable');
    const rows = await res.json();
    return NextResponse.json({ ok: true, announcement: rows[0] }, { status: 201 });
  }

  if (action === 'update_announcement_status' && body.id) {
    const id = String(body.id);
    const status = String(body.status || 'draft');
    const res = await sbRest(`cms_announcements?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ status, updated_at: new Date().toISOString() }),
    });
    if (!res || !res.ok) {
      return NextResponse.json({ error: 'Could not update announcement status.' }, { status: 400 });
    }
    revalidatePath('/');
    revalidatePath('/explore');
    revalidatePath('/ex-changeable');
    const rows = await res.json();
    return NextResponse.json({ ok: true, announcement: rows[0] });
  }

  return NextResponse.json({ error: 'Unknown CMS action.' }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminPermission('communities:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const admin = auth.session;
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Announcement id is required.' }, { status: 400 });
  }
  const res = await sbRest(`cms_announcements?id=eq.${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  if (!res || !res.ok) {
    return NextResponse.json({ error: 'Delete failed.' }, { status: 400 });
  }
  revalidatePath('/');
  revalidatePath('/explore');
  revalidatePath('/ex-changeable');
  await recordSecurityAudit({
    actorId: admin.userId,
    actorEmail: admin.email,
    actorRole: admin.roles[0],
    action: 'cms.announcement_deleted',
    targetType: 'cms_announcements',
    targetId: id,
  });
  return NextResponse.json({ ok: true });
}
