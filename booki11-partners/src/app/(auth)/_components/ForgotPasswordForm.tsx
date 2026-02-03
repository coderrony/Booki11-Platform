'use client';

import { FC, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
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
import { Loader2, ArrowRight, Mail, KeyRound } from 'lucide-react';
import { ResetSchema } from '@/schemas/auth';
import { requestPasswordReset } from '@/actions/auth/forgot-password';
import Link from 'next/link';

/**
 * ForgotPasswordForm Component
 * 
 * Handles the initial step of password reset flow where user enters their email.
 * After successful email validation:
 * - Generates and sends an OTP to the provided email
 * - Redirects user to OTP verification page with context
 * 
 * @returns {JSX.Element} The forgot password form with email input
 */
const ForgotPasswordForm: FC = () => {
  // State management for form feedback
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPending, startTransition] = useTransition();
  
  const router = useRouter();

  // Initialize form with Zod validation schema
  const form = useForm<z.infer<typeof ResetSchema>>({
    resolver: zodResolver(ResetSchema),
    defaultValues: {
      email: '',
    },
  });

  /**
   * Handles form submission for password reset request
   * 
   * @param {z.infer<typeof ResetSchema>} values - Form values containing email
   */
  const onSubmit = (values: z.infer<typeof ResetSchema>) => {
    // Clear previous messages
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        // Call server action to request password reset
        const data = await requestPasswordReset(values.email);
        
        if (data.error) {
          setError(data.error);
          setSuccess('');
          return;
        }
        
        if (data.success) {
          setSuccess(data.success);
          setError('');
          form.reset();
          
          // Redirect to OTP verification page with email and reset context
          setTimeout(() => {
            const redirectUrl = `/otp-verification?email=${encodeURIComponent(values.email)}&type=password-reset`;
            // console.log('Redirecting to OTP verification:', redirectUrl);
            router.push(redirectUrl);
          }, 1000);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to send reset email. Please try again.');
        setSuccess('');
      }
    });
  };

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
      {/* Overlay for better text readability */}
      <div className="absolute inset-0 bg-black/30"></div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header Section */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center shadow-lg">
              <KeyRound className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Forgot Password?</h1>
          <p className="text-gray-300 mb-3">
            Don&apos;t worry! Enter your email and we&apos;ll send you a verification code.
          </p>
          <Link href="/sign-in" className="text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">
            Back to sign in
          </Link>
        </div>

        {/* Form Card */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
          <div className="space-y-6">
            <div className="text-center space-y-2">
              <div className="flex items-center justify-center">
                <div className="w-12 h-12 bg-blue-500/20 rounded-full flex items-center justify-center mb-2">
                  <Mail className="w-6 h-6 text-blue-400" />
                </div>
              </div>
              <p className="text-sm text-gray-300">
                Enter the email associated with your account
              </p>
            </div>

            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
                {/* Email Input Field */}
                <FormField
                  control={form.control}
                  name='email'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-gray-300">Email Address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          disabled={isPending}
                          placeholder='Enter your email'
                          type='email'
                          className="bg-white/20 border-white/30 text-white placeholder:text-gray-400 focus:border-blue-400 focus:ring-blue-400"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Error and Success Messages */}
                <FormError message={error} />
                <FormSuccess message={success} />
                
                {/* Submit Button */}
                <Button 
                  disabled={isPending} 
                  type='submit' 
                  className='w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer relative group'
                >
                  {isPending && (
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  )}
                  {isPending ? 'Sending...' : 'Send Verification Code'}
                  {!isPending && (
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
                  )}
                </Button>
              </form>
            </Form>

            {/* Additional Help Text */}
            <div className="text-center space-y-3">
              <p className="text-xs text-gray-400">
                We&apos;ll send a 6-digit verification code to your email.
              </p>
              <div className="flex justify-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => router.push('/sign-up')}
                  className="text-gray-400 cursor-pointer transition-colors text-sm"
                >
                  Don&apos;t have an account? Sign up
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

export default ForgotPasswordForm;

