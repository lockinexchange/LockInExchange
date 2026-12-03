import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand/config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/explore',
          '/nearby',
          '/nepal/exchanges',
          '/nepal/give-away',
          '/matches',
          '/community-exchange',
          '/business-exchange',
          '/ex-changeable',
          '/exchange-vault',
          '/exp',
          '/csr',
          '/how-it-works',
          '/about',
          '/founding-exchangers',
        ],
        disallow: ['/admin', '/api/', '/guest/manage', '/exchange', '/profile'],
      },
    ],
    sitemap: `${BRAND.url}/sitemap.xml`,
  };
}
