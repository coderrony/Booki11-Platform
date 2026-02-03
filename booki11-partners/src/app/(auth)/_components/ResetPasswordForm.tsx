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
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import { Button } from '@/components/ui/button';
import { Loader2, ArrowRight, Eye, EyeOff, KeyRound, Lock, CheckCircle2 } from 'lucide-react';
import { NewPasswordSchema } from '@/schemas/auth';
import { resetPassword } from '@/actions/auth/reset-password';
import LoadingIndicator from '@/components/LoadingIndicator';

/**
 * ResetPasswordForm Component
 * 
 * Final step in the password reset flow where user sets a new password.
 * Should only be accessible after successful OTP verification.
 * Features:
 * - Password strength validation
 * - Password confirmation matching
 * - Show/hide password toggle
 * - Redirects to sign-in after successful reset
 * 
 * @returns {JSX.Element} The reset password form
 */
const ResetPasswordForm: FC = () => {
  // State management
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  const [token, setToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const searchParams = useSearchParams();
  const router = useRouter();

  // Initialize form with validation
  const form = useForm<z.infer<typeof NewPasswordSchema>>({
    resolver: zodResolver(NewPasswordSchema),
    defaultValues: {
      password: '',
      confirmPassword: '',
    },
  });

  /**
   * Validate access on component mount
   * User must come from OTP verification page with valid token
   */
  useEffect(() => {
    const tokenParam = searchParams.get('token');
    
    if (!tokenParam) {
      // Redirect to forgot-password if no token present
      router.push('/forgot-password');
      return;
    }
    
    // Validate token format (64 character hex string)
    if (tokenParam.length !== 64 || !/^[a-f0-9]{64}$/.test(tokenParam)) {
      router.push('/forgot-password');
      return;
    }
    
    setToken(tokenParam);
  }, [searchParams, router]);

  /**
   * Handles form submission for password reset
   */
  const onSubmit = (values: z.infer<typeof NewPasswordSchema>) => {
    setError('');
    setSuccess('');

    if (!token) {
      setError('Invalid reset token. Please request a new password reset.');
      return;
    }

    startTransition(async () => {
      try {
        const data = await resetPassword(token, values.password);
        
        if (data.error) {
          setError(data.error);
          setSuccess('');
          return;
        }
        
        if (data.success) {
          setSuccess(data.success);
          setError('');
          form.reset();
          
          // Redirect to sign-in page after successful password reset
          setTimeout(() => {
            router.push('/sign-in');
          }, 2000);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to reset password. Please try again.');
        setSuccess('');
      }
    });
  };

  // Show loading while validating access
  if (!token) {
    return <LoadingIndicator />;
  }

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 pt-24 relative"
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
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
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center shadow-lg">
              <Lock className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Set New Password</h1>
          <p className="text-gray-300 mb-3">
            Create a strong password to secure your account
          </p>
          <div className="flex items-center justify-center gap-2 text-green-400">
            <CheckCircle2 className="w-5 h-5" />
            <span className="text-sm">Identity Verified</span>
          </div>
        </div>

        {/* Form Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
          <div className="space-y-6">
            {/* User Email Display */}
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center">
                <div className="w-12 h-12 bg-green-500/20 rounded-full flex items-center justify-center mb-2">
                  <KeyRound className="w-6 h-6 text-green-400" />
                </div>
              </div>
              <p className="text-sm text-gray-300">
                Create a strong password for your account
              </p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
                {/* New Password Field */}
                <FormField
                  control={form.control}
                  name='password'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">New Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            disabled={isPending}
                            placeholder='Enter new password'
                            type={showPassword ? 'text' : 'password'}
                            className="bg-white/20 border-white/30 text-white placeholder:text-gray-400 focus:border-green-400 focus:ring-green-400 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                          >
                            {showPassword ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                      <p className="text-xs text-gray-400 mt-1">
                        Minimum 8 characters required
                      </p>
                    </FormItem>
                  )}
                />

                {/* Confirm Password Field */}
                <FormField
                  control={form.control}
                  name='confirmPassword'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Confirm New Password</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input
                            {...field}
                            disabled={isPending}
                            placeholder='Confirm new password'
                            type={showConfirmPassword ? 'text' : 'password'}
                            className="bg-white/20 border-white/30 text-white placeholder:text-gray-400 focus:border-green-400 focus:ring-green-400 pr-10"
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="w-5 h-5" />
                            ) : (
                              <Eye className="w-5 h-5" />
                            )}
                          </button>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Password Requirements */}
                <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg p-4">
                  <p className="text-xs text-blue-300 mb-2 font-semibold">Password Requirements:</p>
                  <ul className="text-xs text-gray-300 space-y-1">
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 bg-blue-400 rounded-full"></span>
                      At least 8 characters long
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1 h-1 bg-blue-400 rounded-full"></span>
                      Passwords must match
                    </li>
                  </ul>
                </div>

                {/* Error and Success Messages */}
                <FormError message={error} />
                <FormSuccess message={success} />
                
                 {/* Submit Button */}
                 <Button 
                   disabled={isPending} 
                   type='submit' 
                   className='w-full bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white font-medium py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer relative group'
                 >
                  {isPending && (
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  )}
                  {isPending ? 'Resetting Password...' : 'Reset Password'}
                  {!isPending && (
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                  )}
                </Button>
              </form>
            </Form>

            {/* Help Text */}
            <div className="text-center space-y-3">
              <p className="text-xs text-gray-400">
                After resetting, you&apos;ll be redirected to sign in with your new password.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-2 text-gray-300 text-sm">
            <div className="w-6 h-6 bg-gradient-to-r from-green-400 to-blue-400 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">B</span>
            </div>
            <span>Privacy - Terms</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordForm;

