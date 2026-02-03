'use client';
import { FC, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { LoginFormType, LoginSchema } from '@/schemas/auth';
import { login } from '@/actions/auth/login';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import Link from 'next/link';

const SignInForm: FC = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '';
  
  const form = useForm<LoginFormType>({
    resolver: zodResolver(LoginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = (values: LoginFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const result = await login(values, callbackUrl);
        
        if (result?.error) {
          setError(typeof result.error === 'string' ? result.error : 'An error occurred');
          setSuccess('');
          
          // If email not verified, redirect to OTP verification
          if (result.redirectTo) {
            setTimeout(() => {
              router.push(result.redirectTo!);
            }, 3000);
          }
          return;
        }
        
        // If we get a success result, navigate client-side to avoid NEXT_REDIRECT in client
        if (result?.success) {
          setSuccess('Login successful! Redirecting...');
          setError('');
          const target = (result as any).redirectTo || callbackUrl || '/';
          router.replace(target);
          return;
        }

        // No-op: in our flow, success always carries a redirectTo, errors are handled above
      } catch (err: any) {
        // Ignore the special NEXT_REDIRECT digest that can surface during server actions
        if (err?.digest && typeof err.digest === 'string' && err.digest.includes('NEXT_REDIRECT')) {
          return;
        }
        if (typeof err?.message === 'string' && err.message.includes('NEXT_REDIRECT')) {
          return;
        }
        setError(err?.message || 'Login failed. Please try again.');
        setSuccess('');
      }
    });
  };

  const emailDomains = ['gmail.com', 'yahoo.com', 'outlook.com'];

  const handleEmailDomainClick = (domain: string) => {
    const currentEmail = form.getValues('email');
    const emailPart = currentEmail.split('@')[0];
    form.setValue('email', `${emailPart}@${domain}`);
  };

  return (
    <div 
      className={`min-h-screen flex items-center justify-center p-4 pt-24 relative transition-all duration-500 ${
        isPending ? 'bg-opacity-90' : ''
      }`}
      style={{
        background: isPending 
          ? 'linear-gradient(135deg, #1e293b 0%, #334155 25%, #475569 50%, #334155 75%, #1e293b 100%)'
          : 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* Subtle overlay for better readability */}
      <div className="absolute inset-0 bg-black/30"></div>
      
      {/* Custom CSS for placeholder visibility */}
      <style jsx global>{`
        input::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
      `}</style>
      
      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="mb-4">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white font-bold text-2xl">B</span>
            </div>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Welcome Back</h1>
          <p className="text-gray-300 mb-3">
            Sign in to continue to Booki11 Partners
          </p>
          <p className="text-gray-300">
            Don&apos;t have an account?{' '}
            <Link href="/sign-up" className="text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">
              Create account
            </Link>
          </p>
        </div>

        {/* Form */}
        <div className="bg-white/10 backdrop-blur-md rounded-2xl p-8 border border-white/20 shadow-2xl">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Email Address <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  {...form.register('email')}
                  placeholder="Enter your email address"
                  type="email"
                  disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12 pl-11"
                />
              </div>
              <div className="flex gap-2 mt-2">
                {emailDomains.map((domain) => (
                  <button
                    key={domain}
                    type="button"
                    onClick={() => handleEmailDomainClick(domain)}
                    className="text-xs text-blue-300 hover:text-blue-200 transition-colors bg-white/10 px-3 py-1 rounded-full hover:bg-white/20"
                  >
                    {domain}
                  </button>
                ))}
              </div>
              {form.formState.errors.email && (
                <p className="text-red-300 text-sm mt-1">{form.formState.errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Password <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <Input
                  {...form.register('password')}
                  placeholder="Enter your password"
                  type={showPassword ? "text" : "password"}
                  disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12 pl-11 pr-20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-12 top-1/2 -translate-y-1/2 text-blue-300 text-sm font-medium hover:text-blue-200 transition-colors"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {form.formState.errors.password && (
                <p className="text-red-300 text-sm mt-1">{form.formState.errors.password.message}</p>
              )}
            </div>

            {/* Forgot Password */}
            <div className="flex justify-end">
              <a 
                href="/forgot-password" 
                className="text-blue-400 hover:text-blue-300 text-sm transition-colors"
              >
                Forgot password?
              </a>
            </div>

            {/* Error and Success Messages */}
            <FormError message={error} />
            <FormSuccess message={success} />

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isPending}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer relative group"
            >
              {isPending && (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              )}
              {isPending ? 'Signing in...' : 'Sign in'}
              {!isPending && (
                <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform duration-200" />
              )}
            </Button>
          </form>
        </div>

        {/* Additional Options */}
        <div className="mt-6 text-center">
          <div className="flex items-center justify-center gap-4 text-gray-300 text-sm">
            <Link href="/contact-us" className="hover:text-blue-300 transition-colors cursor-pointer">
              Need Help?
            </Link>
            <span>•</span>
            <Link href="/privacy-policy" className="hover:text-blue-300 transition-colors cursor-pointer">
              Privacy Policy
            </Link>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-2 text-gray-300 text-sm">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">B</span>
            </div>
            <span>© 2024 Booki11 Partners. All rights reserved.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SignInForm;
