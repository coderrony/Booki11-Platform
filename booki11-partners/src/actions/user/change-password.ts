"use server";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

/**
 * Server Action: Change Password
 * 
 * Changes password for logged-in user
 * Requires current password verification
 * 
 * @param {string} currentPassword - Current password
 * @param {string} newPassword - New password
 * @returns {Promise<{error?: string, success?: string}>} Result of password change
 */
export const changePassword = async (
  currentPassword: string,
  newPassword: string
) => {
  try {
    // Get current session
    const session = await auth();

    if (!session?.user?.id) {
      return { error: "Unauthorized. Please sign in." };
    }

    // Validate inputs
    if (!currentPassword || !newPassword) {
      return { error: "Current password and new password are required" };
    }

    // Validate new password strength
    if (newPassword.length < 8) {
      return { error: "New password must be at least 8 characters long" };
    }

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        email: true,
        password: true,
      },
    });

    if (!user) {
      return { error: "User not found" };
    }

    if (!user.password) {
      return { error: "Cannot change password for OAuth accounts" };
    }

    // Verify current password
    const isPasswordValid = await bcrypt.compare(currentPassword, user.password);

    if (!isPasswordValid) {
      return { error: "Current password is incorrect" };
    }

    // Check if new password is same as current
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    
    if (isSamePassword) {
      return { error: "New password must be different from current password" };
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update user's password
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        updatedAt: new Date(),
      },
    });

    return { 
      success: "Password changed successfully! Your new password is now active.",
    };
  } catch (error) {
    console.error("Change password error:", error);
    return { error: "Failed to change password. Please try again." };
  }
};

