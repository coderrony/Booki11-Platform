import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import prisma from '../config/database';
import { hashPassword, comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { sendVerificationEmail, sendAccountVerificationOTPEmail } from '../utils/email';
import { OTPService } from '../utils/otp';
import { RegisterRequest, LoginRequest, EmailVerificationRequest, ResendVerificationRequest } from '../types';

/**
 * Check if email exists in database
 * GET /api/v1/auth/check-email?email=user@example.com
 */
export const checkEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.query;

    if (!email || typeof email !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Email is required',
        exists: false,
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      select: { id: true, email: true },
    });

    res.json({
      success: true,
      exists: !!user,
      email: email.toLowerCase(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to check email',
      exists: false,
    });
  }
};

export const register = async (req: Request<{}, {}, RegisterRequest & { promoCode?: string }>, res: Response): Promise<void> => {
  try {
    const { email, password, firstName, lastName, phone, dateOfBirth, country, promoCode } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existingUser) {
      res.status(400).json({
        success: false,
        message: 'User with this email already exists',
      });
      return;
    }

    const hashedPassword = await hashPassword(password);
    const referralCode = uuidv4().substring(0, 8).toUpperCase();

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash: hashedPassword,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        country: country?.trim() || null,
        referralCode,
        emailVerified: false,
        isActive: false,
        promoCode: promoCode?.trim() || null,
      },
    });

    // Generate and store OTP for account verification (6-digit, 3-5 min TTL)
    const otp = OTPService.generateOTP();
    const otpExpiresAt = OTPService.getOTPExpiryTime();
    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpExpiresAt },
    });

    // Send OTP via email (TTL: 5 minutes)
    await sendAccountVerificationOTPEmail(user.email, `${firstName} ${lastName}`, otp, 5);

    res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email for OTP verification code.',
      data: {
        userId: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Registration failed. Please try again later.',
    });
  }
};

export const login = async (req: Request<{}, {}, LoginRequest>, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        wallet: true,
      },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    const isPasswordValid = await comparePassword(password, user.passwordHash);
    if (!isPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
      return;
    }

    // Check email verification and account status separately
    if (!user.emailVerified) {
      // Generate new OTP if expired or doesn't exist
      const needNewOTP = !user.otp || !user.otpExpiresAt || OTPService.isOTPExpired(user.otpExpiresAt);
      
      if (needNewOTP) {
        const otp = OTPService.generateOTP();
        const otpExpiresAt = OTPService.getOTPExpiryTime();
        
        await prisma.user.update({
          where: { id: user.id },
          data: { otp, otpExpiresAt },
        });

        // Send OTP email
        await sendAccountVerificationOTPEmail(user.email, user.firstName, otp, 5);
        
        if (process.env.NODE_ENV === 'development') {
        }
      }

      res.status(403).json({
        success: false,
        message: 'Please verify your email address. A verification code has been sent to your email.',
        code: 'EMAIL_NOT_VERIFIED',
        redirectTo: `/otp-verification?email=${encodeURIComponent(user.email)}`,
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact support for assistance.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      emailVerified: user.emailVerified,
      isActive: user.isActive,
    } as any);

    // Set secure HTTP-only cookie
    // PRODUCTION: Detect if we're in production AND using HTTPS
    // For localhost testing with NODE_ENV=production, we need secure: false
    const isProduction = process.env.NODE_ENV === 'production';
    const isHttps = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https';
    const isLocalhost = req.get('host')?.includes('localhost') || req.get('host')?.includes('127.0.0.1');
    
    // Only use secure cookies in production with HTTPS (not localhost)
    const useSecureCookie = isProduction && isHttps && !isLocalhost;
    
    // Domain setting: only set for production with actual domain (not localhost)
    const cookieDomain = isProduction && !isLocalhost ? '.booki11.com' : undefined;
    
    res.cookie('booki11_token', token, {
      httpOnly: true, // Prevents XSS attacks - token not accessible via JavaScript
      secure: useSecureCookie, // HTTPS only in production (not localhost)
      sameSite: 'lax', // CSRF protection - works for cross-origin in same-site context
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/', // Cookie available for entire domain
      domain: cookieDomain, // Share cookie across subdomains in production (not localhost)
    });

    res.json({
      success: true,
      message: 'Login successful',
      token, // Add token to response for localStorage storage
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        country: user.country,
        referralCode: user.referralCode,
        emailVerified: user.emailVerified,
        isActive: user.isActive,
        balance: user.wallet?.balance || 0, // Include balance in user object
      },
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          country: user.country,
          referralCode: user.referralCode,
          emailVerified: user.emailVerified,
          isActive: user.isActive,
        },
        wallet: user.wallet ? {
          balance: user.wallet.balance,
          lockedBalance: user.wallet.lockedBalance,
        } : null,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Login failed. Please try again later.',
    });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    // Clear cookie with same options as when it was set
    // IMPORTANT: domain must match the login cookie domain for proper clearing
    const isProduction = process.env.NODE_ENV === 'production';
    const isHttps = req.protocol === 'https' || req.get('x-forwarded-proto') === 'https';
    const isLocalhost = req.get('host')?.includes('localhost') || req.get('host')?.includes('127.0.0.1');
    
    const useSecureCookie = isProduction && isHttps && !isLocalhost;
    const cookieDomain = isProduction && !isLocalhost ? '.booki11.com' : undefined;
    
    res.clearCookie('booki11_token', {
      httpOnly: true,
      secure: useSecureCookie,
      sameSite: 'lax',
      path: '/',
      domain: cookieDomain,
    });
    res.json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Logout failed',
    });
  }
};

