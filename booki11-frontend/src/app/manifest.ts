import { MetadataRoute } from 'next';

/**
 * Web App Manifest for PWA Support
 * Enables installation on mobile devices and improves SEO
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Booki11 - Global P2P Cricket Betting Platform',
    short_name: 'Booki11',
    description: 'Global P2P cricket betting platform. Bet on live cricket matches, IPL, T20, ODI with real-time odds.',
    start_url: '/',
    id: '/',
    display: 'standalone',
    background_color: '#111827',
    theme_color: '#00d084',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/logo.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
    screenshots: [
      {
        src: '/opengraph-image.png',
        sizes: '1200x630',
        type: 'image/png',
      },
    ],
    categories: ['sports', 'entertainment'],
    lang: 'en',
    dir: 'ltr',
    scope: '/',
    prefer_related_applications: false,
  };
}

