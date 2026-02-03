'use server';

import { prisma } from '@/lib/prisma';
import { auth } from '@/auth';
import { revalidatePath } from 'next/cache';

/**
 * Server action to check if promo code is available
 */
export async function checkPromoCodeAvailability(promoCode: string) {
  try {
    const session = await auth();
    
    if (!session?.user?.id) {
      return { 
        success: false, 
        error: 'Authentication required' 
      };
    }

    const cleanPromoCode = promoCode.trim().toUpperCase();
    
    // Check if promo code already exists
    const existingPromoCode = await prisma.user.findFirst({
      where: { 
        promoCode: cleanPromoCode,
        NOT: { id: session.user.id }
      }
    });

    return { 
      success: true,
      available: !existingPromoCode,
      message: existingPromoCode ? 'This promo code is already taken' : 'Promo code is available'
    };

  } catch (error) {
    console.error('Error checking promo code availability:', error);
    return { 
      success: false, 
      error: 'Failed to check promo code availability' 
    };
  }
}

/**
 * Server action to update user's promo code
 * Only allows setting promo code once - cannot be changed after setting
 */
export async function updatePromoCode(promoCode: string) {
  try {
    // Get current session
    const session = await auth();
    
    if (!session?.user?.id) {
      return { 
        success: false, 
        error: 'Authentication required' 
      };
    }

    // Check if user already has a promo code
    const existingUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { promoCode: true }
    });

    if (!existingUser) {
      return { 
        success: false, 
        error: 'User not found' 
      };
    }

    if (existingUser.promoCode) {
      return { 
        success: false, 
        error: 'Promo code already set and cannot be changed' 
      };
    }

    // Validate promo code format
    const cleanPromoCode = promoCode.trim().toUpperCase();
    
    if (cleanPromoCode.length < 3 || cleanPromoCode.length > 20) {
      return { 
        success: false, 
        error: 'Promo code must be between 3-20 characters' 
      };
    }

    // Check for alphanumeric characters only
    if (!/^[A-Z0-9]+$/.test(cleanPromoCode)) {
      return { 
        success: false, 
        error: 'Promo code can only contain letters and numbers' 
      };
    }

    // Check if promo code already exists
    const existingPromoCode = await prisma.user.findFirst({
      where: { 
        promoCode: cleanPromoCode,
        NOT: { id: session.user.id }
      }
    });

    if (existingPromoCode) {
      return { 
        success: false, 
        error: 'This promo code is already taken. Please choose another one.' 
      };
    }

    // Update user's promo code
    await prisma.user.update({
      where: { id: session.user.id },
      data: { promoCode: cleanPromoCode }
    });

    // Revalidate the account page to reflect changes
    revalidatePath('/partner/account');

    return { 
      success: true, 
      promoCode: cleanPromoCode,
      message: 'Promo code set successfully' 
    };

  } catch (error) {
    console.error('Error updating promo code:', error);
    return { 
      success: false, 
      error: 'Failed to update promo code. Please try again.' 
    };
  }
}
