import { apiRequest } from "./index";

export const authApi = {
  register: (data: any) => apiRequest('/api/v1/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  login: (data: any) => apiRequest('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  verifyEmail: (token: string) => apiRequest('/api/v1/auth/verify-email', {
    method: 'POST',
    body: JSON.stringify({ token }),
  }),

  resendVerification: (email: string) => apiRequest('/api/v1/auth/resend-verification', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  // New OTP endpoints for email verification
  verifyOtp: (email: string, otp: string) => apiRequest('/api/v1/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  }),

  resendOtp: (email: string) => apiRequest('/api/v1/auth/resend-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  getProfile: () => apiRequest('/api/v1/auth/profile'),

  logout: () => apiRequest('/api/v1/auth/logout', {
    method: 'POST',
  }),

  // Password reset endpoints
  forgotPassword: (email: string) => apiRequest('/api/v1/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  }),

  verifyResetOTP: (email: string, otp: string) => apiRequest('/api/v1/auth/verify-reset-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  }),

  resetPassword: (email: string, otp: string, newPassword: string) => apiRequest('/api/v1/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify({ email, otp, newPassword }),
  }),

  // Change password for authenticated users
  changePassword: (currentPassword: string, newPassword: string) => apiRequest('/api/v1/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  }),
};
