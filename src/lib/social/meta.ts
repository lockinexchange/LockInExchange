import crypto from 'crypto';
import { BRAND } from '@/lib/brand/config';

export const META_GRAPH_VERSION = 'v21.0';
export const META_GRAPH_BASE = `https://graph.facebook.com/${META_GRAPH_VERSION}`;

export const META_OAUTH_SCOPES = [
  'pages_show_list',
  'pages_read_engagement',
  'pages_manage_posts',
  'instagram_basic',
  'instagram_content_publish',
] as const;

export function getMetaConfig() {
  const appId = process.env.META_APP_ID?.trim() || '';
  const appSecret = process.env.META_APP_SECRET?.trim() || '';
  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN?.trim() || '';
  const redirectUri = `${BRAND.url}/api/social/meta/callback`;
  const webhookUrl = `${BRAND.url}/api/webhooks/meta`;
  return {
    appId,
    appSecret,
    verifyToken,
    redirectUri,
    webhookUrl,
    isConfigured: Boolean(appId && appSecret),
  };
}

function deriveAesKey(secretOverride?: string): Buffer {
  const raw =
    secretOverride ||
    process.env.SOCIAL_TOKEN_ENCRYPTION_KEY ||
    process.env.GUEST_TOKEN_PEPPER ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    'dev-fallback-secret-key';
  return crypto.createHash('sha256').update(raw).digest();
}

/**
 * Encrypts sensitive OAuth tokens at rest using AES-256-GCM.
 */
export function encryptSecret(plaintext: string, secretOverride?: string): string {
  const key = deriveAesKey(secretOverride);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`;
}

export function decryptSecret(ciphertext: string, secretOverride?: string): string {
  const parts = ciphertext.split('.');
  if (parts.length !== 3) throw new Error('Invalid encrypted token format.');
  const [ivB64, tagB64, dataB64] = parts;
  const key = deriveAesKey(secretOverride);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ivB64, 'base64url'));
  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataB64, 'base64url')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Builds the official Meta OAuth dialog URL for Facebook Page + Instagram Business publishing.
 */
export function buildMetaOAuthUrl(state: string, appIdOverride?: string): string {
  const cfg = getMetaConfig();
  const appId = appIdOverride || cfg.appId;
  const params = new URLSearchParams({
    client_id: appId,
    redirect_uri: cfg.redirectUri,
    state,
    response_type: 'code',
    scope: META_OAUTH_SCOPES.join(','),
  });
  return `https://www.facebook.com/${META_GRAPH_VERSION}/dialog/oauth?${params.toString()}`;
}

/**
 * Timing-safe verification of Meta's X-Hub-Signature-256 webhook header.
 */
