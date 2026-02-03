import { Metadata } from 'next';
import { ReactNode } from 'react';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

function AuthLayout({ children }: { children: ReactNode }) {
  return <div>{children}</div>;
}

export default AuthLayout;
