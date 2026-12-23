import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { hasPermission } from '@/lib/auth/rbac';
import { exchangeMetaCodeForPages, META_OAUTH_SCOPES } from '@/lib/social/meta';
import { upsertSocialConnection } from '@/lib/social/connections-store';
import { BRAND } from '@/lib/brand/config';

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const errorParam = sp.get('error_description') || sp.get('error');
  if (errorParam) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(errorParam)}`
    );
  }

  const code = sp.get('code');
  const state = sp.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get('babbal_meta_oauth_state')?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
        'Invalid or expired Meta OAuth state. Please try connecting again.'
      )}`
    );
  }

  const session = await getServerAdminSession();
  if (!session || !hasPermission(session.roles, 'social:manage')) {
    return NextResponse.json({ error: 'Unauthorized or missing social:manage permission.' }, { status: 401 });
  }

  try {
    const { pages, expiresInSeconds } = await exchangeMetaCodeForPages(code);
    if (pages.length === 0) {
      return NextResponse.redirect(
        `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(
          'No Facebook Pages were granted. Please grant access to at least one Facebook Page during Meta sign-in.'
        )}`
      );
    }

    const primaryPage = pages[0];
    const expiresAtIso = expiresInSeconds
      ? new Date(Date.now() + expiresInSeconds * 1000).toISOString()
      : null;

    // 1. Store Facebook Page connection
    await upsertSocialConnection({
      platform: 'facebook',
      displayName: 'Facebook Page',
      accountHandle: primaryPage.pageName,
      externalAccountId: primaryPage.pageId,
      externalPageId: primaryPage.pageId,
      rawAccessToken: primaryPage.pageAccessToken,
      expiresAtIso,
      scopes: [...META_OAUTH_SCOPES],
      connectedByUserId: session?.userId ?? null,
    });

    // 2. Store linked Instagram Business Account if present
    const pageWithIg = pages.find((p) => p.instagramAccount?.id) || primaryPage;
    if (pageWithIg.instagramAccount?.id) {
      await upsertSocialConnection({
        platform: 'instagram',
        displayName: 'Instagram Business',
        accountHandle: pageWithIg.instagramAccount.username
          ? `@${pageWithIg.instagramAccount.username}`
          : pageWithIg.instagramAccount.name || 'Instagram Business',
        externalAccountId: pageWithIg.instagramAccount.id,
        externalPageId: pageWithIg.pageId,
        rawAccessToken: pageWithIg.pageAccessToken,
        expiresAtIso,
        scopes: [...META_OAUTH_SCOPES],
        connectedByUserId: session?.userId ?? null,
      });
    }

    const res = NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_connected=${encodeURIComponent(
        pageWithIg.instagramAccount?.id
          ? `Connected Facebook (${primaryPage.pageName}) & Instagram (@${pageWithIg.instagramAccount.username || pageWithIg.instagramAccount.id})`
          : `Connected Facebook Page (${primaryPage.pageName}). Link an Instagram Business Account to your Page to also enable Instagram publishing.`
      )}`
    );
    res.cookies.set('babbal_meta_oauth_state', '', { maxAge: 0, path: '/' });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Meta OAuth connection failed.';
    return NextResponse.redirect(
      `${BRAND.url}/admin?tab=social&meta_error=${encodeURIComponent(msg)}`
    );
  }
}
