import type { NextConfig } from "next";

/**
 * Next.js Configuration with SEO Optimizations
 * 
 * Includes:
 * - Image optimization for external domains
 * - Compression and performance settings
 * - Security headers
 * - SEO-friendly redirects and rewrites
 */
const nextConfig: NextConfig = {
  /* Image Configuration for SEO */
  images: {
    formats: ['image/avif', 'image/webp'],
    domains: ['booki11partners.com'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'booki11partners.com',
        port: '',
        pathname: '/**',
      },
    ],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },

  /* Compression */
  compress: true,

  /* Trailing Slash for SEO consistency */
  trailingSlash: false,

  /* Power Page Extensions */
  pageExtensions: ['tsx', 'ts', 'jsx', 'js'],

  /* React Strict Mode */
  reactStrictMode: true,

  /* Production Source Maps (disabled for performance) */
  productionBrowserSourceMaps: false,

  /* Experimental Features */
  // experimental: {
  //   optimizeCss: true, // Disabled - requires 'critters' package
  // },

  /* Output File Tracing */
  outputFileTracingRoot: process.cwd(),

  /* Webpack Configuration */
  webpack: (config, { isServer }) => {
    // Ignore 'fs' module in client-side bundles
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
      };
    }
    return config;
  },

  /* Headers for SEO and Security */
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
        ],
      },
    ];
  },

  /* Redirects for SEO (example) */
  async redirects() {
    return [
      // Add redirects as needed for SEO
      // {
      //   source: '/old-path',
      //   destination: '/new-path',
      //   permanent: true, // 301 redirect
      // },
    ];
  },
};

export default nextConfig;
