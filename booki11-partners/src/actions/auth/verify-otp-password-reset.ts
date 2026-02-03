"use server";

import { generatePasswordResetToken, deleteUserResetTokens } from "@/lib/reset-tokens";
import { checkRateLimit, RateLimitPresets } from "@/lib/rate-limiter";
import { sanitizeEmail, sanitizeOTP } from "@/lib/input-sanitizer";
import { prisma } from "@/lib/prisma";

/**
 * Server Action: Verify OTP for Password Reset
 * 
 * Verifies the OTP entered by user for password reset flow.
 * Unlike email verification, this doesn't update emailVerified status.
 * Generates a secure reset token for the next step.
 * 
 * @param {string} email - User's email address
 * @param {string} otp - 6-digit OTP code
 * @returns {Promise<{error?: string, success?: string, redirectTo?: string}>} Verification result
 */
export const verifyOTPForPasswordReset = async (email: string, otp: string) => {
  // Sanitize inputs
  const cleanEmail = sanitizeEmail(email);
  const cleanOTP = sanitizeOTP(otp);

  // Validate inputs
  if (!cleanEmail || !cleanOTP) {
    return { error: "Email and OTP are required" };
  }

  if (cleanOTP.length !== 6) {
    return { error: "OTP must be 6 digits" };
  }

  // Check rate limit
  const rateLimitKey = `otp-reset-verify:${cleanEmail}`;
  const rateLimitResult = checkRateLimit(rateLimitKey, RateLimitPresets.OTP);

  if (!rateLimitResult.success) {
    if (rateLimitResult.blocked) {
      const minutesLeft = Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 60000);
      return { 
        error: `Too many failed attempts. Please try again after ${minutesLeft} minutes.` 
      };
    }
    return { error: "Too many attempts. Please try again later." };
  }

  try {
    // Check if user is temporarily blocked
    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      select: { otpBlockedUntil: true, otpAttempts: true }
    });

    if (user?.otpBlockedUntil && new Date() < user.otpBlockedUntil) {
      const minutesLeft = Math.ceil((user.otpBlockedUntil.getTime() - Date.now()) / 60000);
      return { 
        error: `Account temporarily locked. Please try again after ${minutesLeft} minutes.` 
      };
    }

    // Verify OTP but don't mark email as verified
    const result = await verifyOTPForReset(cleanEmail, cleanOTP);
    
    if (result.success) {
      // Reset OTP attempts
      await prisma.user.update({
        where: { email: cleanEmail },
        data: { 
          otpAttempts: 0,
          otpBlockedUntil: null
        }
      });

      // Delete any existing reset tokens for this user
      await deleteUserResetTokens(cleanEmail);

      // Generate secure reset token
      const resetToken = await generatePasswordResetToken(cleanEmail);

      return { 
        success: "OTP verified! You can now reset your password.",
        redirectTo: `/reset-password?token=${resetToken}`
      };
    } else {
      // Increment failed attempts
      const updatedUser = await prisma.user.update({
        where: { email: cleanEmail },
        data: { 
          otpAttempts: { increment: 1 }
        },
        select: { otpAttempts: true }
      });

      // Block if too many failed attempts
      if (updatedUser.otpAttempts >= 5) {
        await prisma.user.update({
          where: { email: cleanEmail },
          data: {
            otpBlockedUntil: new Date(Date.now() + 20 * 60 * 1000),
            otpAttempts: 0
          }
        });
        return { error: "Too many failed attempts. Account locked for 20 minutes." };
      }

      return { error: result.error };
    }
  } catch (error) {
    console.error("OTP verification error:", error);
    return { error: "Failed to verify OTP. Please try again." };
  }
};

/**
 * Helper function to verify OTP for password reset without updating emailVerified
 * 
 * @param {string} email - User's email address
 * @param {string} otp - 6-digit OTP code
 * @returns {Promise<{error?: string, success?: string}>} Verification result
 */
const verifyOTPForReset = async (email: string, otp: string) => {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    // Check if user exists and has OTP
    if (!user || !user.otp || !user.otpExpires) {
      return { error: 'Invalid OTP or OTP not found' };
    }

    // Check if OTP is expired
    if (new Date() > user.otpExpires) {
      return { error: 'OTP has expired' };
    }

    // Check if OTP matches
    if (user.otp !== otp) {
      return { error: 'Invalid OTP' };
    }

    // Clear OTP without updating emailVerified (important for password reset flow)
    await prisma.user.update({
      where: { email },
      data: {
        otp: null,
        otpExpires: null,
      },
    });

    return { success: 'OTP verified successfully' };
  } catch (error) {
    console.error('Error verifying OTP for password reset:', error);
    return { error: 'Failed to verify OTP' };
  }
};

