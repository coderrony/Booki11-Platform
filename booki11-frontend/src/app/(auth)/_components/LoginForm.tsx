'use client';
import { FC, useState, useTransition, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginFormType, LoginSchema } from '@/schemas/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import { authApi } from '@/lib/apis/auth';
import { useAuth } from '@/contexts/AuthContext';
import Link from 'next/link';

/**
 * LoginForm Component
 * Handles user authentication with email and password
 * Implements proper error handling and backend integration via authApi
 */
const LoginForm: FC = () => {
  // State management for form feedback
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  
  // Router and navigation utilities
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '';
  
  // Auth context to check if user is already authenticated
  const { isAuthenticated, loading: authLoading } = useAuth();
  
  // ✅ CRITICAL FIX: Redirect if user is already authenticated
  // This handles cases where middleware didn't catch the redirect or client-side auth state is ready
  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      // User is authenticated, redirect to home or callback URL
      const redirectUrl = callbackUrl || '/';
      router.push(redirectUrl);
    }
  }, [isAuthenticated, authLoading, callbackUrl, router]);
  
  // Form configuration with Zod validation
  const form = useForm<LoginFormType>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  /**
   * Handle form submission
   * Authenticates user via backend API and manages response
   * Stores token and user data in localStorage for AuthContext
   * Handles email verification redirect flow
   * @param values - Login form data (email, password)
   */
  const onSubmit = (values: LoginFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        // Call backend login API
        const data = await authApi.login(values) as any;
        
        // Handle successful login
        if (data.success) {
          setSuccess(data.message || 'Login successful! Redirecting...');
          setError('');
          
          // Reset form immediately after successful login
          form.reset();
          
          // Store the token for Authorization header (needed for cross-origin requests)
          // Backend also sets httpOnly cookie as fallback
          if (data.token) {
            localStorage.setItem('booki11_token', data.token);
          }
          
          // Store minimal, non-sensitive user data for UI purposes
          if (data.user) {
            const safeUserData = {
              id: data.user.id,
              firstName: data.user.firstName,
              lastName: data.user.lastName,
              email: data.user.email,
              emailVerified: data.user.emailVerified,
              isActive: data.user.isActive,
            };
            localStorage.setItem('booki11_user', JSON.stringify(safeUserData));
          }
          
          // Redirect to callback URL or default page immediately
          const redirectUrl = data.redirectTo || callbackUrl || '/';
          // Force a full page reload to trigger AuthContext re-initialization
          window.location.href = redirectUrl;
        }else {
          // Handle login failure or email not verified
          setError(data.message || 'Invalid email or password. Please try again.');
          setSuccess('');
          
          // If email not verified and redirectTo is provided, redirect to OTP verification
          if (data.redirectTo) {
            // Show error message briefly before redirecting
            // console.log('📧 Email not verified. Redirecting to OTP verification...');
            // console.log('🔐 Check backend console for OTP in development mode');
            
            setTimeout(() => {
              router.push(data.redirectTo);
            }, 2500); // 2.5 seconds delay to show error message
          }
        }
      } catch (err: any) {
        // Handle unexpected errors or API errors
        console.error('❌ Login error:', err);
        
        // Set error message
        setError(err.message || 'Login failed. Please try again.');
        setSuccess('');
        
        // Check if error contains redirectTo (e.g., email not verified)
        if (err.redirectTo) {
          // console.log('📧 Redirecting to:', err.redirectTo);
          // console.log('🔐 Check backend console for OTP in development mode');
          
          setTimeout(() => {
            router.push(err.redirectTo);
          }, 2500);
        }
      }
    });
  };

  // Email domain quick selection options
  const emailDomains = ['gmail.com', 'yahoo.com', 'outlook.com'];

  /**
   * Handle email domain quick selection
   * Allows users to quickly append common email domains
   * @param domain - Email domain to append (e.g., 'gmail.com')
   */
  const handleEmailDomainClick = (domain: string) => {
    const currentEmail = form.getValues('email');
    const emailPart = currentEmail.split('@')[0];
    form.setValue('email', `${emailPart}@${domain}`);
  };

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4 pt-24 relative transition-all duration-500"
      style={{
        backgroundColor: '#131B2B',
      }}
    >
      {/* Custom CSS for placeholder visibility */}
      <style jsx global>{`
        input::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
      `}</style>
      
      <div className="w-full max-w-md lg:max-w-lg relative z-10">
        {/* Header Section */}
        <div className="text-center mb-10">
          <div className="mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl ring-4 ring-green-400/30">
              <span className="text-white font-bold text-3xl">B</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">Welcome Back</h1>
          <p className="text-gray-300 mb-4 text-lg max-w-md lg:max-w-lg mx-auto leading-relaxed">
            Sign in to continue to Booki11 Platform
          </p>
          <p className="text-gray-400 text-base">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="text-green-400 hover:text-green-300 transition-colors font-semibold underline decoration-2 underline-offset-2">
              Create account
            </Link>
          </p>
        </div>

        {/* Form Container */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl ring-1 ring-white/5">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Email Field */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-200 mb-3">
                Email Address <span className="text-red-400">*</span>
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                <Input
                  {...form.register('email')}
                  placeholder="Enter your email address"
                  type="email"
                  disabled={isPending}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15 "
                />
              </div>
              {/* Email domain quick select buttons */}
              <div className="flex gap-2 mt-3">
                {emailDomains.map((domain) => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => handleEmailDomainClick(domain)}
                    className="text-xs text-green-300 hover:text-green-200 transition-colors bg-white/10 px-3 py-1.5 rounded-lg hover:bg-white/20 font-medium cursor-pointer"
                  >
                    {domain}
                  </button>
                ))}
              </div>
              {form.formState.errors.email && (
                <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.email.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-gray-200 mb-3">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                <Input
                  {...form.register('password')}
                  placeholder="Enter your password"
                  type={showPassword ? "text" : "password"}
                  disabled={isPending}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-24 rounded-xl transition-all duration-200 hover:bg-white/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-green-400 transition-colors cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-14 top-1/2 -translate-y-1/2 text-green-300 text-sm font-semibold hover:text-green-200 transition-colors cursor-pointer"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.password.message}</p>
              )}
            </div>

            {/* Forgot Password Link */}
            <div className="flex justify-end">
              <Link 
                href="/forgot-password" 
                className="text-green-400 hover:text-green-300 text-sm font-medium transition-colors underline decoration-2 underline-offset-2"
              >
                Forgot password?
              </Link>
            </div>

            {/* Error and Success Messages */}
            <FormError message={error} />
            <FormSuccess message={success} />

            {/* Submit Button */}
            <div className="pt-4">
            <Button
              type="submit"
              disabled={isPending}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-green-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-green-500/20 hover:ring-green-400/30"
            >
              {isPending && (
                  <Loader2 className="w-6 h-6 animate-spin mr-3" />
              )}
                <span className="relative z-10">
              {isPending ? 'Signing in...' : 'Sign in'}
                </span>
              {!isPending && (
                  <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-1 transition-transform duration-200" />
              )}
                {/* Animated background on hover */}
                <div className="absolute inset-0 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            </Button>
            </div>
          </form>
        </div>

        {/* Additional Options */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-6 text-gray-300 text-sm">
            <Link href="/support" className="hover:text-green-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5">
              Need Help?
            </Link>
            <span className="text-gray-500">•</span>
            <Link href="/privacy" className="hover:text-green-300 transition-colors font-medium px-4 py-2 rounded-lg hover:bg-white/5">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
