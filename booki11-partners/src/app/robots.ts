import { MetadataRoute } from 'next';

/**
 * Robots.txt configuration for Booki11 Partners
 * Optimized for betting affiliate platform SEO
 */
export default function robots(): MetadataRoute.Robots {
  const baseUrl = 'https://booki11partners.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/about-us',
          '/contact-us',
          '/privacy-policy',
          '/terms-and-conditions',
          '/sign-in',
          '/sign-up',
        ],
        disallow: [
          '/api/*',
          '/admin/*',
          '/partner/*',
          '/support/*',
          '/*.json',
          '/forgot-password',
          '/reset-password',
          '/otp-verification',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/about-us',
          '/contact-us',
          '/privacy-policy',
          '/terms-and-conditions',
          '/sign-in',
          '/sign-up',
        ],
        disallow: ['/api/*', '/admin/*', '/partner/*', '/support/*'],
        crawlDelay: 1,
      },
      {
        userAgent: 'Googlebot-Image',
        allow: ['/public/*', '/*.png', '/*.jpg', '/*.jpeg', '/*.svg', '/*.webp'],
        disallow: ['/api/*'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}

