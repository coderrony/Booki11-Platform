import { MetadataRoute } from 'next';

/**
 * Robots.txt Configuration for Search Engine Crawlers
 * Controls which pages should be crawled
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://booki11.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/login',
          '/register',
          '/otp-verification',
          '/verify-email',
          '/forgot-password',
          '/bets',
          '/my-bets',
          '/messages',
          '/bank',
          '/payment-methods',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/api/',
          '/login',
          '/register',
          '/otp-verification',
          '/verify-email',
          '/forgot-password',
          '/bets',
          '/my-bets',
          '/messages',
          '/bank',
          '/payment-methods',
        ],
        crawlDelay: 0,
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: [
          '/api/',
          '/login',
          '/register',
          '/otp-verification',
          '/verify-email',
          '/forgot-password',
          '/bets',
          '/my-bets',
          '/messages',
          '/bank',
          '/payment-methods',
        ],
        crawlDelay: 0,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

