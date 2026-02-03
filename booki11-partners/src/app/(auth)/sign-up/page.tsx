import { Suspense } from "react";
import RegisterForm from "../_components/RegisterForm";
import LoadingIndicator from "@/components/LoadingIndicator";

function SignUpPage() {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <RegisterForm />
    </Suspense>
  );
}

export default SignUpPage;