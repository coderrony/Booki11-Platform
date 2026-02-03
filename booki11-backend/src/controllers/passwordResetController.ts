import { Request, Response } from 'express';
import prisma from '../config/database';
import { hashPassword } from '../utils/password';
import { OTPService } from '../utils/otp';
import { sendPasswordResetOTPEmail } from '../utils/email';

/**
 * Request Password Reset
 * Generates OTP and sends to user's email
 */
export const requestPasswordReset = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({
        success: false,
        message: 'Email is required',
      });
      return;
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      res.status(404).json({
        success: false,
        message: 'No account found with this email address',
      });
      return;
    }

    // Check if email is verified
    if (!user.emailVerified) {
      res.status(400).json({
        success: false,
        message: 'Please verify your email first before resetting password',
        redirectTo: `/otp-verification?email=${encodeURIComponent(user.email)}`,
      });
      return;
    }

    // Generate OTP for password reset
    const otp = OTPService.generateOTP();
    const otpExpiresAt = OTPService.getOTPExpiryTime();

    // Store OTP in database
    await prisma.user.update({
      where: { id: user.id },
      data: { otp, otpExpiresAt },
    });

    // Send OTP email
    const mailOk = await sendPasswordResetOTPEmail(
      user.email,
      `${user.firstName}`,
      otp,
      3 // 3 minutes expiry
    );

    if (process.env.NODE_ENV === 'development') {
    }

    res.json({
      success: mailOk.ok,
      message: mailOk.ok 
        ? 'Password reset OTP sent to your email' 
        : 'Failed to send OTP email. Please try again.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error during password reset request',
    });
  }
};

/**
 * Verify Password Reset OTP
 * Validates the OTP before allowing password reset
 */
export const verifyResetOTP = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({
        success: false,
        message: 'Email and OTP are required',
      });
      return;
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.otp || !user.otpExpiresAt) {
      res.status(400).json({
        success: false,
        message: 'Invalid OTP or session expired',
      });
      return;
    }

    // Check if OTP expired
    if (OTPService.isOTPExpired(user.otpExpiresAt)) {
      res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.',
      });
      return;
    }

    // Validate OTP
    if (!OTPService.validateOTP(otp, user.otp)) {
      res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please check and try again.',
      });
      return;
    }

    res.json({
      success: true,
      message: 'OTP verified successfully. You can now reset your password.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error during OTP verification',
    });
  }
};

/**
 * Reset Password
 * Updates user's password after OTP verification
 */
export const resetPassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'Email, OTP, and new password are required',
      });
      return;
    }

    // Validate password length
    if (newPassword.length < 8) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long',
      });
      return;
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user || !user.otp || !user.otpExpiresAt) {
      res.status(400).json({
        success: false,
        message: 'Invalid session. Please request password reset again.',
      });
      return;
    }

    // Check if OTP expired
    if (OTPService.isOTPExpired(user.otpExpiresAt)) {
      res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new one.',
      });
      return;
    }

    // Validate OTP one more time
    if (!OTPService.validateOTP(otp, user.otp)) {
      res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again.',
      });
      return;
    }

    // Hash new password
    const hashedPassword = await hashPassword(newPassword);

    // Update password and clear OTP
    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash: hashedPassword,
        otp: null,
        otpExpiresAt: null,
      },
    });

    res.json({
      success: true,
      message: 'Password reset successfully. You can now login with your new password.',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Internal server error during password reset',
    });
  }
};
