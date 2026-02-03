import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'OTP Verification',
  description: 'Verify your Booki11 Partners account.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function OTPVerificationLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

