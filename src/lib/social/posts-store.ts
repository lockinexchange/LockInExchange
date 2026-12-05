import {
  INITIAL_SOCIAL_POSTS,
  SocialPlatform,
  SocialPostItem,
  SocialPostStatus,
} from '@/lib/social/manager';
import { getDecryptedSocialToken } from '@/lib/social/connections-store';
import { publishToFacebookPage, publishToInstagramBusiness } from '@/lib/social/meta';

const globalForSocial = globalThis as unknown as { __socialPosts?: SocialPostItem[] };

export function getSocialPostsStore(): SocialPostItem[] {
  if (!globalForSocial.__socialPosts) {
    globalForSocial.__socialPosts = [...INITIAL_SOCIAL_POSTS];
  }
  return globalForSocial.__socialPosts;
}

function getSupabaseServerConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

interface DbSocialPostRow {
  id: string;
  platform: string;
  content_type: string;
  caption: string;
  hashtags: string[] | null;
  media_urls: string[] | null;
  approval_status: string;
  ugc_consent_verified: boolean;
  scheduled_for: string | null;
  published_at: string | null;
  created_by_agent: string | null;
  created_at: string;
}

function mapDbRowToItem(row: DbSocialPostRow): SocialPostItem {
  const platforms = row.platform
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean) as SocialPlatform[];
  const mediaUrl = Array.isArray(row.media_urls) && row.media_urls[0] ? row.media_urls[0] : undefined;
  return {
    id: row.id,
    platforms: platforms.length ? platforms : ['instagram'],
    contentType: (row.content_type || 'image') as SocialPostItem['contentType'],
    caption: row.caption,
    hashtags: Array.isArray(row.hashtags) ? row.hashtags : [],
    mediaUrl,
    hasMedia: Boolean(mediaUrl) || row.content_type !== 'text',
    status: (row.approval_status || 'pending_approval') as SocialPostStatus,
    ugcConsentVerified: Boolean(row.ugc_consent_verified),
    scheduledFor: row.scheduled_for || undefined,
    createdBy: row.created_by_agent || 'super_admin',
    createdAt: row.created_at,
  };
}

export async function listSocialPostsAsync(): Promise<SocialPostItem[]> {
  const cfg = getSupabaseServerConfig();
  if (!cfg) return getSocialPostsStore();
  try {
    const res = await fetch(`${cfg.url}/rest/v1/social_posts?select=*&order=created_at.desc`, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: 'no-store',
    });
    if (!res.ok) return getSocialPostsStore();
    const rows = (await res.json()) as DbSocialPostRow[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return getSocialPostsStore();
    }
    return [...rows.map(mapDbRowToItem), ...INITIAL_SOCIAL_POSTS];
  } catch {
    return getSocialPostsStore();
  }
}

export async function createSocialPostAsync(input: {
  platforms: SocialPlatform[];
  contentType: SocialPostItem['contentType'];
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  scheduledFor?: string;
  ugcConsentVerified: boolean;
  createdBy: string;
}): Promise<SocialPostItem> {
  const cfg = getSupabaseServerConfig();
  const status: SocialPostStatus = input.scheduledFor ? 'scheduled' : 'pending_approval';

  if (cfg) {
    try {
      const res = await fetch(`${cfg.url}/rest/v1/social_posts`, {
        method: 'POST',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=representation',
        },
        body: JSON.stringify({
          platform: input.platforms.join(','),
          content_type: input.contentType,
          caption: input.caption,
          hashtags: input.hashtags,
          media_urls: input.mediaUrl ? [input.mediaUrl] : [],
          approval_status: status,
          ugc_consent_verified: input.ugcConsentVerified,
          scheduled_for: input.scheduledFor || null,
          created_by_agent: input.createdBy,
        }),
      });
      if (res.ok) {
        const rows = (await res.json()) as DbSocialPostRow[];
        if (Array.isArray(rows) && rows[0]) {
          return mapDbRowToItem(rows[0]);
        }
      }
    } catch {
      // fall back to in-memory store
    }
  }

  const newPost: SocialPostItem = {
    id: `sp-${Date.now()}`,
    platforms: input.platforms,
    contentType: input.contentType,
    caption: input.caption,
    hashtags: input.hashtags,
    mediaUrl: input.mediaUrl,
    hasMedia: Boolean(input.mediaUrl) || input.contentType !== 'text',
    status,
    ugcConsentVerified: input.ugcConsentVerified,
    scheduledFor: input.scheduledFor,
    createdBy: input.createdBy,
    createdAt: new Date().toISOString(),
  };
  getSocialPostsStore().unshift(newPost);
  return newPost;
}

