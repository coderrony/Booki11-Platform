import { Request, Response } from 'express';
import prisma from '../config/database';
import { OTPService } from '../utils/otp';
import { sendAccountVerificationOTPEmail } from '../utils/email';

// Verify account email OTP
export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body as { email?: string; otp?: string };
    if (!email || !otp || otp.length !== 4 && otp.length !== 6) {
      res.status(400).json({ success: false, message: 'Email and valid OTP are required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.otp || !user.otpExpiresAt) {
      res.status(400).json({ success: false, message: 'Invalid OTP or user' });
      return;
    }

    if (OTPService.isOTPExpired(user.otpExpiresAt)) {
      res.status(400).json({ success: false, message: 'OTP expired' });
      return;
    }

    if (!OTPService.validateOTP(otp, user.otp)) {
      res.status(400).json({ success: false, message: 'Invalid OTP' });
      return;
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.user.update({
        where: { id: user.id },
        data: { emailVerified: true, isActive: true, otp: null, otpExpiresAt: null },
      });
      const hasWallet = await tx.wallet.findUnique({ where: { userId: user.id } });
      if (!hasWallet) {
        await tx.wallet.create({ data: { userId: user.id, balance: 0 } });
      }
    });

    res.json({ success: true, message: 'Email verified successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error during OTP verification' });
  }
};

// Resend account email OTP
export const resendOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body as { email?: string };
    if (!email) {
      res.status(400).json({ success: false, message: 'Email is required' });
      return;
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }
    if (user.emailVerified) {
      res.status(400).json({ success: false, message: 'Email already verified' });
      return;
    }

    const otp = OTPService.generateOTP();
    const otpExpiresAt = OTPService.getOTPExpiryTime();
    await prisma.user.update({ where: { id: user.id }, data: { otp, otpExpiresAt } });

    const mailOk = await sendAccountVerificationOTPEmail(user.email, `${user.firstName}`, otp, 5);
    res.json({ success: mailOk.ok, message: mailOk.ok ? 'OTP sent successfully' : 'Failed to send OTP email' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Internal server error while resending OTP' });
  }
};


