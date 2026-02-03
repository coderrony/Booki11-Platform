/**
 * User Management Controller
 * Allows admins to search, view, and update user information
 */

import { Request, Response } from 'express';
import prisma from '../config/database';
import logger from '../utils/logger';
import bcrypt from 'bcryptjs';

/**
 * GET /api/v1/users/search
 * Search users by email, name, or phone
 */
export const searchUsers = async (req: Request, res: Response) => {
  try {
    const { query, limit = 20, offset = 0 } = req.query;

    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Search query is required',
      });
    }

    const searchQuery = query.trim().toLowerCase();

    // Search users by email, firstName, lastName, or phone
    const users = await prisma.user.findMany({
      where: {
        OR: [
          { email: { contains: searchQuery } },
          { firstName: { contains: searchQuery } },
          { lastName: { contains: searchQuery } },
          { phone: { contains: searchQuery } },
        ],
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        emailVerified: true,
        country: true,
        createdAt: true,
        wallet: {
          select: {
            balance: true,
            lockedBalance: true,
          },
        },
      },
      take: Number(limit),
      skip: Number(offset),
      orderBy: { createdAt: 'desc' },
    });

    // Get total count for pagination
    const totalCount = await prisma.user.count({
      where: {
        OR: [
          { email: { contains: searchQuery } },
          { firstName: { contains: searchQuery } },
          { lastName: { contains: searchQuery } },
          { phone: { contains: searchQuery } },
        ],
      },
    });

    return res.json({
      success: true,
      data: {
        users,
        totalCount,
        limit: Number(limit),
        offset: Number(offset),
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to search users',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * GET /api/v1/users/:userId
 * Get detailed user information
 */
export const getUserDetails = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        phone: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        country: true,
        isActive: true,
        referralCode: true,
        referredBy: true,
        specialCommissionRate: true,
        createdAt: true,
        updatedAt: true,
        wallet: {
          select: {
            id: true,
            balance: true,
            lockedBalance: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        referredByUser: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: {
          select: {
            createdOffers: true,
            betAcceptLegsAsMaker: true,
            betAcceptLegsAsTaker: true,
            transactions: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      data: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch user details',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * PATCH /api/v1/users/:userId
 * Update user information
 */
export const updateUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const {
      email,
      firstName,
      lastName,
      phone,
      country,
      isActive,
      emailVerified,
      specialCommissionRate,
      dateOfBirth,
      password, // Optional: for password reset
    } = req.body;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if email is being changed and if new email already exists
    if (email && email !== existingUser.email) {
      const emailExists = await prisma.user.findUnique({
        where: { email: email },
      });

      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Email already in use by another account',
        });
      }
    }

    // Track what changed for messaging
    const changes: string[] = [];
    const oldValues: any = {};

    // Prepare update data
    const updateData: any = {};

    if (email !== undefined && email !== existingUser.email) {
      updateData.email = email;
      updateData.emailVerified = false; // Reset verification on email change
      changes.push('email');
      oldValues.email = existingUser.email;
      
      // Note: OTP will be generated when user logs in, not immediately
    }

    if (firstName !== undefined && firstName !== existingUser.firstName) {
      updateData.firstName = firstName;
      changes.push('name');
    }
    if (lastName !== undefined && lastName !== existingUser.lastName) {
      updateData.lastName = lastName;
      if (!changes.includes('name')) changes.push('name');
    }
    if (phone !== undefined && phone !== existingUser.phone) {
      updateData.phone = phone;
      changes.push('phone');
    }
    if (country !== undefined && country !== existingUser.country) {
      updateData.country = country;
      changes.push('country');
    }
    if (isActive !== undefined && Boolean(isActive) !== existingUser.isActive) {
      updateData.isActive = Boolean(isActive);
      changes.push(Boolean(isActive) ? 'activated' : 'deactivated');
      oldValues.isActive = existingUser.isActive;
    }
    if (emailVerified !== undefined && Boolean(emailVerified) !== existingUser.emailVerified) {
      updateData.emailVerified = Boolean(emailVerified);
      changes.push(Boolean(emailVerified) ? 'verified' : 'unverified');
      
      // Note: OTP will be generated when user tries to login, not immediately
    }
    if (specialCommissionRate !== undefined) {
      updateData.specialCommissionRate = specialCommissionRate
        ? Number(specialCommissionRate)
        : null;
    }
    if (dateOfBirth !== undefined) {
      updateData.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : null;
    }

    // Handle password reset if provided
    if (password && password.trim().length > 0) {
      const hashedPassword = await bcrypt.hash(password.trim(), 10);
      updateData.passwordHash = hashedPassword;
      changes.push('password');
    }

    // Update user
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        emailVerified: true,
        phone: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        country: true,
        isActive: true,
        specialCommissionRate: true,
        updatedAt: true,
      },
    });

    // Send appropriate messages based on what changed
    if (changes.length > 0) {
      await sendUserUpdateMessages(userId as string, changes, oldValues, updatedUser);
    } else {
    }

    return res.json({
      success: true,
      message: 'User updated successfully',
      data: updatedUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to update user',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/v1/users/:userId/adjust-balance
 * Adjust user wallet balance (add or subtract)
 */
export const adjustUserBalance = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { amount, reason, type } = req.body;

    if (!amount || typeof amount !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'Valid amount is required',
      });
    }

    if (!type || !['ADD', 'SUBTRACT'].includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Type must be either ADD or SUBTRACT',
      });
    }

    // Get user wallet
    const wallet = await prisma.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      return res.status(404).json({
        success: false,
        message: 'User wallet not found',
      });
    }

    const currentBalance = Number(wallet.balance);
    const adjustAmount = Math.abs(amount);
    const finalAmount = type === 'ADD' ? adjustAmount : -adjustAmount;

    // Check if subtraction would result in negative balance
    if (type === 'SUBTRACT' && currentBalance < adjustAmount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient balance for subtraction',
      });
    }

    // Perform balance adjustment in transaction
    const result = await prisma.$transaction(async (tx) => {
      const balanceBefore = currentBalance;
      const balanceAfter = currentBalance + finalAmount;

      // Update wallet
      const updatedWallet = await tx.wallet.update({
        where: { userId },
        data: {
          balance: balanceAfter,
        },
      });

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: userId as string,
          walletId: wallet.id,
          type: type === 'ADD' ? 'DEPOSIT' : 'WITHDRAWAL',
          amount: finalAmount,
          balanceBefore,
          balanceAfter,
          referenceType: 'ADMIN_ADJUSTMENT',
          description: reason || `Admin balance adjustment: ${type}`,
          status: 'COMPLETED',
        },
      });

      return updatedWallet;
    });

    return res.json({
      success: true,
      message: 'Balance adjusted successfully',
      data: {
        oldBalance: currentBalance,
        newBalance: Number(result.balance),
        adjustment: finalAmount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to adjust balance',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Send smart messages to users based on account changes
 */
async function sendUserUpdateMessages(
  userId: string,
  changes: string[],
  oldValues: any,
  updatedUser: any
): Promise<void> {
  try {
    const messages: Array<{
      title: string;
      content: string;
      type: 'INFO' | 'WARNING' | 'ALERT' | 'PROMOTION';
    }> = [];

    // Account Deactivated - CRITICAL
    if (changes.includes('deactivated')) {
      messages.push({
        title: 'Account Temporarily Suspended',
        content: `Dear ${updatedUser.firstName},\n\nYour Bara11 account has been temporarily suspended by our administration team. While your account is inactive:\n\n• You cannot place new bets or create offers\n• You cannot make deposits or withdrawals\n• Your current balance remains secure and visible\n• All existing bets will be settled normally\n\nIf you believe this is a mistake or need clarification, please contact our support team immediately. We're here to help resolve any issues.\n\nThank you for your understanding.\n\nBara11 Support Team`,
        type: 'ALERT',
      });
    }

    // Account Activated/Reactivated
    if (changes.includes('activated')) {
      const wasInactive = oldValues.isActive === false;
      messages.push({
        title: wasInactive ? 'Welcome Back! Account Reactivated' : 'Account Activated',
        content: `Dear ${updatedUser.firstName},\n\n${
          wasInactive
            ? 'Great news! Your Bara11 account has been reactivated.'
            : 'Your Bara11 account is now active!'
        }\n\nYou now have full access to:\n• Place bets and create offers\n• Make deposits and withdrawals\n• Access all platform features\n• Participate in live matches\n\nThank you for being a valued member of our community. Enjoy betting!\n\nBara11 Team`,
        type: 'INFO',
      });
    }

    // Email Changed
    if (changes.includes('email')) {
      messages.push({
        title: '⚠️ Email Address Changed - Action Required',
        content: `Dear ${updatedUser.firstName},\n\n🔄 Your email address has been changed by admin:\n• Old Email: ${oldValues.email}\n• New Email: ${updatedUser.email}\n\n❌ Account Restrictions Applied:\n• You CANNOT use your account until email is verified\n• All features are temporarily disabled\n• Your balance is safe but cannot be used\n\n✅ To Restore Full Access:\n\n1. LOGOUT from your current session immediately\n2. LOGIN again using your NEW email: ${updatedUser.email}\n3. Use your existing password (unchanged)\n4. You will be redirected to OTP verification page\n5. A 6-digit verification code will be sent to your NEW email\n6. Enter the OTP to verify\n7. Full access will be restored\n\n⚠️ Security Alert:\n• If you didn't request this email change, contact support IMMEDIATELY\n• Do not share your OTP with anyone\n• Check spam folder if you don't see the verification email\n\nBara11 Security Team`,
        type: 'ALERT',
      });
    }

    // Email Verified
    if (changes.includes('verified')) {
      messages.push({
        title: 'Email Verification Successful!',
        content: `Congratulations ${updatedUser.firstName}!\n\nYour email address has been successfully verified. Your account now has:\n\n• Full platform access\n• Higher transaction limits\n• Enhanced security features\n• Priority customer support\n\nThank you for completing your profile verification.\n\nBara11 Team`,
        type: 'INFO',
      });
    }

    // Email Unverified - Need to Logout and Login
    if (changes.includes('unverified')) {
      messages.push({
        title: '⚠️ Email Verification Required - Action Needed',
        content: `Dear ${updatedUser.firstName},\n\n🔴 IMPORTANT: Your email verification status has been reset by our admin team.\n\n❌ Account Restrictions Applied:\n• You CANNOT place new bets or create offers\n• You CANNOT make deposits or withdrawals\n• You CANNOT access most platform features\n• Your balance is visible but cannot be used\n\n✅ To Restore Full Access:\n\n1. LOGOUT from your current session immediately\n2. LOGIN again with your credentials\n3. You will be automatically redirected to OTP verification\n4. A 6-digit verification code will be sent to: ${updatedUser.email}\n5. Enter the OTP to verify your email\n6. Full access will be restored after verification\n\n⏰ The verification code expires in 5 minutes\n\n⚠️ Until you complete email verification, your account will remain restricted.\n\nIf you need assistance, please contact our support team.\n\nBara11 Support Team`,
        type: 'ALERT',
      });
    }

    // Password Changed
    if (changes.includes('password')) {
      messages.push({
        title: 'Password Reset Successful',
        content: `Dear ${updatedUser.firstName},\n\nYour account password has been reset by our admin team as per your request.\n\nSecurity Recommendations:\n• Use a strong, unique password\n• Don't share your password with anyone\n• Enable two-factor authentication if available\n• Change your password regularly\n\nIf you didn't request this password reset, please contact our support team immediately.\n\nBara11 Security Team`,
        type: 'INFO',
      });
    }

    // Name or Contact Info Changed
    if (changes.includes('name') || changes.includes('phone')) {
      const changedFields = [];
      if (changes.includes('name')) changedFields.push('name');
      if (changes.includes('phone')) changedFields.push('phone number');

      messages.push({
        title: 'Profile Information Updated',
        content: `Dear ${updatedUser.firstName},\n\nYour profile ${changedFields.join(' and ')} has been updated successfully.\n\nUpdated Information:\n${
          changes.includes('name')
            ? `• Name: ${updatedUser.firstName} ${updatedUser.lastName}\n`
            : ''
        }${changes.includes('phone') ? `• Phone: ${updatedUser.phone}\n` : ''}\n\nIf you didn't request these changes, please contact our support team.\n\nBara11 Team`,
        type: 'INFO',
      });
    }

    // Create all messages in database
    if (messages.length === 0) {
      return;
    }

    for (const message of messages) {
      try {
        const createdMessage = await prisma.userMessage.create({
          data: {
            userId,
            title: message.title,
            content: message.content,
            type: message.type,
            sentBy: 'system',
          },
        });

      } catch (msgError) {
      }
    }

  } catch (error) {
    // Don't throw error - message sending failure shouldn't break the update
  }
}

