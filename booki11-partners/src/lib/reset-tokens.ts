/**
 * Secure Password Reset Token Management
 * 
 * Uses cryptographically secure tokens instead of simple query parameters
 * to prevent unauthorized password reset attempts
 */

import crypto from 'crypto';
import { prisma } from './prisma';

// ResetToken interface for type safety
// interface ResetToken {
//   token: string;
//   email: string;
//   expiresAt: Date;
// }

/**
 * Generate a secure password reset token
 * 
 * @param email - User's email address
 * @returns Secure reset token
 */
export async function generatePasswordResetToken(email: string): Promise<string> {
  // Generate cryptographically secure random token
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

  try {
    // Store token in database
    await prisma.passwordResetToken.create({
      data: {
        token,
        email,
        expiresAt,
      },
    });

    return token;
  } catch (error) {
    console.error('Error generating password reset token:', error);
    throw new Error('Failed to generate reset token');
  }
}

/**
 * Verify password reset token
 * 
 * @param token - Reset token to verify
 * @returns Email if token is valid, null otherwise
 */
export async function verifyPasswordResetToken(token: string): Promise<string | null> {
  if (!token || token.length !== 64) {
    return null;
  }

  try {
    const resetToken = await prisma.passwordResetToken.findUnique({
      where: { token },
    });

    if (!resetToken) {
      return null;
    }

    // Check if token is expired
    if (new Date() > resetToken.expiresAt) {
      // Delete expired token
      await prisma.passwordResetToken.delete({
        where: { token },
      });
      return null;
    }

    return resetToken.email;
  } catch (error) {
    console.error('Error verifying password reset token:', error);
    return null;
  }
}

/**
 * Consume (delete) a password reset token after successful password reset
 * 
 * @param token - Reset token to consume
 */
export async function consumePasswordResetToken(token: string): Promise<boolean> {
  try {
    await prisma.passwordResetToken.delete({
      where: { token },
    });
    return true;
  } catch (error) {
    console.error('Error consuming password reset token:', error);
    return false;
  }
}

/**
 * Delete all expired password reset tokens (cleanup)
 */
export async function cleanupExpiredResetTokens(): Promise<number> {
  try {
    const result = await prisma.passwordResetToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
    return result.count;
  } catch (error) {
    console.error('Error cleaning up expired tokens:', error);
    return 0;
  }
}

/**
 * Delete all password reset tokens for a specific email
 * (e.g., when user successfully resets password or requests new token)
 */
export async function deleteUserResetTokens(email: string): Promise<void> {
  try {
    await prisma.passwordResetToken.deleteMany({
      where: { email },
    });
  } catch (error) {
    console.error('Error deleting user reset tokens:', error);
  }
}

