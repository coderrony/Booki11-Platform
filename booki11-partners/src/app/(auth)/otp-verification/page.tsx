'use client';

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import OTPVerificationForm from "../_components/OTPVerificationForm";
import PasswordResetOTPForm from "../_components/PasswordResetOTPForm";
import LoadingIndicator from "@/components/LoadingIndicator";

/**
 * OTP Verification Page Wrapper
 * 
 * Handles both registration and password reset OTP verification flows.
 * Routes to appropriate form based on 'type' query parameter:
 * - No type or default: Registration verification (OTPVerificationForm)
 * - type=password-reset: Password reset verification (PasswordResetOTPForm)
 * 
 * @returns {JSX.Element} The appropriate OTP verification form
 */
function OTPVerificationContent() {
  const searchParams = useSearchParams();
  const [isLoading, setIsLoading] = useState(true);
  const [verificationType, setVerificationType] = useState<string>('registration');

  useEffect(() => {
    const type = searchParams.get('type');
    setVerificationType(type || 'registration');
    setIsLoading(false);
  }, [searchParams]);

  // Show loading while determining verification type
  if (isLoading) {
    return <LoadingIndicator />;
  }

  // Render appropriate form based on verification type
  if (verificationType === 'password-reset') {
    return <PasswordResetOTPForm />;
  }

  // Default to registration OTP verification
  return <OTPVerificationForm />;
}

/**
 * OTP Verification Page
 * 
 * Main page component with Suspense boundary
 */
function OtpVerificationPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <OTPVerificationContent />
    </Suspense>
  );
}

export default OtpVerificationPage;