"use server";

import { generateAndStoreOTP } from "@/lib/tokens";
import { sendOTPEmail } from "@/lib/mail";
import { getUserByEmail } from "@/query/user";
import { checkRateLimit, RateLimitPresets } from "@/lib/rate-limiter";
import { sanitizeEmail } from "@/lib/input-sanitizer";

export const resendOTP = async (email: string) => {
  // Sanitize email input
  const cleanEmail = sanitizeEmail(email);

  if (!cleanEmail) {
    return { error: "Email is required" };
  }

  // Check rate limit for OTP resend attempts
  const rateLimitKey = `otp-resend:${cleanEmail}`;
  const rateLimitResult = checkRateLimit(rateLimitKey, RateLimitPresets.OTP_RESEND);

  if (!rateLimitResult.success) {
    if (rateLimitResult.blocked) {
      const minutesLeft = Math.ceil((rateLimitResult.blockedUntil! - Date.now()) / 60000);
      return { 
        error: `Too many OTP resend requests. Please try again after ${minutesLeft} minutes.` 
      };
    }
    return { error: "Please wait before requesting another OTP." };
  }

  try {
    // Check if user exists
    const user = await getUserByEmail(cleanEmail);
    
    if (!user) {
      return { error: "User not found" };
    }

    // Check if user is already verified
    if (user.emailVerified) {
      return { error: "Email is already verified" };
    }

    // Generate and store new OTP
    const otpData = await generateAndStoreOTP(email);
    
    // Send OTP email
    const emailResult = await sendOTPEmail(email, otpData.otp, otpData.name);

    if (emailResult.success) {
      return { 
        success: "New OTP sent successfully! Please check your email.",
      };
    } else {
      return { error: "Failed to send OTP email. Please try again." };
    }
  } catch (error) {
    console.error("Resend OTP error:", error);
    return { error: "Failed to resend OTP. Please try again." };
  }
};
