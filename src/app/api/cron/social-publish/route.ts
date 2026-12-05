import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { getSocialPostsStore, publishSocialPostLive } from '@/lib/social/posts-store';

/**
 * Scheduled Social Post Auto-Publisher (Vercel Cron or Manual Admin Trigger).
 * Finds posts with status === 'scheduled' whose scheduledFor <= now and publishes them.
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
  const duePosts = getSocialPostsStore().filter(
    (p) => p.status === 'scheduled' && p.scheduledFor && new Date(p.scheduledFor).getTime() <= now
  );

  const results = [];
  for (const post of duePosts) {
    const res = await publishSocialPostLive(post);
    results.push({ id: post.id, ok: res.ok, publishedIds: res.publishedIds, errors: res.errors });
  }

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    dueCount: duePosts.length,
    results,
  });
}