export async function updateSocialPostStatusAsync(
  postId: string,
  nextStatus: SocialPostStatus,
  scheduledFor?: string
): Promise<SocialPostItem | null> {
  const cfg = getSupabaseServerConfig();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId);

  if (cfg && isUuid) {
    try {
      const patchBody: Record<string, unknown> = { approval_status: nextStatus };
      if (scheduledFor !== undefined) patchBody.scheduled_for = scheduledFor || null;
      if (nextStatus === 'published') patchBody.published_at = new Date().toISOString();

      const res = await fetch(
        `${cfg.url}/rest/v1/social_posts?id=eq.${encodeURIComponent(postId)}`,
        {
          method: 'PATCH',
          headers: {
            apikey: cfg.serviceKey,
            Authorization: `Bearer ${cfg.serviceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
          },
          body: JSON.stringify(patchBody),
        }
      );
      if (res.ok) {
        const rows = (await res.json()) as DbSocialPostRow[];
        if (Array.isArray(rows) && rows[0]) {
          return mapDbRowToItem(rows[0]);
        }
      }
    } catch {
      // fall through
    }
  }

  const post = getSocialPostsStore().find((p) => p.id === postId);
  if (!post) return null;
  post.status = nextStatus;
  if (scheduledFor !== undefined) post.scheduledFor = scheduledFor;
  return post;
}

export async function deleteSocialPostAsync(postId: string): Promise<boolean> {
  const cfg = getSupabaseServerConfig();
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(postId);
  if (cfg && isUuid) {
    const res = await fetch(
      `${cfg.url}/rest/v1/social_posts?id=eq.${encodeURIComponent(postId)}`,
      {
        method: 'DELETE',
        headers: {
          apikey: cfg.serviceKey,
          Authorization: `Bearer ${cfg.serviceKey}`,
        },
      }
    );
    if (res.ok) return true;
  }
  const arr = getSocialPostsStore();
  const idx = arr.findIndex((p) => p.id === postId);
  if (idx === -1) return false;
  arr.splice(idx, 1);
  return true;
}

/**
 * Publishes a SocialPostItem to its selected connected platforms via official APIs.
 */
export async function publishSocialPostLive(post: SocialPostItem): Promise<{
  ok: boolean;
  publishedIds: Record<string, string>;
  errors: string[];
}> {
  const fullCaption = post.hashtags?.length
    ? `${post.caption}\n\n${post.hashtags.join(' ')}`
    : post.caption;

  const publishedIds: Record<string, string> = {};
  const errors: string[] = [];

  for (const platform of post.platforms) {
    if (platform === 'facebook') {
      const tokenData = await getDecryptedSocialToken('facebook');
      if (!tokenData) {
        errors.push('facebook: Account not connected. Click "Connect Facebook & Instagram" in Admin.');
        continue;
      }
      try {
        const res = await publishToFacebookPage({
          pageId: tokenData.pageId || tokenData.accountId,
          pageAccessToken: tokenData.accessToken,
          caption: fullCaption,
          mediaUrl: post.mediaUrl,
        });
        publishedIds.facebook = res.id;
      } catch (err) {
        errors.push(`facebook: ${err instanceof Error ? err.message : 'Publish failed'}`);
      }
    } else if (platform === 'instagram') {
      const tokenData = await getDecryptedSocialToken('instagram');
      if (!tokenData) {
        errors.push('instagram: Account not connected. Click "Connect Facebook & Instagram" in Admin.');
        continue;
      }
      try {
        const res = await publishToInstagramBusiness({
          igUserId: tokenData.accountId,
          pageAccessToken: tokenData.accessToken,
          caption: fullCaption,
          mediaUrl: post.mediaUrl,
        });
        publishedIds.instagram = res.id;
      } catch (err) {
        errors.push(`instagram: ${err instanceof Error ? err.message : 'Publish failed'}`);
      }
    } else if (platform === 'linkedin') {
      const tokenData = await getDecryptedSocialToken('linkedin');
      if (!tokenData) {
        errors.push('linkedin: Account not connected. Click "Connect LinkedIn" in Admin.');
        continue;
      }
      try {
        const liRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokenData.accessToken}`,
            'Content-Type': 'application/json',
            'X-Restli-Protocol-Version': '2.0.0',
          },
          body: JSON.stringify({
            author: tokenData.accountId,
            lifecycleState: 'PUBLISHED',
            specificContent: {
              'com.linkedin.ugc.ShareContent': {
                shareCommentary: { text: fullCaption },
                shareMediaCategory: 'NONE',
              },
            },
            visibility: {
              'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
            },
          }),
        });
        const liData = await liRes.json().catch(() => ({}));
        if (!liRes.ok) {
          throw new Error(liData.message || `LinkedIn API error (${liRes.status})`);
        }
        publishedIds.linkedin = liData.id || liRes.headers.get('x-restli-id') || 'published';
      } catch (err) {
        errors.push(`linkedin: ${err instanceof Error ? err.message : 'Publish failed'}`);
      }
    } else {
      errors.push(`${platform}: Official OAuth connection required before live publishing.`);
    }
  }

  if (errors.length > 0 && Object.keys(publishedIds).length === 0) {
    post.status = 'failed';
    post.publishLog = `Blocked/Failed: ${errors.join(' | ')}`;
    await updateSocialPostStatusAsync(post.id, 'failed');
    return { ok: false, publishedIds, errors };
  }

  post.status = 'published';
  post.publishLog =
    errors.length > 0
      ? `Partial publish — Succeeded: ${JSON.stringify(publishedIds)} | Notes: ${errors.join(' | ')}`
      : `Published live via Official API: ${Object.entries(publishedIds)
          .map(([k, v]) => `${k} (${v})`)
          .join(', ')}`;
  await updateSocialPostStatusAsync(post.id, 'published');
  return { ok: true, publishedIds, errors };
}
