import type { Metadata } from 'next';
import { Inter, Noto_Sans_Bengali } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { AuthProvider } from '@/contexts/AuthContext';
import Navbar from '@/components/Navbar/Navbar';
import Footer from '@/components/Footer/Footer';
import { HydrationErrorBoundary } from '@/components/ErrorBoundary/HydrationErrorBoundary';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/components/theme-provider';
import { OrganizationSchema, WebsiteSchema } from '@/components/SEO/StructuredData';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ['bengali'],
  weight: ['400', '500', '700'],
  variable: '--font-noto-bengali',
});
export const metadata: Metadata = {
  metadataBase: new URL('https://booki11.com'),
  title: {
    default: 'Booki11 - Global P2P Cricket Betting Platform | Live Cricket Betting',
    template: '%s | Booki11',
  },
  description: 'Booki11 is the premier global P2P cricket betting platform. Bet on live cricket matches, IPL, T20, ODI with real-time odds. Join thousands of cricket fans worldwide.',
  keywords: [
    'cricket betting',
    '1xbet',
    'bet365',
    'dream11',
    'baji',
    'melbet',
    '1xbet bangladesh',
    'P2P cricket betting',
    'live cricket betting',
    'IPL betting',
    'online earning',
    'BPL betting',
    'T20 betting',
    'online cricket betting',
    'cricket betting exchange',
    'bet on cricket',
    'cricket odds',
    'cricket betting platform',
  ],
  authors: [{ name: 'Booki11', url: 'https://booki11.com' }],
  creator: 'Booki11',
  publisher: 'Booki11',
  applicationName: 'Booki11',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://booki11.com',
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Booki11 is the premier global P2P cricket betting platform. Bet on live cricket matches, IPL, T20, ODI with real-time odds.',
    siteName: 'Booki11',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 - Global P2P Cricket Betting Platform',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@booki11',
    creator: '@booki11',
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Bet on live cricket matches with the best odds. IPL, T20 World Cup & more.',
    images: ['https://booki11.com/opengraph-image.png'],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      noimageindex: false,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
  manifest: '/manifest.webmanifest',
  alternates: {
    canonical: 'https://booki11.com',
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'Booki11',
    'msapplication-TileColor': '#00d084',
    'theme-color': '#1e293b',
  },
  category: 'sports betting',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='en'>
      <head>
        <OrganizationSchema />
        <WebsiteSchema />
      </head>
      <body
        className={`${inter.variable} ${notoSansBengali.variable}`}
        suppressHydrationWarning={true}
      >
       {/* Google Analytics start */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-K3WPC9GPWY"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-K3WPC9GPWY');
          `}
        </Script>
        {/* Google Analytics End */}
        
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <HydrationErrorBoundary>
            <AuthProvider>
              <div
                className='min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 flex flex-col'
              >
                <Navbar />
                <main className='flex-1'>{children}</main>
                <Footer />
              </div>
            </AuthProvider>
          </HydrationErrorBoundary>
          <Toaster 
            position="top-right"
            expand={true}
            richColors
            closeButton
            toastOptions={{
              style: {
                background: '#1e293b',
                border: '1px solid #334155',
                color: '#f1f5f9',
              },
              className: 'sonner-toast',
              duration: 5000,
            }}
          />
        </ThemeProvider>
      </body>
    </html>
  );
}
