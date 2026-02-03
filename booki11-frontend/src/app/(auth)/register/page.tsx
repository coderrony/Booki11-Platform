import { Suspense } from 'react';

import LoadingIndicator from '@/components/LoadingIndicator';
import RegisterForm from '../_components/RegisterForm';

const RegisterPage = () => {
  return (
    <Suspense fallback={<LoadingIndicator />}>
      <RegisterForm />
    </Suspense>
  );
};

export default RegisterPage;
