'use client';

import { FC, useState, useTransition, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import { Button } from '@/components/ui/button';
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp';
import { Loader2, ArrowRight, RefreshCw, Clock, Mail, KeyRound } from 'lucide-react';
import { verifyOTPForPasswordReset } from '@/actions/auth/verify-otp-password-reset';
import { requestPasswordReset } from '@/actions/auth/forgot-password';
import LoadingIndicator from '@/components/LoadingIndicator';
import Link from 'next/link';

/**
 * OTP Verification Schema for form validation
 */
const OTPVerificationSchema = z.object({
  otp: z.string().min(6, {
    message: 'OTP must be 6 digits',
  }),
});

type OTPVerificationFormType = z.infer<typeof OTPVerificationSchema>;

/**
 * PasswordResetOTPForm Component
 * 
 * Handles OTP verification specifically for password reset flow.
 * Features:
 * - 6-digit OTP input with countdown timer
 * - Resend OTP functionality with cooldown
 * - Automatic expiration handling
 * - Redirects to password reset page after successful verification
 * 
 * @returns {JSX.Element} The password reset OTP verification form
 */
const PasswordResetOTPForm: FC = () => {
  // State management
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const [isResending, setIsResending] = useState(false);
  const [email, setEmail] = useState('');
  const [countdown, setCountdown] = useState(180); // 3 minutes in seconds
  const [resendCooldown, setResendCooldown] = useState(0); // Resend cooldown in seconds
  
  const searchParams = useSearchParams();
  const router = useRouter();

  // Initialize form with validation
  const form = useForm<OTPVerificationFormType>({
    resolver: zodResolver(OTPVerificationSchema),
    defaultValues: {
      otp: '',
    },
  });

  /**
   * Get email from URL params on component mount
   */
  useEffect(() => {
    const emailParam = searchParams.get('email');
    if (emailParam) {
      setEmail(emailParam);
    } else {
      // Redirect back to forgot-password if no email
      router.push('/forgot-password');
    }
  }, [searchParams, router]);

  /**
   * OTP expiration countdown timer
   */
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  /**
   * Resend cooldown timer
   */
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown(resendCooldown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  /**
   * Handles OTP resend request
   */
  const handleResendOTP = async () => {
    setError('');
    setSuccess('');
    setIsResending(true);

    try {
      const data = await requestPasswordReset(email);
      
      if (data.error) {
        setError(data.error);
        setSuccess('');
      } else if (data.success) {
        setSuccess(data.success);
        setError('');
        setResendCooldown(60); // 1 minute cooldown
        setCountdown(180); // Reset countdown to 3 minutes
      }
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP. Please try again.');
      setSuccess('');
    } finally {
      setIsResending(false);
      // Clear messages after 4 seconds
      setTimeout(() => {
        setSuccess('');
        setError('');
      }, 3000);
    }
  };

  /**
   * Handles form submission for OTP verification
   */
  const onSubmit = (values: OTPVerificationFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const data = await verifyOTPForPasswordReset(email, values.otp);
        
        if (data.error) {
          setError(data.error);
          setSuccess('');
          return;
        }
        
        if (data.success) {
          setSuccess(data.success);
          setError('');
          form.reset();
          
          // Navigate to reset password page after successful verification
          if (data.redirectTo) {
            // console.log('Redirecting to:', data.redirectTo);
            setTimeout(() => {
              router.push(data.redirectTo!);
            }, 2000);
          }
        }
      } catch (err: any) {
        setError(err.message || 'OTP verification failed. Please try again.');
        setSuccess('');
      }
    });
  };

  /**
   * Formats seconds into MM:SS format
   */
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Show loading indicator while email is being fetched
  if (!email) {
    return <LoadingIndicator />;
  }

  return (
    <div 
      className={`min-h-screen flex items-center justify-center p-4 pt-24 relative transition-all duration-500 ${
        isPending || isResending ? 'bg-opacity-90' : ''
      }`}
      style={{
        background: isPending || isResending
          ? 'linear-gradient(135deg, #1e293b 0%, #334155 25%, #475569 50%, #334155 75%, #1e293b 100%)'
          : 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Background overlay */}
      <div className="absolute inset-0 bg-black/30"></div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <KeyRound className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Verify Your Identity</h1>
          <p className="text-gray-300 mb-3">
            Enter the 6-digit code sent to your email
          </p>
          <Link href="/forgot-password" className="text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">
            Back to forgot password
          </Link>
        </div>

        {/* Form Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
          <div className="space-y-6">
            {/* Email Display */}
            <div className="text-center space-y-3">
              <div className="flex items-center justify-center">
                <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center mb-2">
                  <Mail className="w-6 h-6 text-blue-400" />
                </div>
              </div>
              <p className="text-sm text-gray-300">
                We&apos;ve sent a 6-digit verification code to
              </p>
              <div className="bg-white/10 backdrop-blur-sm rounded-lg px-4 py-2 inline-block">
                <p className="font-medium text-white">{email}</p>
              </div>
              <p className="text-xs text-gray-400">
                Please enter the code below to verify your identity
              </p>
            </div>

            {/* OTP Form */}
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
                <FormField
                  control={form.control}
                  name='otp'
                  render={({ field }) => (
                    <FormItem className="flex flex-col items-center space-y-4">
                      <FormLabel className="text-center text-gray-300">Enter verification code</FormLabel>
                      <FormControl>
                        <InputOTP
                          maxLength={6}
                          {...field}
                          disabled={isPending}
                          className="justify-center"
                        >
                          <InputOTPGroup className="gap-2">
                            <InputOTPSlot index={0} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                            <InputOTPSlot index={1} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                            <InputOTPSlot index={2} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                            <InputOTPSlot index={3} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                            <InputOTPSlot index={4} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                            <InputOTPSlot index={5} className="w-12 h-12 text-lg font-bold bg-white/20 border-white/30 text-white" />
                          </InputOTPGroup>
                        </InputOTP>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Countdown Timer */}
                {countdown > 0 && (
                  <div className="text-center">
                    <div className="flex items-center justify-center gap-2 text-sm text-gray-300">
                      <Clock className="w-4 h-4 text-blue-400" />
                      <span>Code expires in:</span>
                      <span className="font-mono font-bold text-blue-400 bg-blue-500/10 px-2 py-1 rounded">
                        {formatTime(countdown)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Expiration Warning */}
                {countdown === 0 && (
                  <div className="text-center">
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                      <p className="text-sm text-red-400">
                        Code expired. Please request a new one.
                      </p>
                    </div>
                  </div>
                )}

                {/* Error and Success Messages */}
                <FormError message={error} />
                <FormSuccess message={success} />
                
                 {/* Submit Button */}
                 <Button 
                   disabled={isPending || countdown === 0} 
                   type='submit' 
                   className='w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer relative group'
                 >
                  {isPending && (
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  )}
                  {isPending ? 'Verifying...' : 'Verify Code'}
                  {!isPending && (
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                  )}
                </Button>
              </form>
            </Form>

            {/* Resend and Back Options */}
            <div className="text-center space-y-4">
              <p className="text-xs text-gray-400">
                Didn&apos;t receive the code? Check your spam folder.
              </p>
              <div className="flex flex-col sm:flex-row justify-center gap-3">
                 <Button
                   type="button"
                   variant="outline"
                   onClick={handleResendOTP}
                   disabled={resendCooldown > 0 || isPending || isResending}
                   className="bg-white/10 border-white/20 text-blue-400 hover:bg-white/20 hover:text-blue-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-all duration-200"
                 >
                  {isResending && (
                    <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                  )}
                  {isResending 
                    ? 'Sending...' 
                    : resendCooldown > 0 
                      ? `Resend in ${resendCooldown}s` 
                      : 'Resend OTP'
                  }
                </Button>
                 <Button
                   type="button"
                   variant="ghost"
                   onClick={() => router.push('/forgot-password')}
                   className="text-gray-400 hover:text-gray-300 cursor-pointer transition-colors"
                 >
                  Try different email
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-2 text-gray-300 text-sm">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">B</span>
            </div>
            <span>Privacy - Terms</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetOTPForm;

