import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'FAQ - Frequently Asked Questions',
  description: 'Find answers to common questions about Booki11 cricket betting platform. Learn about deposits, withdrawals, betting rules, security, and account management.',
  keywords: [
    'cricket betting FAQ',
    'betting questions',
    'how to bet on cricket',
    'betting help',
    'booki11 faq',
    'P2P betting help',
  ],
  alternates: {
    canonical: 'https://booki11.com/faq',
  },
  openGraph: {
    title: 'Frequently Asked Questions | Booki11',
    description: 'Get answers to all your questions about P2P cricket betting on Booki11.',
    url: 'https://booki11.com/faq',
    siteName: 'Booki11',
    type: 'website',
    images: [
      {
        url: 'https://booki11.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 FAQ',
      },
    ],
  },
};

export default function FAQLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

