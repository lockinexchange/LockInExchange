import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { upsertSocialConnection } from '@/lib/social/connections-store';
import { BRAND } from '@/lib/brand/config';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const errParam = sp.get('error_description') || sp.get('error');
  if (errParam) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(`YouTube OAuth: ${errParam}`)}`
    );
  }

  const code = sp.get('code');
  const state = sp.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_youtube_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'Invalid or expired YouTube OAuth state. Please try connecting again.'
      )}`
    );
  }

  const clientId = process.env.YOUTUBE_CLIENT_ID?.trim() || '';
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET?.trim() || '';
  const redirectUri = `${BRAND.url}/api/social/youtube/callback`;
  const session = await getServerAdminSession();
  if (!session || !hasPermission(session.roles, 'social:manage')) {
    return NextResponse.json({ error: 'Unauthorized or missing social:manage permission.' }, { status: 401 });
  }

  try {
    // 1. Exchange authorization code for access + refresh tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_description || tokenData.error || 'Google OAuth token exchange failed.'
      );
    }

    // 2. Fetch connected YouTube Channel details
    const chanRes = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const chanData = await chanRes.json().catch(() => ({}));
    const channel = Array.isArray(chanData.items) ? chanData.items[0] : null;
    const channelId = channel?.id || 'youtube-channel';
    const channelTitle = channel?.snippet?.title || 'Babbal Exchange YouTube';

    // Store JSON bundle with both access_token and refresh_token encrypted at rest
    const tokenBundle = JSON.stringify({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
    });

    const expiresAtIso = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
      : null;

    await upsertSocialConnection({
      platform: 'youtube',
      displayName: 'YouTube Channel',
      accountHandle: channelTitle,
      externalAccountId: channelId,
      rawAccessToken: tokenBundle,
      expiresAtIso,
      scopes: [
        'https://www.googleapis.com/auth/youtube.upload',
        'https://www.googleapis.com/auth/youtube.readonly',
      ],
      connectedByUserId: session?.userId ?? null,
    });

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_connected=${encodeURIComponent(
        `Connected YouTube Channel (${channelTitle})! Ready to publish YouTube Shorts.`
      )}`
    );
    res.cookies.set('babbal_youtube_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        err instanceof Error ? err.message : 'YouTube connection failed.'
      )}`
    );
  }
}
