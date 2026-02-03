import * as z from 'zod';
import { containsSQLInjection, logSecurityViolation } from '@/lib/sanitize';

// Custom validator for email security
const secureEmailValidator = (email: string) => {
  // Check for SQL injection attempts
  if (containsSQLInjection(email)) {
    logSecurityViolation('SQL_INJECTION_ATTEMPT', email, 'Email field');
    return false;
  }
  
  // Additional email validation
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

// Custom validator for string fields to prevent XSS and SQL injection
const secureStringValidator = (value: string, fieldName: string) => {
  if (containsSQLInjection(value)) {
    logSecurityViolation('SQL_INJECTION_ATTEMPT', value, fieldName);
    return false;
  }
  
  // Check for script tags
  if (/<script|javascript:|onerror=/i.test(value)) {
    logSecurityViolation('XSS_ATTEMPT', value, fieldName);
    return false;
  }
  
  return true;
};

// Schema for user registration with enhanced security
export const RegisterSchema = z
  .object({
    firstName: z
      .string()
      .min(2, 'First Name must be at least 2 characters')
      .max(50, 'First Name must not exceed 50 characters')
      .regex(/^[a-zA-Z\s'-]+$/, 'First Name can only contain letters, spaces, hyphens and apostrophes')
      .refine((val) => secureStringValidator(val, 'firstName'), {
        message: 'Invalid first name format'
      }),
    
    lastName: z
      .string()
      .min(2, 'Last Name must be at least 2 characters')
      .max(50, 'Last Name must not exceed 50 characters')
      .regex(/^[a-zA-Z\s'-]+$/, 'Last Name can only contain letters, spaces, hyphens and apostrophes')
      .refine((val) => secureStringValidator(val, 'lastName'), {
        message: 'Invalid last name format'
      }),
    
    email: z
      .string()
      .min(1, 'Email is required')
      .max(254, 'Email must not exceed 254 characters')
      .email('Invalid email address')
      .refine(secureEmailValidator, {
        message: 'Invalid or unsafe email format'
      }),
      
    phone: z
      .string()
      .min(1, 'Phone number is required')
      .regex(/^\+?[0-9]{10,15}$/, 'Phone number must be 10-15 digits (optional + prefix)'),
    
    dateOfBirth: z.date().refine((date) => {
        const today = new Date();
        const eighteenYearsAgo = new Date(
          today.getFullYear() - 18,
          today.getMonth(),
          today.getDate()
        );
        return date <= eighteenYearsAgo;
      }, "You must be at least 18 years old"),
    
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .refine((password) => {
        // Check for common weak passwords
        const weakPasswords = ['password', '12345678', 'qwerty', 'admin123'];
        return !weakPasswords.some(weak => password.toLowerCase().includes(weak));
      }, {
        message: 'Password is too common. Please choose a stronger password'
      }),
    
    confirmPassword: z.string().min(8, 'Minimum 8 characters required'),
    
    promoCode: z
      .string()
      .max(20, 'Promo code must not exceed 20 characters')
      .optional()
      .refine((val) => !val || secureStringValidator(val, 'promoCode'), {
        message: 'Invalid promo code format'
      }),
    
    termsAccepted: z.boolean().refine(val => val === true, {
      message: 'You must accept the Terms and Conditions',
    }),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterFormType = z.infer<typeof RegisterSchema>;

// Login schema with security validation
export const LoginSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .refine(secureEmailValidator, {
      message: 'Invalid or unsafe email format'
    }),
  
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password too long'),
});

export type LoginFormType = z.infer<typeof LoginSchema>;

// OTP Verification Schema
export const OTPSchema = z.object({
  otp: z
    .string()
    .length(6, 'OTP must be exactly 6 digits')
    .regex(/^[0-9]{6}$/, 'OTP must contain only numbers'),
});

export type OTPFormType = z.infer<typeof OTPSchema>;

// Forgot Password Schema
export const ForgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, 'Email is required')
    .email('Invalid email address')
    .refine(secureEmailValidator, {
      message: 'Invalid or unsafe email format'
    }),
});

export type ForgotPasswordFormType = z.infer<typeof ForgotPasswordSchema>;

// Reset Password Schema
export const ResetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must not exceed 128 characters')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    
    confirmPassword: z.string().min(8, 'Minimum 8 characters required'),
  })
  .refine(data => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormType = z.infer<typeof ResetPasswordSchema>;