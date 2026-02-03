import type { Metadata } from 'next';
import { Inter, Noto_Sans_Bengali } from 'next/font/google';
import './globals.css';
import SessionProvider, { MySessionType } from '@/providers/SessionProvider';
import { auth } from '@/auth';
import { ConditionalLayout } from '@/components/layout/conditional-layout';
import { Toaster } from 'sonner';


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
  metadataBase: new URL('https://booki11partners.com'),
  title: {
    default: 'Booki11 Partners - Cricket Betting Affiliate Program | Earn Up to 50% Commission',
    template: '%s | Booki11 Partners',
  },
  description: 'Join Booki11 Partners affiliate program and earn up to 50% commission from cricket betting. Best P2P betting platform with instant payouts. 10K+ partners worldwide.',
  keywords: [
    'betting affiliate program',
    'cricket betting affiliate',
    'sports betting commission',
    'P2P betting partner',
    'affiliate earnings',
    'betting referral program',
    'cricket betting partner',
    'online betting affiliate',
    'booki11 partners',
  ],
  authors: [{ name: 'Booki11 Partners', url: 'https://booki11partners.com' }],
  creator: 'Booki11',
  publisher: 'Booki11 Partners',
  applicationName: 'Booki11 Partners',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://booki11partners.com',
    title: 'Booki11 Partners - Cricket Betting Affiliate Program',
    description: 'Join the best cricket betting affiliate program. Earn up to 50% commission with instant payouts. Register now and start earning!',
    siteName: 'Booki11 Partners',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Partners - Cricket Betting Affiliate Program',
        type: 'image/png',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@booki11',
    creator: '@booki11',
    title: 'Booki11 Partners - Cricket Betting Affiliate Program',
    description: 'Earn up to 50% commission with the best cricket betting affiliate program. Instant payouts & 24/7 support.',
    images: ['https://booki11partners.com/opengraph-image.png'],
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
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.svg',
    apple: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
  },
  manifest: '/manifest.webmanifest',
  alternates: {
    canonical: 'https://booki11partners.com',
  },
  other: {
    'mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-capable': 'yes',
    'apple-mobile-web-app-status-bar-style': 'black-translucent',
    'apple-mobile-web-app-title': 'Booki11 Partners',
    'msapplication-TileColor': '#10b981',
    'theme-color': '#10b981',
  },
  category: 'Sports Betting Affiliate',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();
  return (
    <html lang='en'>
      <body className={`${inter.variable} ${notoSansBengali.variable} `}>
        <div className='min-h-screen bg-gradient-to-br from-gray-900 to-gray-800'>
          <SessionProvider session={session as MySessionType | null}>
            <ConditionalLayout>
              {children}
            </ConditionalLayout>
          </SessionProvider>
          <Toaster position="top-right" richColors />
        </div>
      </body>
    </html>
  );
}
