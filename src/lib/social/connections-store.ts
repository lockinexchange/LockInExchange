import { SocialPlatform } from '@/lib/social/manager';
import { decryptSecret, encryptSecret } from '@/lib/social/meta';

export type ConnectionPlatform = SocialPlatform | 'google_drive';

export interface StoredSocialConnection {
  platform: ConnectionPlatform;
  display_name: string;
  account_handle: string;
  external_account_id: string;
  external_page_id: string | null;
  access_token_encrypted: string | null;
  token_expires_at: string | null;
  scopes: string[];
  connection_status: 'connected' | 'not_connected' | 'expired' | 'revoked';
  connected_by: string | null;
  updated_at: string;
}

export interface StoredWebhookEvent {
  id: string;
  object_type: string;
  event_summary: string;
  signature_verified: boolean;
  received_at: string;
}

function getSupabaseServerConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

export async function listStoredSocialConnections(): Promise<StoredSocialConnection[]> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return [];
  try {
    const res = await fetch(`${cfg.url}/rest/v1/social_connections?select=*`, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      console.error(`[social_connections] fetch failed with status ${res.status}`);
      return [];
    }
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch (err) {
    console.error('[social_connections] fetch error:', err instanceof Error ? err.message : err);
    return [];
  }
}

export async function getDecryptedSocialToken(platform: ConnectionPlatform): Promise<{
  accountId: string;
  pageId: string | null;
  accessToken: string;
  handle: string;
  scopes: string[];
} | null> {
  const all = await listStoredSocialConnections();
  const row = all.find(
    (c) => c.platform === platform && c.connection_status === 'connected' && c.access_token_encrypted
  );
  if (!row || !row.access_token_encrypted) return null;
  try {
    return {
      accountId: row.external_account_id,
      pageId: row.external_page_id,
      accessToken: decryptSecret(row.access_token_encrypted),
      handle: row.account_handle,
      scopes: Array.isArray(row.scopes) ? row.scopes : [],
    };
  } catch (err) {
    console.error(
      `[social_connections] decrypt failed for ${platform}:`,
      err instanceof Error ? err.message : err
    );
    return null;
  }
}

export async function upsertSocialConnection(params: {
  platform: ConnectionPlatform;
  displayName: string;
  accountHandle: string;
  externalAccountId: string;
  externalPageId?: string | null;
  rawAccessToken: string;
  expiresAtIso?: string | null;
  scopes: string[];
  connectedByUserId?: string | null;
}): Promise<void> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) throw new Error('Supabase server environment variables are not configured.');

  const payload = {
    platform: params.platform,
    display_name: params.displayName,
    account_handle: params.accountHandle,
    external_account_id: params.externalAccountId,
    external_page_id: params.externalPageId ?? null,
    access_token_encrypted: encryptSecret(params.rawAccessToken),
    token_expires_at: params.expiresAtIso ?? null,
    scopes: params.scopes,
    connection_status: 'connected',
    connected_by: params.connectedByUserId ?? null,
    updated_at: new Date().toISOString(),
  };

  const res = await fetch(`${cfg.url}/rest/v1/social_connections?on_conflict=platform`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Failed to store ${params.platform} connection: ${errText}`);
  }
}

export async function updateStoredSocialToken(params: {
  platform: ConnectionPlatform;
  rawAccessToken: string;
  expiresAtIso?: string | null;
}): Promise<void> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return;
  await fetch(
    `${cfg.url}/rest/v1/social_connections?platform=eq.${encodeURIComponent(params.platform)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        access_token_encrypted: encryptSecret(params.rawAccessToken),
        token_expires_at: params.expiresAtIso ?? null,
        connection_status: 'connected',
        updated_at: new Date().toISOString(),
      }),
    }
  ).catch(() => {});
}

export async function markSocialConnectionExpired(platform: ConnectionPlatform): Promise<void> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return;
  await fetch(
    `${cfg.url}/rest/v1/social_connections?platform=eq.${encodeURIComponent(platform)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        connection_status: 'expired',
        updated_at: new Date().toISOString(),
      }),
    }
  ).catch(() => {});
}

export async function disconnectSocialPlatform(platform: ConnectionPlatform): Promise<void> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return;
  await fetch(`${cfg.url}/rest/v1/social_connections?platform=eq.${encodeURIComponent(platform)}`, {
    method: 'PATCH',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      connection_status: 'not_connected',
      access_token_encrypted: null,
      updated_at: new Date().toISOString(),
    }),
  });
}

export async function recordMetaWebhookEvent(params: {
  objectType: string;
  eventSummary: string;
  signatureVerified: boolean;
  payload: unknown;
}): Promise<void> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return;
  await fetch(`${cfg.url}/rest/v1/meta_webhook_events`, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      object_type: params.objectType,
      event_summary: params.eventSummary,
      signature_verified: params.signatureVerified,
      payload: params.payload,
    }),
  }).catch(() => {});
}

export async function listRecentMetaWebhookEvents(limit = 10): Promise<StoredWebhookEvent[]> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return [];
  try {
    const res = await fetch(
      `${cfg.url}/rest/v1/meta_webhook_events?select=id,object_type,event_summary,signature_verified,received_at&order=received_at.desc&limit=${limit}`,
      {
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
        cache: 'no-store',
      }
    );
    if (!res.ok) return [];
    const rows = await res.json();
    return Array.isArray(rows) ? rows : [];
  } catch {
    return [];
  }
}
