import { NextRequest, NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { disconnectSocialPlatform } from '@/lib/social/connections-store';
import { SocialPlatform } from '@/lib/social/manager';

export async function POST(req: NextRequest) {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { platform?: SocialPlatform | 'meta' };
  const target = body.platform || 'meta';

  if (target === 'meta') {
    await Promise.all([
      disconnectSocialPlatform('facebook'),
      disconnectSocialPlatform('instagram'),
    ]);
  } else {
    await disconnectSocialPlatform(target);
  }

  return NextResponse.json({ ok: true });
}
