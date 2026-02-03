"use server";

import { verifyOTP } from "@/lib/tokens";
import { checkRateLimit, RateLimitPresets } from "@/lib/rate-limiter";
import { sanitizeEmail, sanitizeOTP } from "@/lib/input-sanitizer";
import { prisma } from "@/lib/prisma";

export const verifyOTPAction = async (email: string, otp: string) => {
  // Sanitize inputs
  const cleanEmail = sanitizeEmail(email);
  const cleanOTP = sanitizeOTP(otp);

  if (!cleanEmail || !cleanOTP) {
    return { error: "Email and OTP are required" };
  }

  if (cleanOTP.length !== 6) {
    return { error: "OTP must be 6 digits" };
  }

  // Check rate limit for OTP verification attempts
  const rateLimitKey = `otp-verify:${cleanEmail}`;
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
    // Check if user is temporarily blocked due to too many OTP attempts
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

    const result = await verifyOTP(cleanEmail, cleanOTP);
    
    if (result.success) {
      // Reset OTP attempts on success
      await prisma.user.update({
        where: { email: cleanEmail },
        data: { 
          otpAttempts: 0,
          otpBlockedUntil: null
        }
      });

      return { 
        success: "Email verified successfully! You can now sign in.",
        redirectTo: "/sign-in"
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

      // Block user if too many failed attempts (5 attempts)
      if (updatedUser.otpAttempts >= 5) {
        await prisma.user.update({
          where: { email: cleanEmail },
          data: {
            otpBlockedUntil: new Date(Date.now() + 20 * 60 * 1000), // 20 minutes
            otpAttempts: 0 // Reset for next cycle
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
