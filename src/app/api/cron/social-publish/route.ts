import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { listSocialPostsAsync, publishSocialPostLive } from '@/lib/social/posts-store';
import { getAmeDashboardState, logAmeAgent, updateAmeCalendarItem } from '@/lib/ame/store';
import { getPublishingProvider } from '@/lib/ame/provider';
import { ensureUniqueCreativeMediaForItem } from '@/lib/ame/creative-pipeline';
import { SocialPlatform, SocialPostItem } from '@/lib/social/manager';

export const maxDuration = 60;

/**
 * Unified Autonomous Scheduler Cron:
 * Coordinates both manual Social Scheduler posts (`social_posts`) and
 * Autonomous Marketing Engine scheduled items (`ame_content_calendar`).
 */
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.get('authorization');
  const adminSession = await getServerAdminSession();

  const authorizedByCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);
  if (!authorizedByCron && !adminSession) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const now = Date.now();

  // 1. Publish due manual scheduled posts
  const allPosts = await listSocialPostsAsync();
  const dueManual = allPosts.filter(
    (p) => p.status === 'scheduled' && p.scheduledFor && new Date(p.scheduledFor).getTime() <= now
  );
  const manualResults = [];
  for (const post of dueManual) {
    const res = await publishSocialPostLive(post);
    manualResults.push({ id: post.id, ok: res.ok, publishedIds: res.publishedIds, errors: res.errors });
  }

  // 2. Publish due AME autonomous calendar items (respecting Emergency Pause & Autonomous flag)
  const ameState = await getAmeDashboardState();
  const ameResults = [];
  if (
    ameState.settings?.autonomous_enabled &&
    !ameState.settings?.emergency_paused
  ) {
    const provider = getPublishingProvider(ameState.settings.preferred_provider || 'direct_official');
    const priorityOrder: Record<string, number> = {
      instagram: 1,
      facebook: 2,
      linkedin: 3,
      youtube: 4,
      tiktok: 5,
    };
    const dueAme = (ameState.calendar || [])
      .filter(
        (c: { platform: string; status: string; scheduled_for?: string; provider_used?: string }) =>
          c.status === 'SCHEDULED' &&
          // LinkedIn Company Page is managed manually in LinkedIn UI (no API posting required).
          c.platform !== 'linkedin' &&
          !String(c.provider_used || '').endsWith('_ui') &&
          c.scheduled_for &&
          new Date(c.scheduled_for).getTime() <= now
      )
      .sort(
        (a: { platform: string }, b: { platform: string }) =>
          (priorityOrder[a.platform] ?? 9) - (priorityOrder[b.platform] ?? 9)
      );
    for (const row of dueAme.slice(0, 10)) {
      const preparedMedia = await ensureUniqueCreativeMediaForItem({
        id: row.id,
        platform: row.platform,
        pillar: row.pillar,
        format: row.format,
        aspect_ratio: row.aspect_ratio,
        template_id: row.template_id,
        title: row.title,
        caption: row.caption,
        media_url: row.media_url,
      });
      const postPayload: SocialPostItem = {
        id: row.id,
        platforms: [row.platform as SocialPlatform],
        contentType: row.format as SocialPostItem['contentType'],
        caption: row.caption,
        hashtags: row.hashtags || [],
        mediaUrl: preparedMedia.mediaUrl,
        status: 'approved',
        ugcConsentVerified: true,
        createdBy: 'ame_autonomous',
        createdAt: row.created_at,
      };
      const pub = await provider.publishNow(postPayload);
      await updateAmeCalendarItem(row.id, {
        status: pub.ok ? 'PUBLISHED' : 'FAILED',
        published_at: pub.ok ? new Date().toISOString() : null,
        external_post_id: pub.externalPostId || null,
        provider_used: pub.provider,
        media_url: preparedMedia.mediaUrl,
        retry_count: pub.ok ? Number(row.retry_count || 0) : Number(row.retry_count || 0) + 1,
        qa_report: {
          ...(row.qa_report || {}),
          creativeSource: preparedMedia.source,
          lastPublishError: pub.ok ? null : pub.error || 'Publish failed',
        },
      });
      await logAmeAgent('PublishingAgent', 'cron_autonomous_publish', pub.ok ? 'ok' : 'error', {
        itemId: row.id,
        platform: row.platform,
        externalPostId: pub.externalPostId,
        error: pub.error,
      });
      ameResults.push({ id: row.id, platform: row.platform, ok: pub.ok, error: pub.error });
    }
  }

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    manualDueCount: dueManual.length,
    manualResults,
    amePaused: Boolean(ameState.settings?.emergency_paused),
    ameResults,
  });
}
