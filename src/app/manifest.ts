import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand/config';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${BRAND.name} — Global Exchange Ecosystem`,
    short_name: BRAND.shortName,
    description: BRAND.tagline,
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
