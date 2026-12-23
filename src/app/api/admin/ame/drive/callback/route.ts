import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { getGoogleDriveOAuthConfig } from '@/lib/ame/google-drive';
import { upsertSocialConnection } from '@/lib/social/connections-store';
import { logAmeAgent } from '@/lib/ame/store';
import { BRAND } from '@/lib/brand/config';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const errParam = sp.get('error_description') || sp.get('error');
  if (errParam) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=ame&meta_error=${encodeURIComponent(`Google Drive OAuth: ${errParam}`)}`
    );
  }

  const code = sp.get('code');
  const state = sp.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_drive_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=ame&meta_error=${encodeURIComponent(
        'Invalid or expired Google Drive OAuth state. Please try again.'
      )}`
    );
  }

  const cfg = getGoogleDriveOAuthConfig();
  const session = await getServerAdminSession();
  if (!session || !hasPermission(session.roles, 'social:manage')) {
    return NextResponse.json({ error: 'Unauthorized or missing social:manage permission.' }, { status: 401 });
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || tokenData.error || 'Google Drive token exchange failed.');
    }

    const tokenBundle = JSON.stringify({
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || null,
    });

    await upsertSocialConnection({
      platform: 'google_drive',
      displayName: 'Google Drive AME Library',
      accountHandle: `Folder ${cfg.rootFolderId.slice(0, 10)}...`,
      externalAccountId: cfg.rootFolderId,
      rawAccessToken: tokenBundle,
      expiresAtIso: tokenData.expires_in
        ? new Date(Date.now() + Number(tokenData.expires_in) * 1000).toISOString()
        : null,
      scopes: ['https://www.googleapis.com/auth/drive'],
      connectedByUserId: session?.userId ?? null,
    });

    await logAmeAgent('MarketingOperationsAgent', 'google_drive_connected', 'ok', {
      rootFolderId: cfg.rootFolderId,
    });

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=ame&meta_connected=${encodeURIComponent(
        'Connected Google Drive AME Creative Library! You can now bootstrap folders and save creatives directly to Drive.'
      )}`
    );
    res.cookies.set('babbal_drive_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=ame&meta_error=${encodeURIComponent(
        err instanceof Error ? err.message : 'Google Drive connection failed.'
      )}`
    );
  }
}
