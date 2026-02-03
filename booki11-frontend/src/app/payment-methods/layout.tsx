import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Payment Methods',
  description: 'Manage your payment methods on Booki11.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function PaymentMethodsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

