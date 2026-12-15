import {
  INITIAL_SOCIAL_POSTS,
  SocialPlatform,
  SocialPostItem,
  SocialPostStatus,
} from '@/lib/social/manager';
import {
  getDecryptedSocialToken,
  markSocialConnectionExpired,
  updateStoredSocialToken,
} from '@/lib/social/connections-store';
import { publishToFacebookPage, publishToInstagramBusiness } from '@/lib/social/meta';
import { isDuplicateMediaUrl, isStaticFallbackUrl, listRecentlyPublishedMediaUrls } from '@/lib/ame/creative-pipeline';
import { BRAND } from '@/lib/brand/config';

const DEFAULT_SOCIAL_IMAGE_URL = `${BRAND.url}/brand/social-card-square.jpg`;

function isVideoMediaUrl(mediaUrl?: string): boolean {
  return Boolean(mediaUrl && /^https:\/\/.+\.(mp4|mov|m4v|webm)(\?.*)?$/i.test(mediaUrl.trim()));
}

function buildDynamicFallbackUrl(post: Pick<SocialPostItem, 'id' | 'caption' | 'contentType'>): string {
  const headline = encodeURIComponent(
    (post.caption.split('\n')[0] || BRAND.tagline).slice(0, 95)
  );
  const ratio = post.contentType === 'reel' || post.contentType === 'short' ? '9:16' : '4:5';
  const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidRe.test(post.id)) {
    return `${BRAND.url}/api/ame/render/${encodeURIComponent(post.id)}.png`;
  }
  return `${BRAND.url}/api/ame/render/${encodeURIComponent(post.id)}.png?ratio=${encodeURIComponent(ratio)}&headline=${headline}`;
}

