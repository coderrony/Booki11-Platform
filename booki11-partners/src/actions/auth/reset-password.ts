"use server";

import { getUserByEmail } from "@/query/user";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { verifyPasswordResetToken, consumePasswordResetToken } from "@/lib/reset-tokens";
import { checkRateLimit, RateLimitPresets } from "@/lib/rate-limiter";

/**
 * Server Action: Reset Password
 * 
 * Resets user's password after OTP verification using secure token.
 * This action requires a valid reset token generated after OTP verification.
 * 
 * @param {string} token - Secure reset token from OTP verification
 * @param {string} password - New password
 * @returns {Promise<{error?: string, success?: string}>} Result of password reset
 */
export const resetPassword = async (
  token: string, 
  password: string
) => {
  // Validate inputs
  if (!token || !password) {
    return { error: "Token and password are required" };
  }

  // Validate token format (should be 64 character hex string)
  if (token.length !== 64 || !/^[a-f0-9]{64}$/.test(token)) {
    return { error: "Invalid reset token" };
  }

  // Validate password strength
  if (password.length < 8) {
    return { error: "Password must be at least 8 characters long" };
  }

  // Check password complexity
  if (!/[A-Z]/.test(password)) {
    return { error: "Password must contain at least one uppercase letter" };
  }
  if (!/[a-z]/.test(password)) {
    return { error: "Password must contain at least one lowercase letter" };
  }
  if (!/[0-9]/.test(password)) {
    return { error: "Password must contain at least one number" };
  }

  try {
    // Verify and get email from token
    const email = await verifyPasswordResetToken(token);
    
    if (!email) {
      return { error: "Invalid or expired reset token. Please request a new password reset." };
    }

    // Check rate limit for password reset attempts
    const rateLimitKey = `password-reset:${email}`;
    const rateLimitResult = checkRateLimit(rateLimitKey, RateLimitPresets.PASSWORD_RESET);

    if (!rateLimitResult.success) {
      if (rateLimitResult.blocked) {
        const minutesLeft = Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 60000);
        return { 
          error: `Too many password reset attempts. Please try again after ${minutesLeft} minutes.` 
        };
      }
      return { error: "Too many attempts. Please try again later." };
    }

    // Check if user exists
    const user = await getUserByEmail(email);
    
    if (!user) {
      // Consume token even if user not found (security best practice)
      await consumePasswordResetToken(token);
      return { error: "User not found" };
    }

    // Check if email is verified
    if (!user.emailVerified) {
      await consumePasswordResetToken(token);
      return { error: "Please verify your email first." };
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Update user's password
    await prisma.user.update({
      where: { email },
      data: {
        password: hashedPassword,
      },
    });

    // Consume (delete) the reset token to prevent reuse
    await consumePasswordResetToken(token);

    return { 
      success: "Password reset successful! You can now sign in with your new password.",
    };
  } catch (error) {
    console.error("Password reset error:", error);
    return { error: "Failed to reset password. Please try again." };
  }
};

