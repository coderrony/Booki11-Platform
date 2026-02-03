import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up - Become a Partner',
  description: 'Join Booki11 Partners affiliate program. Register now and start earning up to 50% commission from cricket betting referrals.',
  alternates: {
    canonical: 'https://booki11partners.com/sign-up',
  },
  openGraph: {
    title: 'Become a Booki11 Partner - Register Now',
    description: 'Join the best cricket betting affiliate program. Earn up to 50% commission with instant payouts.',
    url: 'https://booki11partners.com/sign-up',
    siteName: 'Booki11 Partners',
    type: 'website',
    images: [
      {
        url: 'https://booki11partners.com/opengraph-image.png',
        width: 1200,
        height: 630,
        alt: 'Booki11 Partners Sign Up',
      },
    ],
  },
};

export default function SignUpLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

