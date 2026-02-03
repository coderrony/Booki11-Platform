import { Suspense } from "react";
import ResetPasswordForm from "../_components/ResetPasswordForm";
import LoadingIndicator from "@/components/LoadingIndicator";

/**
 * Reset Password Page
 * 
 * Final step in password reset flow where user sets a new password.
 * This page should only be accessible after successful OTP verification.
 * 
 * @returns {JSX.Element} The reset password page
 */
function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

export default ResetPasswordPage;

