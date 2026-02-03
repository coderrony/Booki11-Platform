import { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { verifyJwtToken } from '@/lib/auth';
import { AccountPage } from '@/components/pages/AccountPage';

export const metadata: Metadata = {
  title: 'My Account',
  description: 'Manage your Booki11 account settings, profile, and security preferences.',
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

/**
 * Account page - provides user profile and password management
 * Server component that verifies authentication before rendering
 * Fetches user data and passes to client component
 */
async function Account() {
  // Get token from cookies
  const cookieStore = await cookies();
  const token = cookieStore.get('booki11_token')?.value;

  // Verify authentication
  if (!token) {
    redirect('/login?callbackUrl=/account');
  }

  const verification = await verifyJwtToken(token);
  
  if (!verification.valid || !verification.payload?.isActive) {
    redirect('/login?callbackUrl=/account');
  }

  // Fetch user profile data from backend
  let userData = null;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/auth/profile`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Cookie': `booki11_token=${token}`,
      },
      cache: 'no-store',
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.data) {
        userData = data.data.user;
      }
    }
  } catch (error) {
    console.error('Failed to fetch user data:', error);
  }

  // If we couldn't fetch user data, use minimal data from token
  if (!userData) {
    userData = {
      id: verification.payload.id,
      email: verification.payload.email,
      emailVerified: verification.payload.emailVerified,
      isActive: verification.payload.isActive,
    };
  }

  return <AccountPage userData={userData} />;
}

export default Account;

