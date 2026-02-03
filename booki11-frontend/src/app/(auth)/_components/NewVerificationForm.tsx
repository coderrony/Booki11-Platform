'use client';
import { FC, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import FormSuccess from '@/components/FormSuccess';
import FormError from '@/components/FormError';
import { BeatLoader } from 'react-spinners';
import { authApi } from '@/lib/apis/auth';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

interface NewVerificationFormProps {
  className?: string;
}

const NewVerificationForm: FC<NewVerificationFormProps> = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get('token');

  const onSubmit = useCallback(() => {
    if (success || error) return;

    if (!token) {
      setError('Missing verification token. Please check your email link.');
      return;
    }

    authApi
      .verifyEmail(token)
      .then((data: any) => {
        if (data.success) {
          setSuccess('Email verified successfully! Redirecting to login...');
          setError('');
          setTimeout(() => {
            router.push('/login');
          }, 2000);
        } else {
          setError(data.message || 'Verification failed. Please try again.');
          setSuccess('');
        }
      })
      .catch(err => {
        setError(err.message || 'An error occurred during verification.');
        setSuccess('');
      });
  }, [token, success, error, router]);

  useEffect(() => {
    onSubmit();
  }, [onSubmit]);

  return (
    <div className="w-full max-w-md mx-auto mt-8 p-8">
      <div className="bg-gray-800/50 border border-gray-700 rounded-xl p-8 shadow-xl">
        {/* Header */}
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-white mb-2">
            Email Verification
          </h1>
          <p className="text-gray-400 text-sm">
            Confirming your email address...
          </p>
        </div>

        {/* Content */}
        <div className="flex flex-col items-center justify-center min-h-[200px] gap-4">
          {!success && !error && (
            <div className="flex flex-col items-center gap-4">
              <BeatLoader color="#10b981" size={12} />
              <p className="text-gray-300 text-sm">Verifying your email...</p>
            </div>
          )}
          
          {success && <FormSuccess message={success} />}
          {error && <FormError message={error} />}
        </div>

        {/* Back to Login Button */}
        <div className="mt-6">
          <Link href="/login">
            <Button
              variant="outline"
              className="w-full bg-gray-700/50 hover:bg-gray-600/50 text-white border-gray-600"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Login
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NewVerificationForm;
