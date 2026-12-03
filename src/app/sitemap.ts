import type { MetadataRoute } from 'next';
import { INITIAL_CATEGORIES } from '@/lib/data/categories';
import { store } from '@/lib/data/store';
import { BRAND } from '@/lib/brand/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = BRAND.url;
  const staticRoutes = [
    '',
    '/explore',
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

  const categoryRoutes = INITIAL_CATEGORIES.map((c) => `/explore/${c.slug}`);
  const listingRoutes = store.listings
    .filter((l) => l.status === 'active')
    .map((l) => `/listings/${l.id}`);

  return [...staticRoutes, ...categoryRoutes, ...listingRoutes].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route.startsWith('/explore') ? 'hourly' : 'weekly',
    priority: route === '' ? 1 : route.startsWith('/listings/') ? 0.7 : 0.85,
  }));
}
