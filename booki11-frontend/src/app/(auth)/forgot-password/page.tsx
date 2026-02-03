
import { Suspense } from 'react';
import LoadingIndicator from '@/components/LoadingIndicator';
import ForgotPasswordForm from '../_components/ForgotPasswordForm';

/**
 * Forgot Password Page
 * Handles password reset flow with OTP verification
 */
function ForgotPasswordPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}

export default ForgotPasswordPage;