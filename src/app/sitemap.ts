import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://lockinexchange.com';
  const routes = [
    '',
    '/explore',
    '/list',
    '/community-exchange',
    '/business-exchange',
    '/ex-changeable',
    '/school',
    '/exs',
    '/founding-exchangers',
    '/legal',
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === '' || route === '/explore' ? 'hourly' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}
