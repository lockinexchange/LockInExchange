import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: ['ffmpeg-static'],
  outputFileTracingIncludes: {
    '/api/cron/social-publish': ['./node_modules/ffmpeg-static/**/*'],
    '/api/admin/ame': ['./node_modules/ffmpeg-static/**/*'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  async redirects() {
    return [
      // 1-hop Permanent HTTP 301 Domain Migration: lockinexchange.com -> www.babbalexchange.com
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'lockinexchange.com' }],
        destination: 'https://www.babbalexchange.com/:path*',
        statusCode: 301,
      },
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.lockinexchange.com' }],
        destination: 'https://www.babbalexchange.com/:path*',
        statusCode: 301,
      },
      // Legacy route redirects (permanent 301)
      {
        source: '/exs',
        destination: '/exp',
        statusCode: 301,
      },
      {
        source: '/school',
        destination: '/ex-changeable#school',
        statusCode: 301,
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(self), microphone=(), geolocation=(self)',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
