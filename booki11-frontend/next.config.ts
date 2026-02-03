import type { NextConfig } from "next";

// Determine API URL based on environment
const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const isProduction = process.env.NODE_ENV === 'production';

const nextConfig: NextConfig = {
  async rewrites() {
    // Only use rewrites in development (production uses direct API calls)
    if (isProduction) {
      return [];
    }
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/api/:path*',
      },
    ];
  },
  
  // Security headers with SEO optimization
  async headers() {
    // Build connect-src based on environment
    const connectSrc = isProduction
      ? "connect-src 'self' https://api.booki11.com wss://api.booki11.com https://*.booki11.com"
      : "connect-src 'self' http://localhost:8000 ws://localhost:8000 https://api.booki11.com wss://api.booki11.com";
    
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()'
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data:",
              connectSrc,
              "frame-ancestors 'self'",
              "base-uri 'self'",
              "form-action 'self'"
            ].join('; ')
          }
        ],
      },
    ];
  },
  
  // SEO & Performance Optimization
  reactStrictMode: true,
  
  // Compiler optimizations for production
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? {
      exclude: ['error', 'warn'],
    } : false,
  },
  
  // Experimental features for better performance and SEO
  experimental: {
    optimizePackageImports: ['lucide-react', '@radix-ui/react-icons'],
    // Optimize server components
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },

  // Turbopack configuration
  turbopack: {
    root: process.cwd(),
  },
  
  // Image optimization for better Core Web Vitals
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'flagcdn.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.sportmonks.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'booki11.com',
        port: '',
        pathname: '/**',
      }
    ],
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },
  
  // Compression for faster loading
  compress: true,
  
  // Generate ETags for caching
  generateEtags: true,
  
  // Production source maps for debugging (can be disabled for smaller builds)
  productionBrowserSourceMaps: false,
  
  // Trailing slash configuration (better for SEO consistency)
  trailingSlash: false,
  
  // Power page caching
  poweredByHeader: false,
};

export default nextConfig;
