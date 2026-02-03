import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'My Bets',
  description: 'View and manage your cricket bets on Booki11.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function MyBetsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

