import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cricket Matches - Live Betting Odds & Scores',
  description: 'Browse all live and upcoming cricket matches on Booki11. Get the best betting odds for IPL, T20, ODI, Test matches. Live scores and real-time updates.',
  keywords: [
    'cricket matches',
    'live cricket betting',
    'cricket betting odds',
    'IPL matches',
    'T20 matches',
    'cricket live scores',
    'upcoming cricket matches',
  ],
  alternates: {
    canonical: 'https://booki11.com/matches',
  },
  openGraph: {
    title: 'Live Cricket Matches - Best Betting Odds | Booki11',
    description: 'Explore all live and upcoming cricket matches. Place bets with the best odds on IPL, T20 World Cup, and international cricket.',
    url: 'https://booki11.com/matches',
    siteName: 'Booki11',
    type: 'website',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Cricket Matches',
      },
    ],
  },
};

function MatchesPage() {
  return (
    <div className="container">
      <h1> MatchesPage </h1>
    </div>
  );
}

export default MatchesPage;