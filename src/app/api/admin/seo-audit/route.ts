import { NextResponse } from 'next/server';
import { getServerAdminSession } from '@/lib/auth/admin-session';
import { BRAND } from '@/lib/brand/config';
import { GLOBAL_COUNTRIES } from '@/lib/regions/config';

export async function GET() {
  const session = await getServerAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const publicRoutes = [
    { path: '/', intent: 'Brand & Cashless Exchange Discovery', schema: 'Organization + WebSite', inSitemap: true, indexable: true },
    { path: '/explore', intent: 'Search Products, Services & Give Aways', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/nearby', intent: 'Local Privacy-First Nearby Exchanges', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/how-it-works', intent: 'AEO — How Barter & Give Away Works', schema: 'WebPage + FAQ', inSitemap: true, indexable: true },
    { path: '/ex-changeable', intent: 'EX Changeable Events & School Programme', schema: 'Event / Programme', inSitemap: true, indexable: true },
    { path: '/exchange-vault', intent: 'The Exchange Vault QR-Tracked Custody', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/business-exchange', intent: 'B2B Surplus Inventory & Skill Exchange', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/community-exchange', intent: 'Community & Family Swap Hub', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/csr', intent: 'CSR & Circular Community Impact', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/exp', intent: 'ExP — Non-Monetary Exchange Points', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/founding-exchangers', intent: 'First 1,000 Founding Exchangers', schema: 'WebPage', inSitemap: true, indexable: true },
    { path: '/about', intent: 'GEO Entity Authority — About Babbal Exchange', schema: 'Organization', inSitemap: true, indexable: true },
    { path: '/legal', intent: 'Terms, Privacy & Safeguarding Policy', schema: 'WebPage', inSitemap: true, indexable: true },
    ...GLOBAL_COUNTRIES.filter((c) => c.isEnabled).flatMap((c) => [
      { path: `/${c.slug}/exchanges`, intent: `Regional Exchanges (${c.name})`, schema: 'WebPage', inSitemap: true, indexable: true },
      { path: `/${c.slug}/give-away`, intent: `Regional Give Aways (${c.name})`, schema: 'WebPage', inSitemap: true, indexable: true },
    ]),
  ];

  const excludedPrivateRoutes = [
    '/admin',
    '/api/',
    '/guest/manage',
    '/exchange',
    '/profile',
  ];

  return NextResponse.json({
    canonicalDomain: BRAND.url,
    sitemapUrl: `${BRAND.url}/sitemap.xml`,
    robotsUrl: `${BRAND.url}/robots.txt`,
    totalPublicRoutes: publicRoutes.length,
    indexableRoutes: publicRoutes.filter((r) => r.indexable).length,
    excludedPrivateRoutes,
    routes: publicRoutes,
    searchConsoleNote:
      'Routes listed here are technically indexable and included in sitemap.xml. Actual Google indexing status must be verified directly in Google Search Console.',
  });
}
