import {
  INITIAL_SOCIAL_POSTS,
  SocialPostItem,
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

/**
 * Publishes a SocialPostItem to its selected connected platforms via official APIs.
 * Currently executes live Graph API publishing for connected Facebook Page & Instagram Business accounts.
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
    } else {
      errors.push(`${platform}: Official OAuth credentials not connected yet.`);
    }
  }

  if (errors.length > 0 && Object.keys(publishedIds).length === 0) {
    post.status = 'failed';
    post.publishLog = `Blocked/Failed: ${errors.join(' | ')}`;
    return { ok: false, publishedIds, errors };
  }

  if (errors.length > 0) {
    post.status = 'published';
    post.publishLog = `Partial publish — Succeeded: ${JSON.stringify(publishedIds)} | Notes: ${errors.join(' | ')}`;
    return { ok: true, publishedIds, errors };
  }

  post.status = 'published';
  post.publishLog = `Published live via Official API: ${Object.entries(publishedIds)
    .map(([k, v]) => `${k} (${v})`)
    .join(', ')}`;
  return { ok: true, publishedIds, errors: [] };
}
