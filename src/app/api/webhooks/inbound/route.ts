import { NextRequest, NextResponse } from 'next/server';
import { sbRest } from '@/lib/supabase/server-rest';
import { analyzeSchoolThread } from '@/lib/schools/thread-analyzer';

/**
 * Inbound Email Reply Webhook (POST /api/webhooks/inbound)
 * Accepts inbound school replies from Resend / email forwarding webhooks.
 * Protected by optional INBOUND_WEBHOOK_SECRET header/query check when configured.
 * Automatically matches the school, runs AI Thread Analysis, and updates outreach_stage.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.INBOUND_WEBHOOK_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === 'production' && process.env.VITEST !== 'true') {
      return NextResponse.json(
        { error: 'INBOUND_WEBHOOK_SECRET is not configured.' },
        { status: 503 }
      );
    }
  } else {
    const provided =
      req.headers.get('x-inbound-secret') || req.nextUrl.searchParams.get('secret') || '';
    if (provided !== secret) {
      return NextResponse.json({ error: 'Unauthorized webhook request' }, { status: 401 });
    }
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const rawFrom = String(body.from || body.sender || body.from_email || '').trim();
    const emailMatch = rawFrom.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const fromEmail = (emailMatch ? emailMatch[0] : rawFrom).toLowerCase();
    const subject = String(body.subject || '(No Subject)').trim();
    const textBody = String(body.text || body.body || body.html || '').trim();

    if (!fromEmail || !textBody) {
      return NextResponse.json({ error: 'from and text/body are required' }, { status: 400 });
    }

    const findRes = await sbRest(
      `nepal_school_prospects?select=id,official_name,contact_person_name,outreach_stage&official_email=ilike.${encodeURIComponent(fromEmail)}&limit=1`
    );
    const matches = findRes && findRes.ok ? await findRes.json() : [];
    const school = matches[0];
    if (!school) {
      return NextResponse.json({ ok: true, matched: false, message: 'No matching school prospect for sender.' });
    }

    const histRes = await sbRest(
      `school_outreach_emails?school_id=eq.${encodeURIComponent(school.id)}&select=direction,from_email,recipient_email,subject,body,created_at&order=created_at.asc`
    );
    const prior = histRes && histRes.ok ? await histRes.json() : [];
    const nowIso = new Date().toISOString();
    const allMsgs = [
      ...prior,
      { direction: 'inbound' as const, from_email: fromEmail, subject, body: textBody, created_at: nowIso },
    ];
    const analysis = await analyzeSchoolThread(allMsgs, school.official_name, school.contact_person_name);

    await sbRest('school_outreach_emails', {
      method: 'POST',
      body: JSON.stringify({
        school_id: school.id,
        direction: 'inbound',
        from_email: fromEmail,
        recipient_email: process.env.EMAIL_FROM || 'hello@mail.babbalexchange.com',
        template_key: 'inbound_reply',
        language: 'en',
        subject,
        body: textBody,
        delivery_status: 'delivered',
        ai_summary: analysis.summary,
        ai_intent: analysis.intent,
        opportunity_score: analysis.opportunity_score,
        needs_reply: analysis.needs_reply,
        detected_dates: analysis.detected_dates,
        suggested_reply: analysis.suggested_reply,
        sent_by: fromEmail,
        sent_at: nowIso,
      }),
    });

    const patch: Record<string, unknown> = { updated_at: nowIso };
    if (analysis.recommended_stage) patch.outreach_stage = analysis.recommended_stage;
    if (analysis.intent === 'OPT_OUT') {
      patch.opted_out = true;
      patch.do_not_contact = true;
    }
    await sbRest(`nepal_school_prospects?id=eq.${encodeURIComponent(school.id)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });

    return NextResponse.json({
      ok: true,
      matched: true,
      schoolId: school.id,
      analysis,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Inbound webhook error' },
      { status: 500 }
    );
  }
}
