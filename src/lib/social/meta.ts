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
  'business_management',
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
    process.env.SOCIAL_TOKEN_ENCRYPTION_KEY?.trim() ||
    (process.env.NODE_ENV === 'test' || process.env.VITEST === 'true'
      ? 'vitest-only-social-encryption-key'
      : process.env.NODE_ENV === 'development'
        ? process.env.GUEST_TOKEN_PEPPER?.trim()
        : undefined);
  if (!raw) {
    throw new Error('SOCIAL_TOKEN_ENCRYPTION_KEY is required and not configured.');
  }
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
    auth_type: 'rerequest',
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
  const pageFields = 'id,name,access_token,instagram_business_account{id,username,name}';
  const pagesRes = await fetch(
    `${META_GRAPH_BASE}/me/accounts?fields=${encodeURIComponent(pageFields)}&limit=50&access_token=${encodeURIComponent(userToken)}`
  );
  const pagesData = await pagesRes.json();
  if (!pagesRes.ok) {
    throw new Error(pagesData?.error?.message || 'Unable to fetch Facebook Pages.');
  }

  type RawMetaPage = {
    id: string;
    name: string;
    access_token?: string;
    instagram_business_account?: { id: string; username?: string; name?: string };
  };

  let rawPages: RawMetaPage[] = Array.isArray(pagesData.data) ? pagesData.data : [];

  // Fallback for Business Portfolio-owned Pages (common with Facebook Login for Business)
  if (rawPages.length === 0) {
    const bizFields = `id,name,owned_pages{${pageFields}},client_pages{${pageFields}}`;
    const bizRes = await fetch(
      `${META_GRAPH_BASE}/me/businesses?fields=${encodeURIComponent(bizFields)}&access_token=${encodeURIComponent(userToken)}`
    );
    const bizData = await bizRes.json().catch(() => ({ data: [] }));
    const businesses = Array.isArray(bizData.data) ? bizData.data : [];
    const collected: RawMetaPage[] = [];
    for (const biz of businesses) {
      const owned = Array.isArray(biz?.owned_pages?.data) ? biz.owned_pages.data : [];
      const client = Array.isArray(biz?.client_pages?.data) ? biz.client_pages.data : [];
      collected.push(...owned, ...client);
    }
    rawPages = collected.filter((p) => p?.id && p?.access_token);
  }

  const pages: MetaManagedPage[] = rawPages
    .filter((p) => Boolean(p.access_token))
    .map((p) => ({
      pageId: p.id,
      pageName: p.name,
      pageAccessToken: p.access_token as string,
      instagramAccount: p.instagram_business_account,
    }));

  if (pages.length === 0) {
    const permRes = await fetch(
      `${META_GRAPH_BASE}/me/permissions?access_token=${encodeURIComponent(userToken)}`
    );
    const permData = await permRes.json().catch(() => ({ data: [] }));
    const granted = Array.isArray(permData.data)
      ? permData.data
          .filter((d: { status?: string }) => d.status === 'granted')
          .map((d: { permission?: string }) => d.permission)
          .join(', ')
      : 'none';
    throw new Error(
      `Meta returned 0 Pages (granted scopes: ${granted || 'none'}). Ensure your Facebook profile has Full Control of the Page inside Business Portfolio Settings -> Pages.`
    );
  }

  return { pages, expiresInSeconds };
}

/**
 * Publishes a post, photo, or Reel/video to a connected Facebook Page via official Meta Graph API.
 */
export async function publishToFacebookPage(params: {
  pageId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string;
  isVideo?: boolean;
}): Promise<{ id: string }> {
  const isVideo =
    Boolean(params.isVideo) ||
    Boolean(params.mediaUrl && /\.(mp4|mov|m4v|webm)(\?.*)?$/i.test(params.mediaUrl.trim()));

  const endpoint = isVideo && params.mediaUrl
    ? `${META_GRAPH_BASE}/${encodeURIComponent(params.pageId)}/videos`
    : params.mediaUrl
      ? `${META_GRAPH_BASE}/${encodeURIComponent(params.pageId)}/photos`
      : `${META_GRAPH_BASE}/${encodeURIComponent(params.pageId)}/feed`;

  const body = new URLSearchParams({
    access_token: params.pageAccessToken,
  });
  if (isVideo && params.mediaUrl) {
    body.set('file_url', params.mediaUrl);
    body.set('description', params.caption);
  } else if (params.mediaUrl) {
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
 * Publishes an image or Reel (9:16 video) to a connected Instagram Business Account via official Meta Graph API.
 * Uses the 2-step media container -> status polling -> media_publish workflow.
 */
export async function publishToInstagramBusiness(params: {
  igUserId: string;
  pageAccessToken: string;
  caption: string;
  mediaUrl?: string;
  isReel?: boolean;
}): Promise<{ id: string }> {
  if (!params.mediaUrl) {
    throw new Error(
      'Instagram Graph API requires a publicly reachable Image or Video URL to publish.'
    );
  }

  const isVideoUrl = /\.(mp4|mov|m4v|webm)(\?.*)?$/i.test(params.mediaUrl.trim());
  const publishAsReel = Boolean(params.isReel && isVideoUrl) || isVideoUrl;

  // Step 1: Create Media Container (REELS for video, image_url for image)
  const containerBody = new URLSearchParams({
    caption: params.caption,
    access_token: params.pageAccessToken,
  });
  if (publishAsReel) {
    containerBody.set('media_type', 'REELS');
    containerBody.set('video_url', params.mediaUrl);
    containerBody.set('share_to_feed', 'true');
  } else {
    containerBody.set('image_url', params.mediaUrl);
  }

  const containerRes = await fetch(
    `${META_GRAPH_BASE}/${encodeURIComponent(params.igUserId)}/media`,
    { method: 'POST', body: containerBody }
  );
  const containerData = await containerRes.json();
  if (!containerRes.ok || !containerData.id) {
    throw new Error(containerData?.error?.message || 'Instagram media container creation failed.');
  }

  // Step 1b: Poll container status until Meta finishes downloading & processing the image/Reel
  const maxAttempts = publishAsReel ? 20 : 10;
  const pollDelayMs = publishAsReel ? 2500 : 1500;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, pollDelayMs));
    const statusRes = await fetch(
      `${META_GRAPH_BASE}/${encodeURIComponent(containerData.id)}?fields=status_code,status&access_token=${encodeURIComponent(params.pageAccessToken)}`
    );
    const statusData = await statusRes.json().catch(() => ({}));
    if (statusData.status_code === 'FINISHED' || statusData.status_code === 'PUBLISHED') {
      break;
    }
    if (statusData.status_code === 'ERROR' || statusData.status_code === 'EXPIRED') {
      throw new Error(
        statusData.status || `Instagram media container processing failed (${statusData.status_code}).`
      );
    }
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
