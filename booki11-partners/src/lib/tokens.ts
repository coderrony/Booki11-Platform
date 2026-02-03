'use server';
import { generateOTP } from './mail';
import { prisma } from './prisma';

// Generate and store OTP for user
export const generateAndStoreOTP = async (email: string) => {
  const otp = generateOTP();
  const expires = new Date(new Date().getTime() + 3 * 60 * 1000); // 3 minutes

  try {
    // Update user with OTP
    const user = await prisma.user.update({
      where: { email },
      data: {
        otp,
        otpExpires: expires,
      },
    });

    return { otp, email: user.email, name: user.name };
  } catch (error) {
    console.error('Error generating OTP:', error);
    throw new Error('Failed to generate OTP');
  }
};

// Verify OTP
export const verifyOTP = async (email: string, otp: string) => {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
    });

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

    // Update user as verified and clear OTP
    await prisma.user.update({
      where: { email },
      data: {
        emailVerified: new Date(),
        otp: null,
        otpExpires: null,
      },
    });

    return { success: 'Email verified successfully' };
  } catch (error) {
    console.error('Error verifying OTP:', error);
    return { error: 'Failed to verify OTP' };
  }
};
