import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/explore', '/community-exchange', '/business-exchange', '/ex-changeable', '/school', '/exs', '/founding-exchangers'],
        disallow: ['/admin', '/api/', '/guest/manage', '/exchange', '/profile'],
      },
    ],
    sitemap: 'https://lockinexchange.com/sitemap.xml',
  };
}
