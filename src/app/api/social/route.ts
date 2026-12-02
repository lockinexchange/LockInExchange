import { NextRequest, NextResponse } from 'next/server';
import {
  getSocialAccountStatuses,
  INITIAL_SOCIAL_POSTS,
  SocialPlatform,
  SocialPostItem,
  SocialPostStatus,
} from '@/lib/social/manager';
import { hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';

const globalForSocial = globalThis as unknown as { __socialPosts?: SocialPostItem[] };
const socialPosts: SocialPostItem[] = globalForSocial.__socialPosts ?? [...INITIAL_SOCIAL_POSTS];
if (process.env.NODE_ENV !== 'production') {
  globalForSocial.__socialPosts = socialPosts;
}

export async function GET() {
  return NextResponse.json({
    accounts: getSocialAccountStatuses(),
    posts: socialPosts,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    role?: AdminRole;
    platforms?: SocialPlatform[];
    contentType?: SocialPostItem['contentType'];
    caption?: string;
    hashtags?: string[];
    scheduledFor?: string;
    ugcConsentVerified?: boolean;
  };

  const role: AdminRole = body.role || 'social_media_manager';
  if (!hasPermission([role], 'social:manage')) {
    return NextResponse.json({ error: `Role "${role}" is not authorized to manage social content.` }, { status: 403 });
  }

  if (!body.caption || !body.platforms?.length) {
    return NextResponse.json({ error: 'Caption and at least one platform are required.' }, { status: 400 });
  }

  const newPost: SocialPostItem = {
    id: `sp-${Date.now()}`,
    platforms: body.platforms,
    contentType: body.contentType || 'image',
    caption: body.caption,
    hashtags: body.hashtags || ['#LockInExchange'],
    status: 'pending_approval',
    ugcConsentVerified: Boolean(body.ugcConsentVerified),
    scheduledFor: body.scheduledFor,
    createdBy: role,
    createdAt: new Date().toISOString(),
  };

  socialPosts.unshift(newPost);
  return NextResponse.json({ post: newPost }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    role?: AdminRole;
    postId: string;
    nextStatus: SocialPostStatus;
  };

  const role: AdminRole = body.role || 'social_media_manager';
  if (!hasPermission([role], 'social:manage')) {
    return NextResponse.json({ error: `Role "${role}" is not authorized.` }, { status: 403 });
  }

  const post = socialPosts.find((p) => p.id === body.postId);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  if (body.nextStatus === 'published') {
    const accounts = getSocialAccountStatuses();
    const missing = post.platforms.filter(
      (pl) => accounts.find((a) => a.platform === pl)?.connectionStatus !== 'connected'
    );
    if (missing.length > 0) {
      post.status = 'failed';
      post.publishLog = `Blocked: Official OAuth credentials not connected for ${missing.join(', ')}.`;
      return NextResponse.json(
        {
          post,
          error: post.publishLog,
        },
        { status: 409 }
      );
    }
  }

  post.status = body.nextStatus;
  if (body.nextStatus === 'approved') {
    post.approvedBy = role;
  }
  return NextResponse.json({ post });
}
