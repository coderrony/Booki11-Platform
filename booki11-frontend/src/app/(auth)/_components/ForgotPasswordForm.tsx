'use client';
import { FC, useState, useTransition, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, Loader2, ArrowRight, ArrowLeft, CheckCircle2, KeyRound, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import { authApi } from '@/lib/apis/auth';
import Link from 'next/link';

// Zod schemas for each step
const EmailSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const OTPSchema = z.object({
  otp: z.string().length(6, 'OTP must be 6 digits'),
});

const PasswordSchema = z.object({
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type EmailFormType = z.infer<typeof EmailSchema>;
type OTPFormType = z.infer<typeof OTPSchema>;
type PasswordFormType = z.infer<typeof PasswordSchema>;

/**
 * ForgotPasswordForm Component
 * Multi-step form for password reset:
 * 1. Email input
 * 2. OTP verification
 * 3. New password setup
 */
const ForgotPasswordForm: FC = () => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [countdown, setCountdown] = useState(180); // 3 minutes
  const [resendCooldown, setResendCooldown] = useState(0);
  const router = useRouter();

  // Forms for each step
  const emailForm = useForm<EmailFormType>({
    resolver: zodResolver(EmailSchema),
    defaultValues: { email: '' },
  });

  const otpForm = useForm<OTPFormType>({
    resolver: zodResolver(OTPSchema),
    defaultValues: { otp: '' },
  });

  const passwordForm = useForm<PasswordFormType>({
    resolver: zodResolver(PasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  // OTP countdown timer
  useEffect(() => {
    if (step === 2 && countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown, step]);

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
   * Step 1: Request password reset OTP
   */
  const handleEmailSubmit = (values: EmailFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const data = await authApi.forgotPassword(values.email) as any;
        
        if (data.success) {
          setEmail(values.email);
          setSuccess(data.message || 'OTP sent to your email!');
          setError('');
          // console.log('📧 Check backend console for OTP in development mode');
          
          setTimeout(() => {
            setStep(2);
            setCountdown(180); // Reset countdown
            setSuccess('');
          }, 2000);
        } else {
          setError(data.message || 'Failed to send OTP. Please try again.');
          setSuccess('');
        }
      } catch (err: any) {
        console.error('❌ Forgot password error:', err);
        setError(err.message || 'Failed to send OTP. Please try again.');
        setSuccess('');
      }
    });
  };

  /**
   * Step 2: Verify OTP
   */
  const handleOTPSubmit = (values: OTPFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const data = await authApi.verifyResetOTP(email, values.otp) as any;
        
        if (data.success) {
          setOtp(values.otp);
          setSuccess(data.message || 'OTP verified successfully!');
          setError('');
          
          setTimeout(() => {
            setStep(3);
            setSuccess('');
          }, 1500);
        } else {
          setError(data.message || 'Invalid OTP. Please try again.');
          setSuccess('');
        }
      } catch (err: any) {
        console.error('❌ OTP verification error:', err);
        setError(err.message || 'Invalid OTP. Please try again.');
        setSuccess('');
      }
    });
  };

  /**
   * Step 3: Reset password
   */
  const handlePasswordSubmit = (values: PasswordFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const data = await authApi.resetPassword(email, otp, values.newPassword) as any;
        
        if (data.success) {
          setSuccess(data.message || 'Password reset successfully!');
          setError('');
          
          setTimeout(() => {
            router.push('/login');
          }, 2000);
        } else {
          setError(data.message || 'Failed to reset password. Please try again.');
          setSuccess('');
        }
      } catch (err: any) {
        console.error('❌ Password reset error:', err);
        setError(err.message || 'Failed to reset password. Please try again.');
        setSuccess('');
      }
    });
  };

  /**
   * Resend OTP
   */
  const handleResendOTP = async () => {
    if (resendCooldown > 0) return;

    setError('');
    setSuccess('');

    try {
      const data = await authApi.forgotPassword(email) as any;
      
      if (data.success) {
        setSuccess('New OTP sent to your email!');
        setCountdown(180);
        setResendCooldown(60);
        // console.log('📧 Check backend console for OTP in development mode');
      } else {
        setError(data.message || 'Failed to resend OTP');
      }
    } catch {
      setError('Failed to resend OTP. Please try again.');
    }
  };

  const emailDomains = ['gmail.com', 'yahoo.com', 'outlook.com'];

  const handleEmailDomainClick = (domain: string) => {
    const currentEmail = emailForm.getValues('email');
    const emailPart = currentEmail.split('@')[0];
    emailForm.setValue('email', `${emailPart}@${domain}`);
  };

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { level: '', color: '' };
    if (password.length < 6) return { level: 'Very Weak', color: 'text-red-500' };
    if (password.length < 8) return { level: 'Weak', color: 'text-orange-500' };
    if (password.length < 10) return { level: 'Medium', color: 'text-yellow-500' };
    return { level: 'Strong', color: 'text-green-500' };
  };

  const passwordStrength = getPasswordStrength(passwordForm.watch('newPassword') || '');

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 pt-24 relative transition-all duration-500"
      style={{ backgroundColor: '#131B2B' }}
    >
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
            <div className="w-20 h-20 bg-gradient-to-r from-red-500 to-red-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl ring-4 ring-red-400/30">
              <KeyRound className="text-white w-10 h-10" />
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">
            {step === 1 && 'Forgot Password'}
            {step === 2 && 'Verify OTP'}
            {step === 3 && 'Set New Password'}
          </h1>
          <p className="text-gray-300 mb-4 text-lg max-w-md mx-auto leading-relaxed">
            {step === 1 && "Enter your email to receive a password reset OTP"}
            {step === 2 && `We've sent a 6-digit code to ${email}`}
            {step === 3 && "Create a strong new password"}
          </p>
          
          {/* Progress indicator */}
          <div className="flex justify-center gap-2 mb-6">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1.5 w-16 rounded-full transition-all duration-300 ${
                  s <= step ? 'bg-red-500' : 'bg-white/20'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Form Container */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl ring-1 ring-white/5">
          
          {/* Step 1: Email Input */}
          {step === 1 && (
            <form onSubmit={emailForm.handleSubmit(handleEmailSubmit)} className="space-y-8">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-red-400 transition-colors" />
                  <Input
                    {...emailForm.register('email')}
                    placeholder="Enter your email address"
                    type="email"
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                </div>
                <div className="flex gap-2 mt-3">
                  {emailDomains.map((domain) => (
                    <button
                      key={domain}
                      type="button"
                      onClick={() => handleEmailDomainClick(domain)}
                      className="text-xs text-red-300 hover:text-red-200 transition-colors bg-white/10 px-3 py-1.5 rounded-lg hover:bg-white/20 font-medium cursor-pointer"
                    >
                      {domain}
                    </button>
                  ))}
                </div>
                {emailForm.formState.errors.email && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{emailForm.formState.errors.email.message}</p>
                )}
              </div>

              <FormError message={error} />
              <FormSuccess message={success} />

              <div className="pt-4 space-y-4">
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-red-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-red-500/20 hover:ring-red-400/30"
                >
                  {isPending && <Loader2 className="w-6 h-6 animate-spin mr-3" />}
                  <span className="relative z-10">
                    {isPending ? 'Sending OTP...' : 'Send OTP'}
                  </span>
                  {!isPending && <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-1 transition-transform duration-200" />}
                </Button>
                
                <Link href="/login">
                  <Button
                    type="button"
                    variant="ghost"
                    className="w-full text-gray-300 hover:text-white hover:bg-white/10"
                  >
                    <ArrowLeft className="w-4 h-4 mr-2" />
                    Back to Login
                  </Button>
                </Link>
              </div>
            </form>
          )}

          {/* Step 2: OTP Verification */}
          {step === 2 && (
            <form onSubmit={otpForm.handleSubmit(handleOTPSubmit)} className="space-y-8">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3 text-center">
                  Enter 6-Digit OTP
                </label>
                <div className="relative">
                  <Input
                    {...otpForm.register('otp')}
                    placeholder="000000"
                    maxLength={6}
                    disabled={isPending || countdown === 0}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/20 backdrop-blur-sm h-16 text-center text-2xl font-mono tracking-widest rounded-xl transition-all duration-200 hover:bg-white/15"
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      e.target.value = value;
                      otpForm.setValue('otp', value);
                    }}
                  />
                </div>
                <div className="text-center text-sm text-gray-400 mt-3">
                  {countdown > 0 ? `Code expires in ${formatTime(countdown)}` : 'Code has expired'}
                </div>
                {otpForm.formState.errors.otp && (
                  <p className="text-red-300 text-sm mt-2 text-center">{otpForm.formState.errors.otp.message}</p>
                )}
              </div>

              <FormError message={error} />
              <FormSuccess message={success} />

              <div className="pt-4 space-y-4">
                <Button
                  type="submit"
                  disabled={isPending || countdown === 0 || otpForm.watch('otp')?.length !== 6}
                  className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-red-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-red-500/20 hover:ring-red-400/30"
                >
                  {isPending && <Loader2 className="w-6 h-6 animate-spin mr-3" />}
                  <span className="relative z-10">
                    {isPending ? 'Verifying...' : 'Verify OTP'}
                  </span>
                  {!isPending && <CheckCircle2 className="w-6 h-6 ml-3" />}
                </Button>
                
                <div className="text-center">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={handleResendOTP}
                    disabled={resendCooldown > 0}
                    className="text-red-400 hover:text-red-300 hover:bg-white/5"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend OTP'}
                  </Button>
                </div>
              </div>
            </form>
          )}

          {/* Step 3: New Password */}
          {step === 3 && (
            <form onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)} className="space-y-8">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  New Password <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-red-400 transition-colors" />
                  <Input
                    {...passwordForm.register('newPassword')}
                    placeholder="Create a strong password"
                    type={showPassword ? "text" : "password"}
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/20 backdrop-blur-sm h-14 pl-12 pr-24 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-14 top-1/2 -translate-y-1/2 text-red-300 text-sm font-semibold hover:text-red-200 transition-colors cursor-pointer"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {passwordForm.watch('newPassword') && (
                  <div className="mt-3 p-3 bg-white/5 rounded-lg border border-white/10">
                    <p className={`text-sm ${passwordStrength.color}`}>
                      Password strength: <span className="font-semibold">{passwordStrength.level}</span>
                    </p>
                  </div>
                )}
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{passwordForm.formState.errors.newPassword.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Confirm Password <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-red-400 transition-colors" />
                  <Input
                    {...passwordForm.register('confirmPassword')}
                    placeholder="Confirm your password"
                    type={showConfirmPassword ? "text" : "password"}
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-red-400 focus:ring-2 focus:ring-red-400/20 backdrop-blur-sm h-14 pl-12 pr-24 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-14 top-1/2 -translate-y-1/2 text-red-300 text-sm font-semibold hover:text-red-200 transition-colors cursor-pointer"
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                {passwordForm.formState.errors.confirmPassword && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{passwordForm.formState.errors.confirmPassword.message}</p>
                )}
              </div>

              <FormError message={error} />
              <FormSuccess message={success} />

              <div className="pt-4">
                <Button
                  type="submit"
                  disabled={isPending}
                  className="w-full bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-red-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-red-500/20 hover:ring-red-400/30"
                >
                  {isPending && <Loader2 className="w-6 h-6 animate-spin mr-3" />}
                  <span className="relative z-10">
                    {isPending ? 'Resetting Password...' : 'Reset Password'}
                  </span>
                  {!isPending && <CheckCircle2 className="w-6 h-6 ml-3" />}
                </Button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Links */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-6 text-gray-300 text-sm">
            <Link href="/support" className="hover:text-red-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5">
              Need Help?
            </Link>
            <span className="text-gray-500">•</span>
            <Link href="/privacy" className="hover:text-red-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