function resolvePublishMediaUrl(
  post: Pick<SocialPostItem, 'id' | 'caption' | 'contentType' | 'mediaUrl'>,
  recentUrls: string[] = []
): { url: string; isVideo: boolean } {
  const raw = post.mediaUrl?.trim();
  if (isVideoMediaUrl(raw)) {
    return { url: raw!, isVideo: true };
  }
  if (
    raw &&
    /^https:\/\/.+(\.(jpg|jpeg|png)|\/api\/ame\/render\/)/i.test(raw) &&
    !isStaticFallbackUrl(raw) &&
    !isDuplicateMediaUrl(raw, recentUrls)
  ) {
    return { url: raw, isVideo: false };
  }
  // Never fall back to a single repetitive static square image when we can generate a post-specific PNG
  const dynamicUrl = buildDynamicFallbackUrl(post);
  if (!isDuplicateMediaUrl(dynamicUrl, recentUrls)) {
    return { url: dynamicUrl, isVideo: false };
  }
  return {
    url: `${dynamicUrl}${dynamicUrl.includes('?') ? '&' : '?'}v=${Date.now()}`,
    isVideo: false,
  };
}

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

  const isShortForm = post.contentType === 'reel' || post.contentType === 'short';
  const recentUrls = await listRecentlyPublishedMediaUrls(15);
  const resolvedMedia = resolvePublishMediaUrl(post, recentUrls);
  void DEFAULT_SOCIAL_IMAGE_URL;

  // Build effective platform list:
  // When publishing a Reel/Short with a video URL (e.g. created for TikTok or Instagram),
  // automatically syndicate to connected Instagram Reels (which auto-cross-posts to Facebook)
  // and YouTube Shorts so short-form videos are never siloed on TikTok alone.
  const targetPlatforms: SocialPlatform[] = [...post.platforms];
  if (isShortForm && resolvedMedia.isVideo) {
    if (!targetPlatforms.includes('instagram')) {
      const igConnected = await getDecryptedSocialToken('instagram');
      if (igConnected) targetPlatforms.push('instagram');
    }
    if (!targetPlatforms.includes('youtube')) {
      const ytConnected = await getDecryptedSocialToken('youtube');
      if (ytConnected) targetPlatforms.push('youtube');
    }
  }

  for (const platform of targetPlatforms) {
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
          mediaUrl: post.mediaUrl ? resolvedMedia.url : undefined,
          isVideo: resolvedMedia.isVideo,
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
          mediaUrl: resolvedMedia.url,
          isReel: isShortForm && resolvedMedia.isVideo,
        });
        publishedIds.instagram = res.id;

        // Automatically cross-post to the connected Facebook Page when posting to Instagram
        // (supports both Instagram Reels -> Facebook Page Video/Reel and Images -> Facebook Photo).
        if (!targetPlatforms.includes('facebook') && !publishedIds.facebook) {
          const fbToken = await getDecryptedSocialToken('facebook');
          if (fbToken) {
            try {
              const fbRes = await publishToFacebookPage({
                pageId: fbToken.pageId || fbToken.accountId,
                pageAccessToken: fbToken.accessToken,
                caption: fullCaption,
                mediaUrl: resolvedMedia.url,
                isVideo: resolvedMedia.isVideo,
              });
              publishedIds.facebook = fbRes.id;
            } catch (fbErr) {
              errors.push(
                `facebook (auto cross-post): ${fbErr instanceof Error ? fbErr.message : 'Cross-post failed'}`
              );
            }
          }
        }
      } catch (err) {
        errors.push(`instagram: ${err instanceof Error ? err.message : 'Publish failed'}`);
      }
    } else if (platform === 'linkedin') {
      const tokenData = await getDecryptedSocialToken('linkedin');
      if (!tokenData) {
        errors.push('linkedin: Account not connected. Click "Connect LinkedIn Company Page" in Admin.');
        continue;
      }
      const targetOrgUrn = tokenData.pageId?.startsWith('urn:li:organization:')
        ? tokenData.pageId
        : tokenData.accountId?.startsWith('urn:li:organization:')
          ? tokenData.accountId
          : null;
      if (!targetOrgUrn || !tokenData.scopes.includes('w_organization_social')) {
        errors.push(
          'linkedin: Company Page permission (w_organization_social) is required so posts do not go to your personal profile. Connect a dedicated LinkedIn Community Management API app in Admin.'
        );
        continue;
      }
      try {
        const liRestHeaders = {
          Authorization: `Bearer ${tokenData.accessToken}`,
          'Content-Type': 'application/json',
          'LinkedIn-Version': '202504',
          'X-Restli-Protocol-Version': '2.0.0',
        };
        let restImageUrn: string | null = null;
        let mediaBuf: ArrayBuffer | null = null;
        let mediaContentType = 'image/png';
        if (!resolvedMedia.isVideo && resolvedMedia.url) {
          try {
            const imgRes = await fetch(resolvedMedia.url, { cache: 'no-store' });
            if (imgRes.ok) {
              mediaBuf = await imgRes.arrayBuffer();
              mediaContentType = imgRes.headers.get('content-type') || 'image/png';
              const initRes = await fetch('https://api.linkedin.com/rest/images?action=initializeUpload', {
                method: 'POST',
                headers: liRestHeaders,
                body: JSON.stringify({
                  initializeUploadRequest: { owner: targetOrgUrn },
                }),
              });
              const initData = await initRes.json().catch(() => ({}));
              const uploadUrl = initData?.value?.uploadUrl;
              const imageUrn = initData?.value?.image;
              if (initRes.ok && uploadUrl && imageUrn) {
                const putRes = await fetch(uploadUrl, {
                  method: 'PUT',
                  headers: {
                    Authorization: `Bearer ${tokenData.accessToken}`,
                    'Content-Type': mediaContentType,
                  },
                  body: mediaBuf,
                });
                if (putRes.ok) restImageUrn = imageUrn;
              }
            }
          } catch {
            // non-fatal: fall back cleanly
          }
        }

        const restPostBody: Record<string, unknown> = {
          author: targetOrgUrn,
          commentary: fullCaption,
          visibility: 'PUBLIC',
          distribution: {
            feedDistribution: 'MAIN_FEED',
            targetEntities: [],
            thirdPartyDistributionChannels: [],
          },
          lifecycleState: 'PUBLISHED',
          isReshareDisabledByAuthor: false,
        };
        if (restImageUrn) {
          restPostBody.content = {
            media: {
              title: post.caption.split('\n')[0].slice(0, 80) || 'Babbal Exchange',
              id: restImageUrn,
            },
          };
        }

        const liRes = await fetch('https://api.linkedin.com/rest/posts', {
          method: 'POST',
          headers: liRestHeaders,
          body: JSON.stringify(restPostBody),
        });
        if (liRes.ok) {
          const liData = await liRes.json().catch(() => ({}));
          publishedIds.linkedin = liRes.headers.get('x-restli-id') || liData.id || 'published';
        } else if (liRes.status === 404 || liRes.status === 426) {
          // Fallback to /v2/ugcPosts while strictly preserving targetOrgUrn as author
          let v2AssetUrn: string | null = null;
          if (mediaBuf) {
            try {
              const regRes = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${tokenData.accessToken}`,
                  'Content-Type': 'application/json',
                  'X-Restli-Protocol-Version': '2.0.0',
                },
                body: JSON.stringify({
                  registerUploadRequest: {
                    recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
                    owner: targetOrgUrn,
                    serviceRelationships: [
                      { relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' },
                    ],
                  },
                }),
              });
              const regData = await regRes.json().catch(() => ({}));
              const uploadUrl =
                regData?.value?.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']?.uploadUrl;
              const registeredAsset = regData?.value?.asset;
              if (regRes.ok && uploadUrl && registeredAsset) {
                const putRes = await fetch(uploadUrl, {
                  method: 'PUT',
                  headers: {
                    Authorization: `Bearer ${tokenData.accessToken}`,
                    'Content-Type': mediaContentType,
                  },
                  body: mediaBuf,
                });
                if (putRes.ok) v2AssetUrn = registeredAsset;
              }
            } catch {
              // non-fatal text fallback
            }
          }
          const shareContent = v2AssetUrn
            ? {
                shareCommentary: { text: fullCaption },
                shareMediaCategory: 'IMAGE',
                media: [
                  {
                    status: 'READY',
                    media: v2AssetUrn,
                    title: { text: post.caption.split('\n')[0].slice(0, 80) || 'Babbal Exchange' },
                  },
                ],
              }
            : {
                shareCommentary: { text: fullCaption },
                shareMediaCategory: 'NONE',
              };
          const v2Res = await fetch('https://api.linkedin.com/v2/ugcPosts', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${tokenData.accessToken}`,
              'Content-Type': 'application/json',
              'X-Restli-Protocol-Version': '2.0.0',
            },
            body: JSON.stringify({
              author: targetOrgUrn,
              lifecycleState: 'PUBLISHED',
              specificContent: {
                'com.linkedin.ugc.ShareContent': shareContent,
              },
              visibility: {
                'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
              },
            }),
          });
          const v2Data = await v2Res.json().catch(() => ({}));
          if (!v2Res.ok) {
            throw new Error(v2Data.message || `LinkedIn API error (${v2Res.status})`);
          }
          publishedIds.linkedin = v2Data.id || v2Res.headers.get('x-restli-id') || 'published';
        } else {
          const liData = await liRes.json().catch(() => ({}));
          throw new Error(liData.message || `LinkedIn REST API error (${liRes.status})`);
        }
      } catch (err) {
        errors.push(`linkedin: ${err instanceof Error ? err.message : 'Publish failed'}`);
      }
    } else if (platform === 'youtube') {
      const tokenData = await getDecryptedSocialToken('youtube');
      if (!tokenData) {
        errors.push('youtube: Account not connected. Click "Connect YouTube (Shorts)" in Admin.');
        continue;
      }
      if (!post.mediaUrl) {
        errors.push('youtube: Missing MP4 video URL. Automatic video synthesis failed before publish.');
        continue;
      }
      try {
        let accessToken = tokenData.accessToken;
        let refreshToken: string | null = null;
        try {
          const parsed = JSON.parse(tokenData.accessToken) as {
            access_token?: string;
            refresh_token?: string | null;
          };
          if (parsed.access_token) accessToken = parsed.access_token;
          refreshToken = parsed.refresh_token || null;
        } catch {
          // legacy raw token
        }

        // Refresh Google access token if refresh_token is available
        if (refreshToken && process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET) {
          const refRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_id: process.env.YOUTUBE_CLIENT_ID.trim(),
              client_secret: process.env.YOUTUBE_CLIENT_SECRET.trim(),
              refresh_token: refreshToken,
              grant_type: 'refresh_token',
            }),
          });
          const refData = await refRes.json().catch(() => ({}));
          if (refRes.ok && refData.access_token) {
            accessToken = refData.access_token;
            const expiresAtIso = refData.expires_in
              ? new Date(Date.now() + Number(refData.expires_in) * 1000).toISOString()
              : null;
            await updateStoredSocialToken({
              platform: 'youtube',
              rawAccessToken: JSON.stringify({
                access_token: accessToken,
                refresh_token: refreshToken,
              }),
              expiresAtIso,
            });
          } else if (!refRes.ok) {
            if (refData?.error === 'invalid_grant') {
              await markSocialConnectionExpired('youtube');
            }
            throw new Error(
              refData?.error_description ||
                refData?.error ||
                'YouTube OAuth refresh failed — reconnect YouTube in Admin.'
            );
          }
        }

        const videoRes = await fetch(post.mediaUrl, { cache: 'no-store' });
        if (!videoRes.ok) {
          throw new Error(`Could not fetch video from Media URL (${videoRes.status}).`);
        }
        const rawCt = (videoRes.headers.get('content-type') || '').toLowerCase();
        if (rawCt.startsWith('image/')) {
          throw new Error(
            `YouTube requires a video (MP4/MOV), got ${rawCt}. Re-run MP4 video synthesis before publishing.`
          );
        }
        const contentType = rawCt.startsWith('video/') ? rawCt.split(';')[0] : 'video/mp4';
        const videoBytes = await videoRes.arrayBuffer();

        const baseTitle = post.caption.split('\n')[0].slice(0, 88).trim() || 'Babbal Exchange';
        const title = baseTitle.toLowerCase().includes('#shorts')
          ? baseTitle
          : `${baseTitle} #Shorts`;
        const description = fullCaption.toLowerCase().includes('#shorts')
          ? fullCaption
          : `${fullCaption}\n\n#Shorts`;

        // Step 1: Initiate resumable YouTube Data API v3 upload
        const initRes = await fetch(
          'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json; charset=UTF-8',
              'X-Upload-Content-Length': String(videoBytes.byteLength),
              'X-Upload-Content-Type': contentType,
            },
            body: JSON.stringify({
              snippet: {
                title,
                description,
                categoryId: '22',
              },
              status: {
                privacyStatus: 'public',
                selfDeclaredMadeForKids: false,
              },
            }),
          }
        );

        const uploadUrl = initRes.headers.get('location');
        if (!initRes.ok || !uploadUrl) {
          const errJson = await initRes.json().catch(() => ({}));
          throw new Error(errJson?.error?.message || `YouTube upload init failed (${initRes.status})`);
        }

        // Step 2: Upload video bytes
        const upRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': contentType,
            'Content-Length': String(videoBytes.byteLength),
          },
          body: videoBytes,
        });
        const upData = await upRes.json().catch(() => ({}));
        if (!upRes.ok || !upData.id) {
          throw new Error(upData?.error?.message || `YouTube video upload failed (${upRes.status})`);
        }
        publishedIds.youtube = `https://youtube.com/shorts/${upData.id}`;
      } catch (err) {
        errors.push(`youtube: ${err instanceof Error ? err.message : 'Upload failed'}`);
      }
    } else if (platform === 'tiktok') {
      const tokenData = await getDecryptedSocialToken('tiktok');
      if (!tokenData) {
        errors.push('tiktok: Not connected. Click "Connect TikTok" in Admin -> Social Connections.');
        continue;
      }
      if (!post.mediaUrl || !isVideoMediaUrl(post.mediaUrl)) {
        errors.push('tiktok: TikTok Content Posting API requires a valid MP4 video URL.');
        continue;
      }
      try {
        let accessToken = tokenData.accessToken;
        let refreshToken: string | null = null;
        let openId: string | null = tokenData.accountId || null;
        try {
          const parsed = JSON.parse(tokenData.accessToken) as {
            access_token?: string;
            refresh_token?: string | null;
            open_id?: string | null;
          };
          if (parsed.access_token) accessToken = parsed.access_token;
          refreshToken = parsed.refresh_token || null;
          if (parsed.open_id) openId = parsed.open_id;
        } catch {
          // legacy raw token
        }

        if (refreshToken && process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET) {
          const refRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
              client_key: process.env.TIKTOK_CLIENT_KEY.trim(),
              client_secret: process.env.TIKTOK_CLIENT_SECRET.trim(),
              grant_type: 'refresh_token',
              refresh_token: refreshToken,
            }),
          });
          const refData = await refRes.json().catch(() => ({}));
          if (refRes.ok && refData.access_token) {
            accessToken = refData.access_token;
            const newRefresh = refData.refresh_token || refreshToken;
            const expiresAtIso = refData.expires_in
              ? new Date(Date.now() + Number(refData.expires_in) * 1000).toISOString()
              : null;
            await updateStoredSocialToken({
              platform: 'tiktok',
              rawAccessToken: JSON.stringify({
                access_token: accessToken,
                refresh_token: newRefresh,
                open_id: refData.open_id || openId,
              }),
              expiresAtIso,
            });
          }
        }

        const videoRes = await fetch(post.mediaUrl, { cache: 'no-store' });
        if (!videoRes.ok) {
          throw new Error(`Could not fetch TikTok video asset (${videoRes.status}).`);
        }
        const videoBytes = await videoRes.arrayBuffer();
        const byteLength = videoBytes.byteLength;

        const initPublish = async (privacyLevel: 'PUBLIC_TO_EVERYONE' | 'SELF_ONLY') => {
          const r = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json; charset=UTF-8',
            },
            body: JSON.stringify({
              post_info: {
                title: fullCaption.slice(0, 2200),
                privacy_level: privacyLevel,
                disable_duet: false,
                disable_comment: false,
                disable_stitch: false,
              },
              source_info: {
                source: 'FILE_UPLOAD',
                video_size: byteLength,
                chunk_size: byteLength,
                total_chunk_count: 1,
              },
            }),
          });
          const d = await r.json().catch(() => ({}));
          return { ok: r.ok, status: r.status, data: d };
        };

        let initAttempt = await initPublish('PUBLIC_TO_EVERYONE');
        if (
          (!initAttempt.ok || initAttempt.data?.error?.code !== 'ok') &&
          String(initAttempt.data?.error?.code || '').includes('unaudited')
        ) {
          initAttempt = await initPublish('SELF_ONLY');
        }

        const errCode = initAttempt.data?.error?.code;
        const uploadUrl = initAttempt.data?.data?.upload_url;
        const publishId = initAttempt.data?.data?.publish_id;
        if (!initAttempt.ok || (errCode && errCode !== 'ok') || !uploadUrl || !publishId) {
          throw new Error(
            initAttempt.data?.error?.message ||
              `TikTok publish init failed (${errCode || initAttempt.status}).`
          );
        }

        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            'Content-Type': 'video/mp4',
            'Content-Length': String(byteLength),
            'Content-Range': `bytes 0-${byteLength - 1}/${byteLength}`,
          },
          body: videoBytes,
        });
        if (!putRes.ok) {
          throw new Error(`TikTok binary upload failed (${putRes.status}).`);
        }
        publishedIds.tiktok = publishId;
      } catch (err) {
        errors.push(`tiktok: ${err instanceof Error ? err.message : 'Upload failed'}`);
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
