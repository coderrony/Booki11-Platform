'use client';
import { FC, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterFormType, RegisterSchema } from '@/schemas/auth';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, ChevronDown, Globe, Loader2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import Link from 'next/link';

const RegisterForm: FC = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  
  const form = useForm<RegisterFormType>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      fName: '',
      lName: '',
      email: '',
      contactUrl: '',
      website: '',
      phone: '',
      password: '',
      confirmPassword: '',
      termsAccepted: false,
    },
  });

  const onSubmit = (values: RegisterFormType) => {
    setError('');
    setSuccess('');

    startTransition(async () => {
      try {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        });
        
        const data = await response.json();
        
        if (!response.ok) {
          throw new Error(data?.error || 'Registration failed');
        }
        
      if (data.error) {
        setError(data.error);
        setSuccess('');
          return;
        }
        
        if (data.success) {
        setSuccess(data.success);
          form.reset();
        setError('');
          
          // Smooth navigation with slight delay for better UX
          setTimeout(() => {
            router.push(data.redirectTo || '/otp-verification');
          }, 1000);
      }
      } catch (err: any) {
        setError(err.message || 'Registration failed. Please try again.');
            setSuccess('');
      }
    });
  };

  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { level: '', color: '' };
    if (password.length < 6) return { level: 'Very Weak', color: 'text-red-500' };
    if (password.length < 8) return { level: 'Weak', color: 'text-orange-500' };
    if (password.length < 10) return { level: 'Medium', color: 'text-yellow-500' };
    return { level: 'Strong', color: 'text-green-500' };
  };

  const passwordStrength = getPasswordStrength(form.watch('password'));

  const emailDomains = ['gmail.com', 'yahoo.com', 'outlook.com'];

  const handleEmailDomainClick = (domain: string) => {
    const currentEmail = form.getValues('email');
    const emailPart = currentEmail.split('@')[0];
    form.setValue('email', `${emailPart}@${domain}`);
  };

  const handleContactChange = (contact: 'telegram' | 'facebook') => {
    form.setValue('contact', contact);
    // Clear the URL field when changing contact method
    form.setValue('contactUrl', '');
  };

  return (
    <div
      className={`min-h-screen flex items-center justify-center p-3 sm:p-4 pt-20 sm:pt-24 relative transition-all duration-500 ${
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
      
      {/* Custom CSS for placeholder visibility and dropdown styling */}
      <style jsx global>{`
        input::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
        select::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
        select option {
          background-color: #1e293b !important;
          color: #ffffff !important;
        }
        select option:hover {
          background-color: #334155 !important;
        }
        select option:checked {
          background-color: #334155 !important;
        }
      `}</style>
      
      <div className="w-full max-w-4xl relative z-10">
        {/* Header */}
        <div className="text-center mb-6 sm:mb-8">
          <div className="mb-3 sm:mb-4">
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center mx-auto mb-3 sm:mb-4">
              <span className="text-white font-bold text-xl sm:text-2xl">B</span>
            </div>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">Join Booki11 Partners</h1>
          <p className="text-gray-300 mb-2 sm:mb-3 text-sm sm:text-base">
            Start earning commission from sports betting
          </p>
          <p className="text-gray-300 text-sm sm:text-base">
            Have an account?{' '}
            <Link href="/sign-in" className="text-blue-400 hover:text-blue-300 transition-colors cursor-pointer">
              Sign In
            </Link>
          </p>
        </div>

        {/* Form */}
        <div className="bg-white/10 backdrop-blur-md rounded-xl sm:rounded-2xl p-4 sm:p-8 border border-white/20 shadow-2xl">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* First Name and Last Name Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  First Name <span className="text-red-400">*</span>
                </label>
                    <Input
                  {...form.register('fName')}
                  placeholder="Enter your first name"
                      disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 placeholder-opacity-80 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
                {form.formState.errors.fName && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.fName.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Last Name <span className="text-red-400">*</span>
                </label>
                    <Input
                  {...form.register('lName')}
                  placeholder="Enter your last name"
                      disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 placeholder-opacity-80 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
                {form.formState.errors.lName && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.lName.message}</p>
                )}
              </div>
            </div>

            {/* Email and Phone Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Email Address <span className="text-red-400">*</span>
                </label>
                <Input
                  {...form.register('email')}
                  placeholder="Enter your email address"
                  type="email"
                  disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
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
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Phone Number <span className="text-red-400">*</span>
                </label>
                    <Input
                  {...form.register('phone')}
                  placeholder="Enter your phone number"
                  type="tel"
                      disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
                {form.formState.errors.phone && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.phone.message}</p>
                )}
              </div>
            </div>

            {/* Contact Method and Profile URL Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Preferred Contact Method <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <select
                    {...form.register('contact')}
                    onChange={(e) => handleContactChange(e.target.value as 'telegram' | 'facebook')}
                    disabled={isPending}
                    className="w-full bg-white/20 border border-white/30 text-white rounded-md px-3 py-3 pr-8 appearance-none focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                    style={{
                      backgroundColor: 'rgba(255, 255, 255, 0.2)',
                      color: '#ffffff'
                    }}
                    defaultValue=""
                  >
                    <option value="" disabled>Select Contact Method</option>
                    <option value="telegram" style={{ backgroundColor: '#1e293b', color: '#ffffff' }}>Telegram</option>
                    <option value="facebook" style={{ backgroundColor: '#1e293b', color: '#ffffff' }}>Facebook</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4 pointer-events-none" />
                </div>
                {form.formState.errors.contact && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.contact.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Profile URL <span className="text-red-400">*</span>
                </label>
                <Input
                  {...form.register('contactUrl')}
                  placeholder={form.watch('contact') === 'telegram' ? 'https://t.me/yourusername' : form.watch('contact') === 'facebook' ? 'https://facebook.com/yourusername' : 'Select contact method first'}
                  type="url"
                  disabled={isPending || !form.watch('contact')}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
                {form.formState.errors.contactUrl && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.contactUrl.message}</p>
                )}
              </div>
                    </div>

            {/* Password and Confirm Password Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Password <span className="text-red-400">*</span>
                </label>
                    <div className="relative">
                      <Input
                    {...form.register('password')}
                    placeholder="Create a strong password"
                    type={showPassword ? "text" : "password"}
                        disabled={isPending}
                    className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12 pr-20"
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
                {form.watch('password') && (
                  <p className={`text-sm mt-2 ${passwordStrength.color}`}>
                    Password strength: <span className="font-medium">{passwordStrength.level}</span>
                  </p>
                )}
                {form.formState.errors.password && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.password.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Confirm Password <span className="text-red-400">*</span>
                </label>
                <Input
                  {...form.register('confirmPassword')}
                  placeholder="Confirm your password"
                  type="password"
                  disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
                {form.formState.errors.confirmPassword && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            {/* Website Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Website <span className="text-red-400">*</span>
                </label>
                    <div className="relative">
                  <Globe className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
                      <Input
                    {...form.register('website')}
                    placeholder="https://yourwebsite.com"
                    type="url"
                        disabled={isPending}
                    className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12 pl-10"
                      />
                    </div>
                {form.formState.errors.website && (
                  <p className="text-red-300 text-sm mt-1">{form.formState.errors.website.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Ref ID <span className="text-gray-500 text-xs">(Optional)</span>
                </label>
                <Input
                  placeholder="Enter referral ID (optional)"
                  type="text"
                  disabled={isPending}
                  className="bg-white/20 border-white/30 text-white placeholder-gray-200 focus:border-blue-400 focus:ring-blue-400 backdrop-blur-sm h-12"
                />
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="flex items-start space-x-3">
              <div className="flex items-center h-5">
                <input
                  {...form.register('termsAccepted')}
                  type="checkbox"
                  disabled={isPending}
                  className="w-4 h-4 text-blue-600 bg-white/20 border-white/30 rounded focus:ring-blue-500 focus:ring-2"
            />
          </div>
              <div className="text-sm text-gray-300">
                <label className="cursor-pointer">
                  By pressing the &quot;Register&quot; button, you agree to the{' '}
                  <Link href="/terms-and-conditions" className="text-blue-400 hover:text-blue-300 underline cursor-pointer">
                    Terms and Conditions
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy-policy" className="text-blue-400 hover:text-blue-300 underline cursor-pointer">
                    Privacy Policy
                  </Link>
                </label>
              </div>
            </div>
            {form.formState.errors.termsAccepted && (
              <p className="text-red-300 text-sm mt-1">{form.formState.errors.termsAccepted.message}</p>
            )}

            {/* Error and Success Messages */}
          <FormError message={error} />
          <FormSuccess message={success} />

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isPending || !form.watch('termsAccepted')}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl text-base disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer relative group"
            >
              {isPending && (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              )}
              {isPending ? 'Creating account...' : 'Create account'}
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

export default RegisterForm;
