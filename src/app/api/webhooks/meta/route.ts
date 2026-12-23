import { NextRequest, NextResponse } from 'next/server';
import { getMetaConfig, verifyMetaWebhookSignature } from '@/lib/social/meta';
import { recordMetaWebhookEvent } from '@/lib/social/connections-store';

/**
 * Official Meta Webhook Verification Endpoint (GET)
 * Compatible with Meta App Dashboard & Meta Social Technologies MCP `devtools_webhook_manage`.
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get('hub.mode');
  const token = sp.get('hub.verify_token');
  const challenge = sp.get('hub.challenge');

  const cfg = getMetaConfig();
  if (!cfg.verifyToken) {
    return NextResponse.json(
      { error: 'META_WEBHOOK_VERIFY_TOKEN is not configured on the server.' },
      { status: 503 }
    );
  }

  if (mode === 'subscribe' && token === cfg.verifyToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { 'Content-Type': 'text/plain' },
    });
  }

  return NextResponse.json({ error: 'Webhook verification failed.' }, { status: 403 });
}

/**
 * Official Meta Webhook Event Receiver (POST)
 * Verifies X-Hub-Signature-256 and logs events (including `devtools_webhook_test` payloads).
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const sigHeader = req.headers.get('x-hub-signature-256');
  const cfg = getMetaConfig();

  if (!cfg.appSecret && process.env.NODE_ENV === 'production' && process.env.VITEST !== 'true') {
    return NextResponse.json(
      { error: 'META_APP_SECRET is not configured on the server.' },
      { status: 503 }
    );
  }

  const signatureVerified = cfg.appSecret
    ? verifyMetaWebhookSignature(rawBody, sigHeader, cfg.appSecret)
    : false;

  if (cfg.appSecret && !signatureVerified) {
    return NextResponse.json({ error: 'Invalid X-Hub-Signature-256' }, { status: 401 });
  }

  let parsed: Record<string, unknown> = {};
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    parsed = { raw: rawBody.slice(0, 500) };
  }

  const objectType = typeof parsed.object === 'string' ? parsed.object : 'unknown';
  const entryCount = Array.isArray(parsed.entry) ? parsed.entry.length : 0;
  const eventSummary = `${objectType} webhook received (${entryCount} entry item${entryCount === 1 ? '' : 's'})`;

  await recordMetaWebhookEvent({
    objectType,
    eventSummary,
    signatureVerified,
    payload: parsed,
  });

  return NextResponse.json({ received: true, signatureVerified, objectType });
}
