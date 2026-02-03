import crypto from 'crypto';
import { sendOTPEmail } from './email';

export class OTPService {
  static generateOTP(): string {
    // Generate 6-digit OTP to align with frontend and partners app
    return crypto.randomInt(100000, 999999).toString();
  }

  static async sendTransferOTP(
    email: string,
    firstName: string,
    amount: number,
    recipientEmail: string,
    chargeAmount?: number
  ): Promise<string> {
    const otp = this.generateOTP();
    
    if (process.env.NODE_ENV === 'development') {
    }

    await sendOTPEmail(email, firstName, otp, amount, recipientEmail, chargeAmount);
    return otp;
  }

  static isOTPExpired(expiresAt: Date): boolean {
    return new Date() > expiresAt;
  }

  static getOTPExpiryTime(): Date {
    const expiresAt = new Date();
    // Set OTP expiry to 3 minutes as per requirement
    expiresAt.setMinutes(expiresAt.getMinutes() + 3);
    return expiresAt;
  }

  static validateOTP(providedOTP: string, storedOTP: string): boolean {
    return providedOTP === storedOTP;
  }
}