export function verifyMetaWebhookSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecretOverride?: string
): boolean {
  const secret = appSecretOverride || getMetaConfig().appSecret;
  if (!secret || !signatureHeader || !signatureHeader.startsWith('sha256=')) {
    return false;
  }
  const provided = signatureHeader.slice('sha256='.length);
  const expected = crypto.createHmac('sha256', secret).update(rawBody, 'utf8').digest('hex');
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export interface MetaManagedPage {
  pageId: string;
  pageName: string;
  pageAccessToken: string;
  instagramAccount?: {
    id: string;
    username?: string;
    name?: string;
  };
}

/**
 * Exchanges an OAuth authorization code for a long-lived token and fetches
 * the user's Facebook Pages + linked Instagram Business Accounts.
 */
export async function exchangeMetaCodeForPages(code: string): Promise<{
  pages: MetaManagedPage[];
  expiresInSeconds?: number;
}> {
  const cfg = getMetaConfig();
  if (!cfg.isConfigured) {
    throw new Error('META_APP_ID and META_APP_SECRET are not configured.');
  }

  // Step 1: Exchange code for short-lived user token
  const tokenParams = new URLSearchParams({
    client_id: cfg.appId,
    client_secret: cfg.appSecret,
    redirect_uri: cfg.redirectUri,
    code,
  });
  const shortRes = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`);
  const shortData = await shortRes.json();
  if (!shortRes.ok || !shortData.access_token) {
    throw new Error(shortData?.error?.message || 'Meta OAuth code exchange failed.');
  }

  // Step 2: Upgrade to 60-day long-lived user token
  const longParams = new URLSearchParams({
    grant_type: 'fb_exchange_token',
    client_id: cfg.appId,
    client_secret: cfg.appSecret,
    fb_exchange_token: shortData.access_token,
  });
  const longRes = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${longParams.toString()}`);
  const longData = await longRes.json();
  const userToken: string = longData.access_token || shortData.access_token;
  const expiresInSeconds: number | undefined = longData.expires_in || shortData.expires_in;

  // Step 3: Fetch managed Facebook Pages & linked Instagram Business Accounts
  const pagesRes = await fetch(
    `${META_GRAPH_BASE}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username,name}&access_token=${encodeURIComponent(userToken)}`
  );
  const pagesData = await pagesRes.json();
  if (!pagesRes.ok) {
    throw new Error(pagesData?.error?.message || 'Unable to fetch Facebook Pages.');
  }

  const rawPages = Array.isArray(pagesData.data) ? pagesData.data : [];
  const pages: MetaManagedPage[] = rawPages.map(
    (p: {
      id: string;
      name: string;
      access_token: string;
      instagram_business_account?: { id: string; username?: string; name?: string };
    }) => ({
      pageId: p.id,
      pageName: p.name,
      pageAccessToken: p.access_token,
      instagramAccount: p.instagram_business_account,
    })
  );

  return { pages, expiresInSeconds };
}

/**
 * Publishes a post to a connected Facebook Page via official Meta Graph API.
 */
export async function publishToFacebookPage(params: {
  pageId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string;
}): Promise<{ id: string }> {
  const endpoint = params.mediaUrl
    ? `${META_GRAPH_BASE}/${encodeURIComponent(params.pageId)}/photos`
    : `${META_GRAPH_BASE}/${encodeURIComponent(params.pageId)}/feed`;

  const body = new URLSearchParams({
    access_token: params.pageAccessToken,
  });
  if (params.mediaUrl) {
    body.set('url', params.mediaUrl);
    body.set('caption', params.caption);
  } else {
    body.set('message', params.caption);
  }

  const res = await fetch(endpoint, { method: 'POST', body });
  const data = await res.json();
  if (!res.ok || (!data.id && !data.post_id)) {
    throw new Error(data?.error?.message || 'Facebook Page publish failed.');
  }
  return { id: data.post_id || data.id };
}

/**
 * Publishes an image post to a connected Instagram Business Account via official Meta Graph API.
 * Uses the 2-step media container -> media_publish workflow.
 */
export async function publishToInstagramBusiness(params: {
  igUserId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string;
}): Promise<{ id: string }> {
  if (!params.mediaUrl) {
    throw new Error(
      'Instagram Graph API requires a publicly reachable Image URL to publish.'
    );
  }

  // Step 1: Create Media Container
  const containerBody = new URLSearchParams({
    image_url: params.mediaUrl,
    caption: params.caption,
    access_token: params.pageAccessToken,
  });
  const containerRes = await fetch(
    `${META_GRAPH_BASE}/${encodeURIComponent(params.igUserId)}/media`,
    { method: 'POST', body: containerBody }
  );
  const containerData = await containerRes.json();
  if (!containerRes.ok || !containerData.id) {
    throw new Error(containerData?.error?.message || 'Instagram media container creation failed.');
  }

  // Step 2: Publish Container
  const publishBody = new URLSearchParams({
    creation_id: containerData.id,
    access_token: params.pageAccessToken,
  });
  const publishRes = await fetch(
    `${META_GRAPH_BASE}/${encodeURIComponent(params.igUserId)}/media_publish`,
    { method: 'POST', body: publishBody }
  );
  const publishData = await publishRes.json();
  if (!publishRes.ok || !publishData.id) {
    throw new Error(publishData?.error?.message || 'Instagram media_publish failed.');
  }

  return { id: publishData.id };
}
