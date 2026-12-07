import type { MetadataRoute } from 'next';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { store } from '@/lib/data/store';
import { listActiveDbListings } from '@/lib/data/db-listings';
import { BRAND } from '@/lib/brand/config';
import { GLOBAL_COUNTRIES } from '@/lib/regions/config';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = BRAND.url;
  const staticRoutes = [
    '',
    '/explore',
    '/nearby',
    '/matches',
    '/csr',
    '/how-it-works',
    '/about',
    '/list',
    '/community-exchange',
    '/business-exchange',
    '/exchange-vault',
    '/ex-changeable',
    '/exp',
    '/founding-exchangers',
    '/legal',
  ];

  const regionalRoutes = GLOBAL_COUNTRIES.filter((c) => c.isEnabled).flatMap((c) => [
    `/${c.slug}/exchanges`,
    `/${c.slug}/give-away`,
  ]);
  const categoryRoutes = INITIAL_CATEGORIES.map((c) => `/explore/${c.slug}`);
  const dbListings = await listActiveDbListings();
  const activePool = dbListings ?? store.listings.filter((l) => l.status === 'active');
  const listingRoutes = activePool.map((l) => `/listings/${l.id}`);

  return [...staticRoutes, ...regionalRoutes, ...categoryRoutes, ...listingRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route.startsWith('/explore') ? 'hourly' : 'weekly',
    priority: route === '' ? 1 : route.startsWith('/listings/') ? 0.7 : 0.85,
  }));
}
