import { SocialPlatform, SocialPostItem } from '@/lib/social/manager';
import { publishSocialPostLive } from '@/lib/social/posts-store';

export interface PublishResult {
  ok: boolean;
  provider: 'direct_official' | 'postiz';
  externalPostId?: string;
  error?: string;
}

export interface SocialPublishingProvider {
  readonly name: 'direct_official' | 'postiz';
  isConfigured(): boolean;
  publishNow(post: SocialPostItem): Promise<PublishResult>;
}

/**
 * Primary Provider: Direct Official APIs (Meta Graph API v21.0, LinkedIn ugcPosts,
 * YouTube Data API v3, TikTok Content Posting API) — $0 SaaS fees.
 */
export class DirectOfficialProvider implements SocialPublishingProvider {
  readonly name = 'direct_official' as const;

  isConfigured(): boolean {
    return true;
  }

  async publishNow(post: SocialPostItem): Promise<PublishResult> {
    const res = await publishSocialPostLive(post);
    const firstId = Object.values(res.publishedIds)[0];
    return {
      ok: res.ok,
      provider: this.name,
      externalPostId: firstId,
      error: res.errors.length ? res.errors.join(' | ') : undefined,
    };
  }
}

/**
 * Optional Self-Hosted Postiz Adapter (activates automatically when POSTIZ_BASE_URL
 * and POSTIZ_API_KEY are configured on the server).
 */
export class PostizProvider implements SocialPublishingProvider {
  readonly name = 'postiz' as const;

  isConfigured(): boolean {
    return Boolean(process.env.POSTIZ_BASE_URL && process.env.POSTIZ_API_KEY);
  }

  async publishNow(post: SocialPostItem): Promise<PublishResult> {
    const baseUrl = process.env.POSTIZ_BASE_URL?.replace(/\/$/, '');
    const apiKey = process.env.POSTIZ_API_KEY;
    if (!baseUrl || !apiKey) {
      return {
        ok: false,
        provider: this.name,
        error: 'Postiz is not configured (set POSTIZ_BASE_URL and POSTIZ_API_KEY after deploying infra/ame-vps/docker-compose.yml).',
      };
    }

    try {
      const res = await fetch(`${baseUrl}/public/v1/posts`, {
        method: 'POST',
        headers: {
          Authorization: apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: 'now',
          posts: post.platforms.map((platform: SocialPlatform) => ({
            integration: { id: platform },
            value: [
              {
                content: `${post.caption}\n\n${(post.hashtags || []).join(' ')}`.trim(),
                image: post.mediaUrl ? [{ path: post.mediaUrl }] : [],
              },
            ],
          })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          ok: false,
          provider: this.name,
          error: data.message || `Postiz API error (${res.status})`,
        };
      }
      return {
        ok: true,
        provider: this.name,
        externalPostId: data.id || 'postiz-queued',
      };
    } catch (err) {
      return {
        ok: false,
        provider: this.name,
        error: err instanceof Error ? err.message : 'Postiz request failed.',
      };
    }
  }
}

export function getPublishingProvider(preferred: 'direct_official' | 'postiz' = 'direct_official'): SocialPublishingProvider {
  if (preferred === 'postiz') {
    const postiz = new PostizProvider();
    if (postiz.isConfigured()) return postiz;
  }
  return new DirectOfficialProvider();
}
