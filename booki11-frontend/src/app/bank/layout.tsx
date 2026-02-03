import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Bank - Wallet & P2P Trading',
  description: 'Manage your wallet balance and trade coins on Booki11.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function BankLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

