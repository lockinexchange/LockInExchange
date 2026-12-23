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
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(`TikTok OAuth: ${errParam}`)}`
    );
  }

  const code = sp.get('code');
  const state = sp.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_tiktok_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'Invalid or expired TikTok OAuth state. Please try connecting again.'
      )}`
    );
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY?.trim() || '';
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET?.trim() || '';
  const redirectUri = `${BRAND.url}/api/social/tiktok/callback`;
  const session = await getServerAdminSession();
  if (!session || !hasPermission(session.roles, 'social:manage')) {
    return NextResponse.json({ error: 'Unauthorized or missing social:manage permission.' }, { status: 401 });
  }

  try {
    const tokenRes = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'TikTok token exchange failed.');
    }

    // Fetch creator display info if permitted (non-fatal fallback)
    let accountHandle = '@babbalexchange';
    let displayName = 'TikTok Official';
    try {
      const infoRes = await fetch(
        'https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name,username',
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
      );
      const infoData = await infoRes.json().catch(() => ({}));
      const u = infoData?.data?.user;
      if (u?.username) accountHandle = `@${String(u.username).replace(/^@/, '')}`;
      if (u?.display_name) displayName = String(u.display_name);
    } catch {
      // keep fallback handle
    }

    const tokenBundle = JSON.stringify({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
      open_id: tokenData.open_id || null,
    });

    const expiresAtIso = tokenData.expires_in
      ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
      : null;

    await upsertSocialConnection({
      platform: 'tiktok',
      displayName,
      accountHandle,
      externalAccountId: tokenData.open_id || 'tiktok-account',
      rawAccessToken: tokenBundle,
      expiresAtIso,
      scopes: ['user.info.basic', 'video.publish', 'video.upload'],
      connectedByUserId: session?.userId ?? null,
    });

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_connected=${encodeURIComponent(
        'Connected TikTok Official (@babbalexchange) via Login Kit!'
      )}`
    );
    res.cookies.set('babbal_tiktok_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        err instanceof Error ? err.message : 'TikTok connection failed.'
      )}`
    );
  }
}
