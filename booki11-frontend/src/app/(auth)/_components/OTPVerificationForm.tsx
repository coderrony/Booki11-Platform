'use client';
import { FC, useState, useTransition, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import LoadingIndicator from '@/components/LoadingIndicator';
import { Loader2, RefreshCw, Clock, Mail, CheckCircle } from 'lucide-react';
import { authApi } from '@/lib/apis/auth';
import Link from 'next/link';

const OTPVerificationSchema = z.object({
  otp: z.string().min(6, {
    message: 'OTP must be 6 digits',
  }).max(6, {
    message: 'OTP must be 6 digits',
  }),
});

type OTPVerificationFormType = z.infer<typeof OTPVerificationSchema>;

const OTPVerificationForm: FC = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const [isResending, setIsResending] = useState(false);
  const [email, setEmail] = useState('');
  const [countdown, setCountdown] = useState(180); // 3 minutes in seconds
  const [resendCooldown, setResendCooldown] = useState(0);
  
  const searchParams = useSearchParams();
  const router = useRouter();

  const form = useForm<OTPVerificationFormType>({
    resolver: zodResolver(OTPVerificationSchema),
    defaultValues: {
      otp: '',
    },
  });

  // Get email from URL params
  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      setEmail(emailParam);
    } else {
      router.push('/register');
    }
  }, [searchParams, router]);

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown > 0) {
      const timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [resendCooldown]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  /**
   * Handle OTP verification submission
   * Verifies the OTP and activates user account
   * @param values - OTP verification form data
   */
  const onSubmit = (values: OTPVerificationFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        // Call backend API to verify OTP
        const data: any = await authApi.verifyOtp(email, values.otp);
        
        if (data.success) {
          setSuccess('✅ Email verified successfully! You can now login to your account.');
          setError('');
          
          // Log success
          // console.log('✅ OTP verified successfully for:', email);
          
          // Redirect to login page after brief delay
          setTimeout(() => {
            router.push('/login');
          }, 2000);
        } else {
          // Handle verification failure
          setError(data.message || '❌ Invalid OTP. Please check and try again.');
          setSuccess('');
        }
      } catch (err: any) {
        // Handle unexpected errors
        console.error('❌ OTP verification error:', err);
        setError(err.message || '❌ OTP verification failed. Please try again.');
        setSuccess('');
      }
    });
  };

  /**
   * Handle resend OTP request
   * Generates and sends a new OTP to user's email
   * Implements cooldown to prevent spam
   */
  const handleResendOTP = async () => {
    // Prevent resending if cooldown is active
    if (resendCooldown > 0) return;

    setIsResending(true);
    setError('');
    setSuccess('');

    try {
      // Call backend API to resend OTP
      const data: any = await authApi.resendOtp(email);
      
      if (data.success) {
        setSuccess('📧 New OTP sent to your email! Please check your inbox.');
        setError('');
        
        // Reset timers
        setCountdown(180); // Reset countdown to 3 minutes
        setResendCooldown(60); // 1 minute cooldown before next resend
        
        // Clear form for new OTP
        form.reset();
        
        // Log success
        // console.log('📧 OTP resent successfully to:', email);
        // console.log('🔐 Check backend console for OTP in development mode');
      } else {
        setError(data.message || '❌ Failed to resend OTP. Please try again.');
        setSuccess('');
      }
    } catch (err: any) {
      console.error('❌ Resend OTP error:', err);
      setError('❌ Failed to resend OTP. Please try again.');
      setSuccess('');
    } finally {
      setIsResending(false);
    }
  };

  if (!email) {
    return <LoadingIndicator />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 pt-24 relative" style={{backgroundColor: '#131B2B'}}>
      {/* Custom CSS for better input styling */}
      <style jsx global>{`
        input::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
      `}</style>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl ring-4 ring-green-400/30">
              <Mail className="text-white w-10 h-10" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">Verify Your Email</h1>
          <p className="text-gray-300 mb-4 text-lg max-w-sm mx-auto leading-relaxed">
            We&apos;ve sent a 6-digit verification code to
          </p>
          <p className="text-green-400 font-semibold text-lg mb-6">{email}</p>
          
          {/* Timer */}
          <div className="flex items-center justify-center gap-2 text-gray-400 mb-6">
            <Clock className="w-4 h-4" />
            <span className="text-sm">
              {countdown > 0 ? `Code expires in ${formatTime(countdown)}` : 'Code has expired'}
            </span>
          </div>
        </div>

        {/* Form */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl ring-1 ring-white/5">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* OTP Input */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-200 mb-3 text-center">
                Enter 6-Digit Verification Code
              </label>
              <div className="relative">
                <Input
                  {...form.register('otp')}
                  placeholder="000000"
                  maxLength={6}
                  disabled={isPending || countdown === 0}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-16 text-center text-2xl font-mono tracking-widest rounded-xl transition-all duration-200 hover:bg-white/15"
                  onChange={(e) => {
                    // Only allow numbers
                    const value = e.target.value.replace(/\D/g, '');
                    e.target.value = value;
                    form.setValue('otp', value);
                  }}
                />
              </div>
              {form.formState.errors.otp && (
                <p className="text-red-300 text-sm mt-2 text-center">{form.formState.errors.otp.message}</p>
              )}
            </div>

            {/* Error and Success Messages */}
            <FormError message={error} />
            <FormSuccess message={success} />

            {/* Submit Button */}
            <div className="pt-4">
              <Button
                type="submit"
                disabled={isPending || countdown === 0 || form.watch('otp')?.length !== 6}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-green-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-green-500/20 hover:ring-green-400/30"
              >
                {isPending && (
                  <Loader2 className="w-6 h-6 animate-spin mr-3" />
                )}
                <span className="relative z-10">
                  {isPending ? 'Verifying...' : 'Verify Email'}
                </span>
                {!isPending && (
                  <CheckCircle className="w-6 h-6 ml-3 group-hover:scale-110 transition-transform duration-200" />
                )}
              </Button>
            </div>

            {/* Resend OTP */}
            <div className="text-center pt-4">
              <p className="text-gray-400 text-sm mb-3">Didn&apos;t receive the code?</p>
              <Button
                type="button"
                variant="ghost"
                onClick={handleResendOTP}
                disabled={isResending || resendCooldown > 0}
                className="text-green-400 hover:text-green-300 hover:bg-white/5 transition-colors"
              >
                {isResending && (
                  <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                )}
                {resendCooldown > 0 
                  ? `Resend in ${resendCooldown}s` 
                  : isResending 
                    ? 'Sending...' 
                    : 'Resend Code'
                }
              </Button>
            </div>
          </form>
        </div>

        {/* Additional Options */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-6 text-gray-300 text-sm">
            <button
              onClick={() => router.push('/register')}
              className="hover:text-green-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5"
            >
              Back to Register
            </button>
            <span className="text-gray-500">•</span>
            <Link href="/support" className="hover:text-green-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5">
              Need Help?
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-10 text-center">
          <div className="flex items-center justify-center gap-3 text-gray-400 text-sm">
            <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-sm">B</span>
            </div>
            <span className="font-medium">© 2024 Booki11 Platform. All rights reserved.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OTPVerificationForm;
