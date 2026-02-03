import LoadingIndicator from "@/components/LoadingIndicator";
import { Suspense } from "react";
import NewVerificationForm from "../_components/NewVerificationForm";

function VerifyEmailPage() {
  return (
   <Suspense fallback={<LoadingIndicator />}>
      <NewVerificationForm />
    </Suspense>
  );
}

export default VerifyEmailPage;