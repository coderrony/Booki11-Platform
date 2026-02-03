import { Metadata } from 'next';
import PromotionalSlider from '@/components/PromotionalSlider/PromotionalSlider';
import EventsSection from '@/components/EventsSection/EventsSection';
import GlobalOffersSection from '@/components/GlobalOffersSection/GlobalOffersSection';

export const metadata: Metadata = {
  title: 'Booki11 - Global P2P Cricket Betting Platform | Live Cricket Betting',
  description: 'Booki11 is the premier global P2P cricket betting platform. Bet on live cricket matches, IPL, T20, ODI with real-time odds. Join thousands of cricket fans betting safely.',
  alternates: {
    canonical: 'https://booki11.com',
  },
  openGraph: {
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Bet on live cricket matches with the best odds. IPL, BPL, T20 World Cup, and more. Safe, secure, instant withdrawals.',
    url: 'https://booki11.com',
    type: 'website',
    siteName: 'Booki11',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 - Global P2P Cricket Betting Platform',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Booki11 - Global P2P Cricket Betting Platform',
    description: 'Bet on live cricket matches with the best odds. IPL, BPL, T20 World Cup. Safe & secure.',
    images: ['https://booki11.com/opengraph-image.png'],
  },
};

function HomePage() {
  return (
    <>
      <section className="w-full bg-gray-900 py-8">
        <div className="container">
          <PromotionalSlider />
        </div>
      </section>

      <section className="w-full bg-gray-800 py-12">
        <div className="container">
          <div className="mb-8">
            <h3 className="text-3xl font-bold text-gray-100 mb-2">
              Cricket Matches
            </h3>
            <p className="text-gray-400">
              Place your bets on live and upcoming cricket matches
            </p>
          </div>
          <EventsSection limit={6} />
        </div>
      </section>

      {/* Global Betting Marketplace */}
      <GlobalOffersSection title="Live Betting Marketplace" showMatchLink={true} />
    </>
  );
}

export default HomePage;
