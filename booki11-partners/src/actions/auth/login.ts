'use server';

import { AuthError } from 'next-auth';
import { signIn } from '@/auth';
import { LoginFormType, LoginSchema } from '@/schemas/auth';
// NOTE: We avoid using redirect() from a server action to prevent
// the client from receiving a NEXT_REDIRECT digest as an error.

import { getUserByEmail } from '@/query/user';
import { generateAndStoreOTP } from '@/lib/tokens';
import { sendOTPEmail } from '@/lib/mail';

import { DEFAULT_LOGIN_ADMIN_REDIRECT, DEFAULT_LOGIN_PARTNER_REDIRECT,DEFAULT_LOGIN_SUPPORT_REDIRECT } from '@/routes';
import { checkRateLimit, RateLimitPresets, resetRateLimit } from '@/lib/rate-limiter';
import { sanitizeEmail } from '@/lib/input-sanitizer';

export const login = async (values: LoginFormType, callbackUrl: string) => {
  const validatedFields = LoginSchema.safeParse(values);

  if (!validatedFields.success) {
    return { error: 'Invalid fields!' };
  }

  const { email, password } = validatedFields.data;
  const cleanEmail = sanitizeEmail(email);

  // Check rate limit for login attempts
  const rateLimitKey = `login:${cleanEmail}`;
  const rateLimitResult = checkRateLimit(rateLimitKey, RateLimitPresets.AUTH);

  if (!rateLimitResult.success) {
    if (rateLimitResult.blocked) {
      const minutesLeft = Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 60000);
      return { 
        error: `Too many failed login attempts. Please try again after ${minutesLeft} minutes.` 
      };
    }
    return { error: 'Too many login attempts. Please try again later.' };
  }

  const existingUser = await getUserByEmail(cleanEmail);


  if (!existingUser || !existingUser.email || !existingUser.password) {
    return { error: 'Email does not exist!' };
  }

  // Check if email is verified
  if (!existingUser.emailVerified) {
    try {
      // Generate and store new OTP
      const otpData = await generateAndStoreOTP(email);
      
      // Send OTP email
      const emailResult = await sendOTPEmail(email, otpData.otp, otpData.name);
      
      if (emailResult.success) {
        return { 
          error: 'Email not verified! We\'ve sent a new OTP to your email. Please verify to continue.',
          redirectTo: `/otp-verification?email=${encodeURIComponent(email)}`
        };
      } else {
        return { 
          error: 'Email not verified! Please check your email for OTP verification or try resending.',
          redirectTo: `/otp-verification?email=${encodeURIComponent(email)}`
        };
      }
    } catch (error) {
      console.error('Error sending OTP during login:', error);
      return { 
        error: 'Email not verified! Please go to OTP verification page and resend OTP.',
        redirectTo: `/otp-verification?email=${encodeURIComponent(email)}`
      };
    }
  }

  // Check user status BEFORE attempting authentication
  if (existingUser.status === 'PENDING') {
    return { 
      error: 'Your account verification is in progress. Please wait 24 hours for our team to review and approve your information. Your account will be activated within the specified timeframe.' 
    };
  }

  if (existingUser.status === 'RESTRICTED') {
    return { 
      error: 'Your account has been restricted due to policy violations. Please contact our support team immediately for assistance and account restoration.' 
    };
  }

  let redirectPage = DEFAULT_LOGIN_PARTNER_REDIRECT;
  if (existingUser.role === 'PARTNER') {
    redirectPage = DEFAULT_LOGIN_PARTNER_REDIRECT;
  }
  if (existingUser.role === 'ADMIN') {
    redirectPage = DEFAULT_LOGIN_ADMIN_REDIRECT;
  }
  if (existingUser.role === 'SUPPORT') {
    redirectPage = DEFAULT_LOGIN_SUPPORT_REDIRECT;
  }


  try {
    // Use signIn without redirect so we can handle navigation on the client
    const result = await signIn('credentials', {
      email,
      password,
      redirect: false,
    });

    // Log the result for debugging
    // console.log('SignIn result:', result);

    // If NextAuth returns an error, surface an appropriate message
    if (result?.error) {
      switch (result.error) {
        case 'CredentialsSignin':
          return { error: 'Invalid credentials!' };
        case 'CallbackRouteError':
          return { error: 'Authentication failed. Please check your credentials and try again.' };
        default:
          return { error: 'Something went wrong!' };
      }
    }

    // Check for successful authentication
    // NextAuth signIn with redirect: false returns different structures
    // Success can be: result.ok === true, result.url exists, or no error
    if (result?.ok === true || result?.url || (!result?.error && result !== null)) {
      // Reset rate limit on successful login
      resetRateLimit(rateLimitKey);
      return { success: 'Login successful!', redirectTo: callbackUrl || redirectPage };
    }

    // If result is null/undefined but no error was thrown, consider it success
    if (!result) {
      // Reset rate limit on successful login
      resetRateLimit(rateLimitKey);
      return { success: 'Login successful!', redirectTo: callbackUrl || redirectPage };
    }

    // Defensive fallback
    return { error: 'Unexpected authentication response.' };
  } catch (error: any) {
    // console.log('auth/login error ', error);
    
    if (error instanceof AuthError) {
      // First check for custom messages in error.cause.message or error.message
      const errorMessage = error.cause?.message || error.message || '';
      
      // console.log('Error message:', errorMessage);
      
      // Check for our specific status messages
      if (typeof errorMessage === 'string' && errorMessage.includes('verification is in progress')) {
        return { error: 'Your account verification is in progress. Please wait 24 hours for our team to review and approve your information. Your account will be activated within the specified timeframe.' };
      }
      
      if (typeof errorMessage === 'string' && errorMessage.includes('restricted due to policy')) {
        return { error: 'Your account has been restricted due to policy violations. Please contact our support team immediately for assistance and account restoration.' };
      }
      
      if (typeof errorMessage === 'string' && errorMessage.includes('Email not verified')) {
        return { error: 'Email not verified. Please check your email for OTP verification.' };
      }
      
      // If we have a custom message, return it
      if (typeof errorMessage === 'string' && errorMessage && !errorMessage.includes('Read more at')) {
        return { error: errorMessage };
      }

      // Handle specific error types
      switch (error.type) {
        case 'CredentialsSignin':
          return { error: 'Invalid credentials!' };
        case 'CallbackRouteError':
          return { error: 'Authentication failed. Please check your credentials and try again.' };
        default:
          return { error: 'Something went wrong!' };
      }
    }

    throw error;
  }
};
