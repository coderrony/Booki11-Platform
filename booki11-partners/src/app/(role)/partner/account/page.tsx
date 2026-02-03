import { PartnerAccountPage } from '@/components/pages/PartnerAccountPage';
import { auth } from '@/auth';
import { getUserById } from '@/query/user';
import { redirect } from 'next/navigation';

/**
 * Partner Account page - provides comprehensive account management
 * including profile, business details, payment settings, and security
 * Fetches user data from database and passes to client component
 */
async function PartnerAccount() {
  // Get current session
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect('/sign-in');
  }

  // Fetch complete user data from database
  const userData = await getUserById(session.user.id);
  
  if (!userData) {
    redirect('/sign-in');
  }

  return <PartnerAccountPage userData={userData} />;
}

export default PartnerAccount;