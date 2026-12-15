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
import {
  createSocialPostAsync,
  deleteSocialPostAsync,
  listSocialPostsAsync,
  publishSocialPostLive,
  updateSocialPostStatusAsync,
} from '@/lib/social/posts-store';
import { getMetaConfig } from '@/lib/social/meta';
import { hasPermission } from '@/lib/auth/rbac';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { AdminRole } from '@/lib/types';

export async function GET() {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const [baseAccounts, storedConnections, webhookEvents, posts] = await Promise.all([
    Promise.resolve(getSocialAccountStatuses()),
    listStoredSocialConnections(),
    listRecentMetaWebhookEvents(8),
    listSocialPostsAsync(),
  ]);
  const metaCfg = getMetaConfig();

  const accounts = baseAccounts.map((acc) => {
    const dbConn = storedConnections.find((c) => c.platform === acc.platform);
    if (dbConn && (dbConn.connection_status === 'connected' || dbConn.connection_status === 'expired')) {
      const hasOrgScope = Array.isArray(dbConn.scopes) && dbConn.scopes.includes('w_organization_social');
      const isLinkedinMemberOnly = acc.platform === 'linkedin' && !hasOrgScope;
      return {
        ...acc,
        accountHandle: dbConn.account_handle || acc.accountHandle,
        connectionStatus: isLinkedinMemberOnly ? 'needs_reconnect' : dbConn.connection_status,
        note: isLinkedinMemberOnly
          ? 'Connected to personal profile only (w_member_social). Publishing blocked until a dedicated LinkedIn Community Management API app (w_organization_social) is connected.'
          : undefined,
        lastCheckedAt: dbConn.updated_at,
      };
    }
    return acc;
  });

  return NextResponse.json({
    accounts,
    posts,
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
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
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

  const post = await createSocialPostAsync({
    platforms: body.platforms,
    contentType: body.contentType || 'image',
    caption: body.caption,
    hashtags: body.hashtags || ['#BabbalExchange'],
    mediaUrl: body.mediaUrl?.trim() || undefined,
    scheduledFor: body.scheduledFor,
    ugcConsentVerified: Boolean(body.ugcConsentVerified),
    createdBy: role,
  });

  return NextResponse.json({ post }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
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

  const allPosts = await listSocialPostsAsync();
  const post = allPosts.find((p) => p.id === body.postId);
  if (!post) {
    return NextResponse.json({ error: 'Post not found' }, { status: 404 });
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

  const updated = await updateSocialPostStatusAsync(body.postId, body.nextStatus, body.scheduledFor);
  return NextResponse.json({ post: updated || post });
}

export async function DELETE(req: NextRequest) {
  const admin = await getServerAdminSession();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get('id');
  if (!id) {
    return NextResponse.json({ error: 'Post id is required.' }, { status: 400 });
  }
  const ok = await deleteSocialPostAsync(id);
  if (!ok) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
