import { Suspense } from "react";
import ForgotPasswordForm from "../_components/ForgotPasswordForm";
import LoadingIndicator from "@/components/LoadingIndicator";

/**
 * Forgot Password Page
 * 
 * Entry point for password reset flow.
 * User enters their email to receive an OTP for password reset.
 * 
 * Flow:
 * 1. User enters email -> /forgot-password (this page)
 * 2. OTP sent to email -> /otp-verification?email=...&type=password-reset
 * 3. OTP verified -> /reset-password?email=...&verified=true
 * 4. Password reset -> /sign-in
 * 
 * @returns {JSX.Element} The forgot password page
 */
function ForgotPasswordPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <ForgotPasswordForm />
    </Suspense>
  );
}

export default ForgotPasswordPage;