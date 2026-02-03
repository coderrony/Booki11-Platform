import { MetadataRoute } from 'next';

/**
 * Web App Manifest for Booki11 Partners
 * Provides PWA capabilities and mobile optimization
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Booki11 Partners - Cricket Betting Affiliate Program',
    short_name: 'Booki11 Partners',
    description: 'Join Booki11 Partners and earn up to 50% commission from cricket betting. Best P2P betting affiliate program with instant payouts.',
    start_url: '/',
    id: '/',
    display: 'standalone',
    background_color: '#1f2937',
    theme_color: '#10b981',
    orientation: 'portrait-primary',
    scope: '/',
    lang: 'en',
    dir: 'ltr',
    icons: [
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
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
    ],
    categories: ['sports', 'finance', 'business'],
    screenshots: [
      {
        src: '/screenshot-mobile.png',
        sizes: '750x1334',
        type: 'image/png',
      },
      {
        src: '/opengraph-image.png',
        sizes: '1200x630',
        type: 'image/png',
      },
    ],
    prefer_related_applications: false,
  };
}

