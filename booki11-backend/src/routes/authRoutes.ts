import { Router } from 'express';
import { register, login, logout, verifyEmail, resendVerification, getProfile, checkEmail, changePassword } from '../controllers/authController';
import { verifyOtp, resendOtp } from '../services/otpService';
import { requestPasswordReset, verifyResetOTP, resetPassword } from '../controllers/passwordResetController';
import { validateRegistration, validateLogin } from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import { validatePasswordMiddleware, validatePasswordResetMiddleware, validatePasswordChangeMiddleware } from '../middleware/passwordValidation';

const router = Router();

// Authentication routes with rate limiting to prevent brute force attacks
router.post('/register', 
  rateLimit({ keyPrefix: 'auth:register', limit: 5, windowSec: 3600 }), // 5 registrations per hour per IP
  validateRegistration, 
  validatePasswordMiddleware, // Validate password strength
  register
);

router.post('/login', 
  rateLimit({ keyPrefix: 'auth:login', limit: 10, windowSec: 600 }), // 10 login attempts per 10 minutes per IP
  validateLogin, 
  login
);
router.post('/logout', logout);

// Email verification routes with rate limiting
router.post('/verify-email', 
  rateLimit({ keyPrefix: 'auth:verify-email', limit: 10, windowSec: 3600 }), 
  verifyEmail
);
router.post('/resend-verification', 
  rateLimit({ keyPrefix: 'auth:resend-verification', limit: 3, windowSec: 3600 }), // 3 resends per hour
  resendVerification
);
router.post('/verify-otp', 
  rateLimit({ keyPrefix: 'auth:verify-otp', limit: 5, windowSec: 600 }), // 5 OTP attempts per 10 minutes
  verifyOtp
);
router.post('/resend-otp', 
  rateLimit({ keyPrefix: 'auth:resend-otp', limit: 3, windowSec: 3600 }), // 3 OTP resends per hour
  resendOtp
);

// Password reset routes with rate limiting
router.post('/forgot-password', 
  rateLimit({ keyPrefix: 'auth:forgot-password', limit: 3, windowSec: 3600 }), // 3 requests per hour
  requestPasswordReset
);
router.post('/verify-reset-otp', 
  rateLimit({ keyPrefix: 'auth:verify-reset-otp', limit: 5, windowSec: 600 }), // 5 attempts per 10 minutes
  verifyResetOTP
);
router.post('/reset-password', 
  rateLimit({ keyPrefix: 'auth:reset-password', limit: 3, windowSec: 3600 }), // 3 resets per hour
  validatePasswordResetMiddleware, // Validate new password strength
  resetPassword
);

// Profile route
router.get('/profile', authenticateToken, getProfile);

// Change password route (authenticated users only)
router.post('/change-password',
  authenticateToken,
  rateLimit({ keyPrefix: 'auth:change-password', limit: 10, windowSec: 3600 }), // 10 password changes per hour
  validatePasswordChangeMiddleware, // Validate new password strength
  changePassword
);

// Email check route
router.get('/check-email', checkEmail);

export default router;
