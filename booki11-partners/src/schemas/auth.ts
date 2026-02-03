import * as z from 'zod';

export const NewPasswordSchema = z
  .object({
    password: z.string().min(8, {
      message: 'Minimum of 8 characters required',
    }),
    confirmPassword: z.string().min(8, {
      message: 'Minimum 8 characters required',
    }),
  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'], // error will show under confirmPassword field
  });

export const ResetSchema = z.object({
  email: z.email({
    message: 'Email is required',
  }),
});

export const LoginSchema = z.object({
  email: z.email({
    message: 'Email is required',
  }),
  password: z.string().min(1, {
    message: 'Password is required',
  }),
});

export type LoginFormType = z.infer<typeof LoginSchema>;

export const RegisterSchema = z
  .object({
    fName: z.string().min(2, 'First Name is required'),
    lName: z.string().min(2, 'Last Name is required'),
    email: z
      .string()
      .min(1, 'Email is required')
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email address'),
    contact: z.enum(['telegram', 'facebook'], {
      message: 'Contact method is required',
    }).optional().refine(val => val !== undefined, {
      message: 'Contact method is required',
    }),
    contactUrl: z.string().min(1, 'Contact URL is required'),
    website: z.string().min(6, {
      message: 'Website is required',
    }),
    phone: z
      .string()
      .min(1, 'Phone number is required')
      .regex(/^\+?[0-9]{10,15}$/, 'Invalid phone number'),
    password: z
      .string()
      .min(8, 'Minimum 8 characters required')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number'),
    confirmPassword: z.string().min(8, 'Minimum 8 characters required'),
    termsAccepted: z.boolean().refine(val => val === true, {
      message: 'You must accept the Terms and Conditions',
    }),

  })
  .refine(data => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'], // error will show under confirmPassword field
  });

export type RegisterFormType = z.infer<typeof RegisterSchema>;