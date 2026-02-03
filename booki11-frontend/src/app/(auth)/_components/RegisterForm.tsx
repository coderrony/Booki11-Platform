'use client';
import { FC, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { RegisterFormType, RegisterSchema } from '@/schemas/auth';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, User, Mail, Phone, Gift, Loader2, ArrowRight, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import FormError from '@/components/FormError';
import FormSuccess from '@/components/FormSuccess';
import { authApi } from '@/lib/apis/auth';
import Link from 'next/link';

interface RegisterFormProps {
  className?: string;
}

const RegisterForm: FC<RegisterFormProps> = () => {
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [showDobError, setShowDobError] = useState(false);
  const router = useRouter();
  
  // Date of Birth state - separate day, month, year (empty by default)
  const currentYear = new Date().getFullYear();
  const [dobDay, setDobDay] = useState('');
  const [dobMonth, setDobMonth] = useState('');
  const [dobYear, setDobYear] = useState('');
  
  const form = useForm<RegisterFormType>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: undefined,
      password: '',
      confirmPassword: '',
      promoCode: '',
      termsAccepted: false,
    },
  });
  
  // Generate years (18 to 100 years ago)
  const years = Array.from({ length: 83 }, (_, i) => currentYear - 18 - i);
  
  // Generate days (1-31)
  const days = Array.from({ length: 31 }, (_, i) => i + 1);
  
  // Months
  const months = [
    { value: '0', label: 'January', short: 'Jan' },
    { value: '1', label: 'February', short: 'Feb' },
    { value: '2', label: 'March', short: 'Mar' },
    { value: '3', label: 'April', short: 'Apr' },
    { value: '4', label: 'May', short: 'May' },
    { value: '5', label: 'June', short: 'Jun' },
    { value: '6', label: 'July', short: 'Jul' },
    { value: '7', label: 'August', short: 'Aug' },
    { value: '8', label: 'September', short: 'Sep' },
    { value: '9', label: 'October', short: 'Oct' },
    { value: '10', label: 'November', short: 'Nov' },
    { value: '11', label: 'December', short: 'Dec' },
  ];
  
  // Update form when dropdowns change
  const handleDateChange = (day: string, month: string, year: string) => {
    const date = new Date(parseInt(year), parseInt(month), parseInt(day));
    form.setValue('dateOfBirth', date);
    // Clear error when user makes a selection
    if (showDobError && day && month && year) {
      setShowDobError(false);
      setError('');
    }
  };
  
  // Get formatted date string
  const getFormattedDate = () => {
    if (!dobDay || !dobMonth || !dobYear) return '';
    const monthName = months.find(m => m.value === dobMonth)?.label || '';
    return `${monthName} ${dobDay}, ${dobYear}`;
  };
  
  // Calculate age
  const calculateAge = () => {
    if (!dobDay || !dobMonth || !dobYear) return 0;
    const today = new Date();
    const birthDate = new Date(parseInt(dobYear), parseInt(dobMonth), parseInt(dobDay));
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const onSubmit = (values: RegisterFormType) => {
    setError('');
    setSuccess('');
    setShowDobError(false);

    // Validate date of birth selection
    if (!dobDay || !dobMonth || !dobYear) {
      setError('Please select your complete date of birth.');
      setShowDobError(true);
      // Scroll to the date of birth field
      document.getElementById('dob-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // Validate age
    const age = calculateAge();
    if (age < 18) {
      setError('You must be at least 18 years old to register.');
      setShowDobError(true);
      document.getElementById('dob-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (age > 100) {
      setError('Please enter a valid date of birth.');
      setShowDobError(true);
      document.getElementById('dob-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    startTransition(async () => {
      try {
        const data = await authApi.register(values) as any;
        
        if (data.success) {
          setSuccess(data.message);
          form.reset();
          // Reset date dropdowns
          setDobDay('');
          setDobMonth('');
          setDobYear('');
          setError('');
          
          // Navigate to OTP verification with email parameter
          const redirectUrl = data.redirectTo || `/otp-verification?email=${encodeURIComponent(values.email)}`;
          router.push(redirectUrl);
        } else {
          setError(data.message);
          setSuccess('');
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

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 pt-24 relative transition-all duration-500"
      style={{
        backgroundColor: '#131B2B',
      }}
    >
      {/* Custom CSS for placeholder visibility and select styling */}
      <style jsx global>{`
        input::placeholder {
          color: #e5e7eb !important;
          opacity: 0.9 !important;
        }
        
        /* Custom select dropdown styling */
        select {
          background-image: none !important;
        }
        
        select option {
          padding: 0.5rem !important;
        }
        
        /* Scrollbar for select options */
        select::-webkit-scrollbar {
          width: 8px;
        }
        
        select::-webkit-scrollbar-track {
          background: #1e293b;
        }
        
        select::-webkit-scrollbar-thumb {
          background: #475569;
          border-radius: 4px;
        }
        
        select::-webkit-scrollbar-thumb:hover {
          background: #64748b;
        }
      `}</style>
      
      <div className="w-full max-w-4xl relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="mb-6">
            <div className="w-20 h-20 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-2xl ring-4 ring-green-400/30">
              <span className="text-white font-bold text-3xl">B</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">Join Booki11 Platform</h1>
          <p className="text-gray-300 mb-4 text-lg max-w-md mx-auto leading-relaxed">
            Create your account and start betting on cricket matches
          </p>
          <p className="text-gray-400 text-base">
            Already have an account?{' '}
            <Link href="/login" className="text-green-400 hover:text-green-300 transition-colors font-semibold underline decoration-2 underline-offset-2">
              Sign In
            </Link>
          </p>
        </div>

        {/* Form */}
        <div className="bg-white/5 backdrop-blur-xl rounded-3xl p-10 border border-white/10 shadow-2xl ring-1 ring-white/5">
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* First Name and Last Name Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  First Name <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                  <Input
                    {...form.register('firstName')}
                    placeholder="Enter your first name"
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                </div>
                {form.formState.errors.firstName && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.firstName.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Last Name <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                  <Input
                    {...form.register('lastName')}
                    placeholder="Enter your last name"
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                </div>
                {form.formState.errors.lastName && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.lastName.message}</p>
                )}
              </div>
            </div>

            {/* Email and Phone Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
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
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                </div>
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
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Phone Number <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                  <Input
                    {...form.register('phone')}
                    placeholder="Enter your phone number"
                    type="tel"
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
                {form.formState.errors.phone && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.phone.message}</p>
                )}
              </div>
            </div>

            {/* Date of Birth and Promo Code Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div id="dob-section" className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Date of Birth <span className="text-red-400">*</span>
                  <span className="text-xs font-normal text-gray-400 ml-2">(Select all fields)</span>
                </label>
                <div className="grid grid-cols-3 gap-2 sm:gap-3">
                  {/* Day Dropdown */}
                  <div className="relative group">
                    <select
                      value={dobDay}
                      onChange={(e) => {
                        setDobDay(e.target.value);
                        handleDateChange(e.target.value, dobMonth, dobYear);
                      }}
                      disabled={isPending}
                      className={`w-full bg-white/10 border ${
                        showDobError && !dobDay 
                          ? 'border-red-400 focus:border-red-400 focus:ring-red-400/20' 
                          : 'border-white/20 focus:border-green-400 focus:ring-green-400/20'
                      } text-white focus:ring-2 backdrop-blur-sm h-14 pl-2.5 pr-7 sm:pl-4 sm:pr-9 rounded-xl transition-all duration-200 hover:bg-white/15 appearance-none cursor-pointer font-medium text-sm sm:text-base`}
                    >
                      <option value="" disabled className="bg-[#1e293b] text-white">Day</option>
                      {days.map((day) => (
                        <option key={day} value={day} className="bg-[#1e293b] text-white">
                          {day}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-gray-400"></div>
                    </div>
                  </div>

                  {/* Month Dropdown */}
                  <div className="relative group">
                    <select
                      value={dobMonth}
                      onChange={(e) => {
                        setDobMonth(e.target.value);
                        handleDateChange(dobDay, e.target.value, dobYear);
                      }}
                      disabled={isPending}
                      className={`w-full bg-white/10 border ${
                        showDobError && !dobMonth 
                          ? 'border-red-400 focus:border-red-400 focus:ring-red-400/20' 
                          : 'border-white/20 focus:border-green-400 focus:ring-green-400/20'
                      } text-white focus:ring-2 backdrop-blur-sm h-14 pl-2.5 pr-7 sm:pl-4 sm:pr-9 rounded-xl transition-all duration-200 hover:bg-white/15 appearance-none cursor-pointer font-medium text-sm sm:text-base`}
                    >
                      <option value="" disabled className="bg-[#1e293b] text-white">Month</option>
                      {months.map((month) => (
                        <option key={month.value} value={month.value} className="bg-[#1e293b] text-white">
                          {month.short}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-gray-400"></div>
                    </div>
                  </div>

                  {/* Year Dropdown */}
                  <div className="relative group">
                    <select
                      value={dobYear}
                      onChange={(e) => {
                        setDobYear(e.target.value);
                        handleDateChange(dobDay, dobMonth, e.target.value);
                      }}
                      disabled={isPending}
                      className={`w-full bg-white/10 border ${
                        showDobError && !dobYear 
                          ? 'border-red-400 focus:border-red-400 focus:ring-red-400/20' 
                          : 'border-white/20 focus:border-green-400 focus:ring-green-400/20'
                      } text-white focus:ring-2 backdrop-blur-sm h-14 pl-2.5 pr-7 sm:pl-4 sm:pr-9 rounded-xl transition-all duration-200 hover:bg-white/15 appearance-none cursor-pointer font-medium text-sm sm:text-base`}
                    >
                      <option value="" disabled className="bg-[#1e293b] text-white">Year</option>
                      {years.map((year) => (
                        <option key={year} value={year} className="bg-[#1e293b] text-white">
                          {year}
                        </option>
                      ))}
                    </select>
                    <div className="absolute right-2 sm:right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <div className="w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-t-[5px] border-t-gray-400"></div>
                    </div>
                  </div>
                </div>
                
                {/* Display selected date and age or prompt */}
                {dobDay && dobMonth && dobYear ? (
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs sm:text-sm">
                      <div className="flex items-center gap-1.5 sm:gap-2 text-green-400">
                        <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        <span className="font-medium">{getFormattedDate()}</span>
                      </div>
                      <div className="text-gray-400">
                        • Age: <span className={`font-semibold ${
                          calculateAge() < 18 || calculateAge() > 100 ? 'text-red-400' : 'text-white'
                        }`}>{calculateAge()} years</span>
                      </div>
                    </div>
                    {(calculateAge() < 18 || calculateAge() > 100) && (
                      <p className="text-red-300 text-xs sm:text-sm flex items-start gap-1.5 bg-red-500/10 border border-red-500/20 rounded-lg p-2.5">
                        <span className="text-red-400 font-bold flex-shrink-0">⚠</span>
                        <span>
                          {calculateAge() < 18 
                            ? 'You must be at least 18 years old to register.' 
                            : 'Age must be less than 100 years.'}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="mt-3">
                    <p className="text-gray-400 text-xs sm:text-sm flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-lg p-2.5">
                      <Calendar className="w-3.5 h-3.5 text-gray-500" />
                      <span>Please select your date of birth from the dropdowns above</span>
                    </p>
                  </div>
                )}
                
                {form.formState.errors.dateOfBirth && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.dateOfBirth.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Promo Code <span className="text-green-400 font-medium">(Optional)</span>
                </label>
                <div className="relative group">
                  <Gift className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5 group-focus-within:text-green-400 transition-colors" />
                  <Input
                    {...form.register('promoCode')}
                    placeholder="Enter promo code if you have one"
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-12 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                  />
                </div>
                {form.formState.errors.promoCode && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.promoCode.message}</p>
                )}
              </div>
            </div>

            {/* Password and Confirm Password Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Password <span className="text-red-400">*</span>
                </label>
                <div className="relative group">
                  <Input
                    {...form.register('password')}
                    placeholder="Create a strong password"
                    type={showPassword ? "text" : "password"}
                    disabled={isPending}
                    className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-4 pr-24 rounded-xl transition-all duration-200 hover:bg-white/15"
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
                {form.watch('password') && (
                  <div className="mt-3 p-3 bg-white/5 rounded-lg border border-white/10">
                    <p className={`text-sm ${passwordStrength.color}`}>
                      Password strength: <span className="font-semibold">{passwordStrength.level}</span>
                    </p>
                  </div>
                )}
                {form.formState.errors.password && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.password.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <label className="block text-sm font-semibold text-gray-200 mb-3">
                  Confirm Password <span className="text-red-400">*</span>
                </label>
                <Input
                  {...form.register('confirmPassword')}
                  placeholder="Confirm your password"
                  type="password"
                  disabled={isPending}
                  className="bg-white/10 border-white/20 text-white placeholder-gray-300 focus:border-green-400 focus:ring-2 focus:ring-green-400/20 backdrop-blur-sm h-14 pl-4 pr-4 rounded-xl transition-all duration-200 hover:bg-white/15"
                />
                {form.formState.errors.confirmPassword && (
                  <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            {/* Terms and Conditions */}
            <div className="flex items-start space-x-4 p-4 bg-white/5 rounded-xl border border-white/10">
              <div className="flex items-center h-5 mt-1">
                <input
                  {...form.register('termsAccepted')}
                  type="checkbox"
                  disabled={isPending}
                  className="w-5 h-5 text-green-600 bg-white/20 border-white/30 rounded focus:ring-green-500 focus:ring-2 transition-colors"
                />
              </div>
              <div className="text-sm text-gray-300 leading-relaxed">
                <label className="cursor-pointer">
                  By creating an account, you agree to our{' '}
                  <Link href="/terms" className="text-green-400 hover:text-green-300 underline decoration-2 underline-offset-2 font-semibold transition-colors">
                    Terms and Conditions
                  </Link>{' '}
                  and{' '}
                  <Link href="/privacy" className="text-green-400 hover:text-green-300 underline decoration-2 underline-offset-2 font-semibold transition-colors">
                    Privacy Policy
                  </Link>
                </label>
              </div>
            </div>
            {form.formState.errors.termsAccepted && (
              <p className="text-red-300 text-sm mt-2 ml-1">{form.formState.errors.termsAccepted.message}</p>
            )}

            {/* Error and Success Messages */}
            <FormError message={error} />
            <FormSuccess message={success} />

            {/* Submit Button */}
            <div className="pt-4">
              <Button
                type="submit"
                disabled={isPending || !form.watch('termsAccepted')}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-semibold py-5 rounded-2xl transition-all duration-300 shadow-2xl hover:shadow-green-500/25 text-lg disabled:opacity-50 disabled:cursor-not-allowed relative group ring-2 ring-green-500/20 hover:ring-green-400/30"
              >
                {isPending && (
                  <Loader2 className="w-6 h-6 animate-spin mr-3" />
                )}
                <span className="relative z-10">
                  {isPending ? 'Creating account...' : 'Create account'}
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

export default RegisterForm;
