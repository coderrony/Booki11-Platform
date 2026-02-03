import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Messages',
  description: 'View your messages and notifications on Booki11.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function MessagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