export const verifyEmail = async (req: Request<{}, {}, EmailVerificationRequest>, res: Response): Promise<void> => {
  try {
    const { token } = req.body;

    const verification = await prisma.emailVerification.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!verification) {
      res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token',
      });
      return;
    }

    if (verification.expiresAt < new Date()) {
      res.status(400).json({
        success: false,
        message: 'Verification token has expired',
      });
      return;
    }

    await prisma.user.update({
      where: { id: verification.userId },
      data: { emailVerified: true },
    });

    await prisma.emailVerification.delete({
      where: { token },
    });

    res.json({
      success: true,
      message: 'Email verified successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Email verification failed',
    });
  }
};

export const resendVerification = async (req: Request<{}, {}, ResendVerificationRequest>, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    if (user.emailVerified) {
      res.status(400).json({
        success: false,
        message: 'Email is already verified',
      });
      return;
    }

    await prisma.emailVerification.deleteMany({
      where: { userId: user.id },
    });

    const verificationToken = uuidv4();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    await prisma.emailVerification.create({
      data: {
        userId: user.id,
        token: verificationToken,
        expiresAt,
      },
    });

    await sendVerificationEmail(user.email, `${user.firstName} ${user.lastName}`, verificationToken);

    res.json({
      success: true,
      message: 'Verification email sent successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to resend verification email',
    });
  }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        wallet: true,
      },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone,
          dateOfBirth: user.dateOfBirth,
          country: user.country,
          referralCode: user.referralCode,
          emailVerified: user.emailVerified,
          isActive: user.isActive,
          createdAt: user.createdAt,
        },
        wallet: user.wallet ? {
          balance: user.wallet.balance,
          lockedBalance: user.wallet.lockedBalance,
        } : null,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get profile',
    });
  }
};

/**
 * Change Password
 * Allows authenticated users to change their password
 * POST /api/v1/auth/change-password
 */
export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user?.id;
    const { currentPassword, newPassword } = req.body;

    // Validate user authentication
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized. Please login again.',
      });
      return;
    }

    // Validate required fields
    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Current password and new password are required',
      });
      return;
    }

    // Validate password length
    if (newPassword.length < 8) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 8 characters long',
      });
      return;
    }

    // Check if new password is same as current password
    if (currentPassword === newPassword) {
      res.status(400).json({
        success: false,
        message: 'New password must be different from current password',
      });
      return;
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'User not found',
      });
      return;
    }

    // Verify current password
    const isCurrentPasswordValid = await comparePassword(currentPassword, user.passwordHash);
    if (!isCurrentPasswordValid) {
      res.status(401).json({
        success: false,
        message: 'Current password is incorrect',
      });
      return;
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password in database
    await prisma.user.update({
      where: { id: userId },
      data: {
        passwordHash: hashedPassword,
      },
    });

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to change password. Please try again later.',
    });
  }
};
