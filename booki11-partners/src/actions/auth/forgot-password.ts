"use server";

import { generateAndStoreOTP } from "@/lib/tokens";
import { sendPasswordResetOTPEmail } from "@/lib/mail";
import { getUserByEmail } from "@/query/user";
import { checkRateLimit, RateLimitPresets } from "@/lib/rate-limiter";
import { sanitizeEmail } from "@/lib/input-sanitizer";

/**
 * Server Action: Request Password Reset
 * 
 * Initiates the password reset flow by:
 * 1. Validating the user exists
 * 2. Generating an OTP for password reset verification
 * 3. Sending the OTP via email
 * 
 * @param {string} email - User's email address
 * @returns {Promise<{error?: string, success?: string}>} Result of the operation
 */
export const requestPasswordReset = async (email: string) => {
  // Sanitize email input
  const cleanEmail = sanitizeEmail(email);

  // Validate email is provided
  if (!cleanEmail) {
    return { error: "Email is required" };
  }

  // Check rate limit for password reset requests
  const rateLimitKey = `forgot-password:${cleanEmail}`;
  const rateLimitResult = checkRateLimit(rateLimitKey, RateLimitPresets.PASSWORD_RESET);

  if (!rateLimitResult.success) {
    if (rateLimitResult.blocked) {
      const minutesLeft = Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 60000);
      return { 
        error: `Too many password reset requests. Please try again after ${minutesLeft} minutes.` 
      };
    }
    return { error: "Too many requests. Please try again later." };
  }

  try {
    // Check if user exists in database
    const user = await getUserByEmail(cleanEmail);
    
    if (!user) {
      // For security, don't reveal if email exists or not
      return { error: "If this email exists, you will receive a verification code." };
    }

    // Check if user's email is verified
    if (!user.emailVerified) {
      return { error: "Please verify your email first before resetting password." };
    }

    // Generate and store OTP for password reset
    const otpData = await generateAndStoreOTP(email);
    
    // Send password reset OTP email
    const emailResult = await sendPasswordResetOTPEmail(email, otpData.otp, otpData.name);

    if (emailResult.success) {
      return { 
        success: "Verification code sent! Please check your email.",
      };
    } else {
      return { error: "Failed to send verification code. Please try again." };
    }
  } catch (error) {
    console.error("Password reset request error:", error);
    return { error: "Failed to process your request. Please try again." };
  }
};

