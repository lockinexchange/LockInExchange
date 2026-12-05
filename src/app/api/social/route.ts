import { NextRequest, NextResponse } from 'next/server';
import {
  getSocialAccountStatuses,
  SocialPlatform,
  SocialPostItem,
  SocialPostStatus,
} from '@/lib/social/manager';
import {
  listRecentMetaWebhookEvents,
  listStoredSocialConnections,
} from '@/lib/social/connections-store';
import { getSocialPostsStore, publishSocialPostLive } from '@/lib/social/posts-store';
import { getMetaConfig } from '@/lib/social/meta';
import { hasPermission } from '@/lib/auth/rbac';
import { AdminRole } from '@/lib/types';

export async function GET() {
  const baseAccounts = getSocialAccountStatuses();
  const storedConnections = await listStoredSocialConnections();
  const webhookEvents = await listRecentMetaWebhookEvents(8);
  const metaCfg = getMetaConfig();

  const accounts = baseAccounts.map((acc) => {
    const dbConn = storedConnections.find((c) => c.platform === acc.platform);
    if (dbConn && dbConn.connection_status === 'connected') {
      return {
        ...acc,
        accountHandle: dbConn.account_handle || acc.accountHandle,
        connectionStatus: 'connected' as const,
        lastCheckedAt: dbConn.updated_at,
      };
    }
    return acc;
  });

  return NextResponse.json({
    accounts,
    posts: getSocialPostsStore(),
    meta: {
      isConfigured: metaCfg.isConfigured,
      redirectUri: metaCfg.redirectUri,
      webhookUrl: metaCfg.webhookUrl,
      verifyTokenConfigured: Boolean(metaCfg.verifyToken),
    },
    webhookEvents,
  });
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as {
    role?: AdminRole;
    platforms?: SocialPlatform[];
    contentType?: SocialPostItem['contentType'];
    caption?: string;
    hashtags?: string[];
    mediaUrl?: string;
    scheduledFor?: string;
    hasMedia?: boolean;
    ugcConsentVerified?: boolean;
  };

  const role: AdminRole = body.role || 'social_media_manager';
  if (!hasPermission([role], 'social:manage')) {
    return NextResponse.json(
      { error: `Role "${role}" is not authorized to manage social content.` },
      { status: 403 }
    );
  }

  if (!body.caption || !body.platforms?.length) {
    return NextResponse.json(
      { error: 'Caption and at least one platform are required.' },
      { status: 400 }
    );
  }

  const newPost: SocialPostItem = {
    id: `sp-${Date.now()}`,
    platforms: body.platforms,
    contentType: body.contentType || 'image',
    caption: body.caption,
    hashtags: body.hashtags || ['#BabbalExchange'],
    mediaUrl: body.mediaUrl?.trim() || undefined,
    hasMedia: Boolean(body.mediaUrl?.trim()) || (body.hasMedia ?? true),
    status: body.scheduledFor ? 'scheduled' : 'pending_approval',
    ugcConsentVerified: Boolean(body.ugcConsentVerified),
    scheduledFor: body.scheduledFor,
    createdBy: role,
    createdAt: new Date().toISOString(),
  };

  getSocialPostsStore().unshift(newPost);
  return NextResponse.json({ post: newPost }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as {
    role?: AdminRole;
    postId: string;
    nextStatus: SocialPostStatus;
    scheduledFor?: string;
  };

  const role: AdminRole = body.role || 'social_media_manager';
  if (!hasPermission([role], 'social:manage')) {
    return NextResponse.json({ error: `Role "${role}" is not authorized.` }, { status: 403 });
  }

  const socialPosts = getSocialPostsStore();
  const post = socialPosts.find((p) => p.id === body.postId);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
  }

  if (body.scheduledFor !== undefined) {
    post.scheduledFor = body.scheduledFor;
  }

  if (body.nextStatus === 'published') {
    const result = await publishSocialPostLive(post);
    if (!result.ok) {
      return NextResponse.json(
        {
          post,
          error: post.publishLog || result.errors.join(' | '),
        },
        { status: 409 }
      );
    }
    return NextResponse.json({ post, publishedIds: result.publishedIds });
  }

  post.status = body.nextStatus;
  if (body.nextStatus === 'approved') {
    post.approvedBy = role;
  }
  return NextResponse.json({ post });
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
  }
  const socialPosts = getSocialPostsStore();
  const idx = socialPosts.findIndex((p) => p.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }
  socialPosts.splice(idx, 1);
  return NextResponse.json({ ok: true });
}
