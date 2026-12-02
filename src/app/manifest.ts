import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LOCK IN EXCHANGE — Global Barter Ecosystem',
    short_name: 'LOCK IN EX',
    description: 'Have Something. Need Something. Lock In an Exchange. 100% cashless barter.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0d9488',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
