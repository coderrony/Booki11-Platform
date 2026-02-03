import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign In - Partner Login',
  description: 'Sign in to your Booki11 Partners account. Access your dashboard to track earnings, manage campaigns, and withdraw commissions.',
  alternates: {
    canonical: 'https://booki11partners.com/sign-in',
  },
  openGraph: {
    title: 'Sign In to Booki11 Partners',
    description: 'Access your partner dashboard to track earnings and manage campaigns.',
    url: 'https://booki11partners.com/sign-in',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Partners Sign In',
      },
    ],
  },
};

export default function SignInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

