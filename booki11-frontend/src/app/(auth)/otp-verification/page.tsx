import { Suspense } from "react";

import LoadingIndicator from "@/components/LoadingIndicator";
import OTPVerificationForm from "../_components/OTPVerificationForm";

function OtpVerificationPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <OTPVerificationForm />
    </Suspense>
  );
}

export default OtpVerificationPage;
