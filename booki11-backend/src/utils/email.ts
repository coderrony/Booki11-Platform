import nodemailer from 'nodemailer';

// Create a generic transporter from legacy EMAIL_* envs (kept for backward compatibility)
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Create Brevo SMTP transporter using BREVO_* envs for OTP emails
const createBrevoTransporter = () => {
  const port = Number(process.env.BREVO_SMTP_PORT || 587);
  const secure = String(process.env.BREVO_SMTP_SECURE || 'false') === 'true';
  return nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port,
    secure,
    auth: {
      user: process.env.BREVO_SMTP_USER,
      pass: process.env.BREVO_SMTP_PASSWORD,
    },
  });
};

export const sendVerificationEmail = async (
  email: string,
  firstName: string,
  verificationToken: string
): Promise<void> => {
  try {
    if (process.env.NODE_ENV === 'development') {
      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
      return;
    }

    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${verificationToken}`;
    
    const mailOptions = {
      from: process.env.EMAIL_FROM,
      to: email,
      subject: 'Verify your Bara11 account',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a365d;">Welcome to Bara11!</h2>
          <p>Hi ${firstName},</p>
          <p>Thank you for registering with Bara11. Please verify your email address to activate your account.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" 
               style="background-color: #3182ce; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Verify Email Address
            </a>
          </div>
          <p>Or copy and paste this link in your browser:</p>
          <p style="word-break: break-all; color: #3182ce;">${verificationUrl}</p>
          <p style="color: #666; font-size: 14px;">This verification link will expire in 24 hours.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e2e8f0;">
          <p style="color: #666; font-size: 12px;">
            If you didn't create an account with Bara11, please ignore this email.
          </p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
  }
};

export const sendOTPEmail = async (
  email: string,
  firstName: string,
  otp: string,
  amount: number,
  recipientEmail: string,
  chargeAmount?: number
): Promise<void> => {
  try {
    // In development, log OTP to console (but still send via SMTP)
    if (process.env.NODE_ENV === 'development') {
    }

    const brevo = createBrevoTransporter();
    try {
      await brevo.verify();
    } catch (verifyErr: any) {
      throw new Error('Email service unavailable');
    }

    const chargeText = chargeAmount ? `<p style="color: #dc2626; font-size: 14px; font-weight: 600;">🔔 A ${chargeAmount} coins transfer charge (20%) will be deducted from your account.</p>` : '';
    const totalAmount = chargeAmount ? amount + chargeAmount : amount;
    const totalText = chargeAmount ? `<p style="color: #666;">Total deduction: <strong>${totalAmount} coins</strong> (${amount} transfer + ${chargeAmount} charge)</p>` : '';

    const mailOptions = {
      from: {
        name: process.env.BREVO_FROM_NAME || 'Booki11',
        address: process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com',
      },
      to: email,
      subject: '🔐 Verify Your Coin Transfer - Booki11',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);">
            <!-- Header with Transfer Theme -->
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%); padding: 40px 30px; text-align: center; position: relative;">
              <div style="background: rgba(255, 255, 255, 0.1); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; border: 3px solid rgba(255, 255, 255, 0.3);">
                <span style="font-size: 40px;">💸</span>
              </div>
              <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);">Booki11</h1>
              <p style="color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 500; letter-spacing: 1px;">P2P CRICKET BETTING</p>
              <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.2);">
                <p style="color: #ffffff; margin: 0; font-size: 15px; font-weight: 600;">💸 Coin Transfer Verification</p>
              </div>
            </div>

            <!-- Content -->
            <div style="padding: 40px 30px;">
              <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 700;">Hello ${firstName}!</h2>
              
              <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 20px 0;">
                You are about to transfer <strong style="color: #10b981;">${amount} coins</strong> to:
              </p>
              
              <div style="background: linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%); padding: 20px; border-radius: 12px; border-left: 4px solid #10b981; margin-bottom: 20px;">
                <p style="margin: 0; color: #166534; font-weight: 600; font-size: 16px;">📧 ${recipientEmail}</p>
              </div>

              ${chargeText}
              ${totalText}

              <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 20px 0;">
                Please enter the following <strong>6-digit verification code</strong> to confirm this transfer:
              </p>

              <!-- OTP Box -->
              <div style="text-align: center; margin: 30px 0;">
                <div style="background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%); border: 3px solid #10b981; padding: 25px; border-radius: 16px; display: inline-block; box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2);">
                  <p style="margin: 0 0 10px 0; color: #6b7280; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Your OTP Code</p>
                  <p style="margin: 0; font-size: 40px; font-weight: 800; color: #10b981; letter-spacing: 12px; font-family: 'Courier New', monospace;">${otp}</p>
                </div>
              </div>

              <!-- Security Info -->
              <div style="background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%); padding: 20px; border-radius: 12px; border-left: 4px solid #f59e0b; margin: 20px 0;">
                <p style="margin: 0; color: #92400e; font-size: 14px; line-height: 1.6;">
                  <strong>⚡ Quick Action Required:</strong> This verification code will expire in <strong>3 minutes</strong>.
                </p>
              </div>

              <!-- Warning -->
              <div style="background: linear-gradient(135deg, #fee2e2 0%, #fecaca 100%); padding: 20px; border-radius: 12px; border-left: 4px solid #dc2626; margin: 20px 0;">
                <p style="margin: 0; color: #991b1b; font-size: 14px; line-height: 1.6;">
                  <strong>🔒 Security Alert:</strong> If you did not initiate this transfer, please ignore this email and contact support immediately.
                </p>
              </div>
            </div>

            <!-- Footer -->
            <div style="background-color: #f9fafb; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 14px; margin: 0 0 10px 0;">
                This is an automated security email from <strong style="color: #10b981;">Booki11</strong>
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                Do not reply to this email. For support, contact us through the platform.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    await brevo.sendMail(mailOptions);
  } catch (error) {
    throw error;
  }
};

// Send account email-verification OTP via Brevo SMTP
export const sendAccountVerificationOTPEmail = async (
  email: string,
  name: string,
  otp: string,
  ttlMinutes: number
): Promise<{ ok: boolean }> => {
  try {
    // In development, log OTP to console for easier testing (but still send via SMTP)
    if (process.env.NODE_ENV === 'development') {
    }

    const brevo = createBrevoTransporter();
    try {
      await brevo.verify();
    } catch (verifyErr: any) {
      return { ok: false };
    }

    const mailOptions = {
      from: {
        name: process.env.BREVO_FROM_NAME || 'Booki11',
        address: process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com',
      },
      to: email,
      subject: '🏏 Your OTP for Email Verification - Booki11',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);">
            <!-- Header with Cricket Theme -->
            <div style="background: linear-gradient(135deg, #10b981 0%, #059669 50%, #047857 100%); padding: 40px 30px; text-align: center; position: relative;">
              <div style="background: rgba(255, 255, 255, 0.1); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; border: 3px solid rgba(255, 255, 255, 0.3);">
                <span style="font-size: 40px;">🏏</span>
              </div>
              <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);">Booki11</h1>
              <p style="color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 500; letter-spacing: 1px;">P2P CRICKET BETTING</p>
              <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.2);">
                <p style="color: #ffffff; margin: 0; font-size: 15px; font-weight: 600;">✉️ Email Verification</p>
              </div>
            </div>

            <!-- Content -->
            <div style="padding: 40px 30px;">
              <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 700;">Hello ${name || 'Cricket Fan'}! 👋</h2>
              <p style="color: #4b5563; font-size: 16px; line-height: 1.8; margin: 0 0 30px 0;">
                Welcome to <strong style="color: #10b981;">Booki11</strong> - your premier P2P cricket betting platform! 
                To get started, please verify your email address using the OTP code below:
              </p>

              <!-- OTP Box -->
              <div style="background: linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%); border: 3px solid #10b981; border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0; box-shadow: 0 4px 6px rgba(16, 185, 129, 0.1);">
                <p style="color: #065f46; font-size: 14px; font-weight: 600; margin: 0 0 15px 0; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
                <div style="background: #ffffff; border: 2px dashed #10b981; border-radius: 10px; padding: 20px; margin: 10px 0;">
                  <div style="font-size: 42px; font-weight: 800; color: #059669; letter-spacing: 12px; font-family: 'Courier New', Consolas, monospace; text-shadow: 0 2px 4px rgba(5, 150, 105, 0.2);">
                    ${otp}
                  </div>
                </div>
                <p style="color: #047857; font-size: 13px; font-weight: 500; margin: 15px 0 0 0;">
                  ⏱️ Valid for ${ttlMinutes} minutes
                </p>
              </div>

              <!-- Info Box -->
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 8px; padding: 16px 20px; margin: 25px 0;">
                <p style="color: #065f46; font-size: 14px; margin: 0; line-height: 1.6;">
                  <strong>🔒 Security Tip:</strong> Never share this OTP with anyone. Booki11 staff will never ask for your verification code.
                </p>
              </div>

              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
                <p style="color: #78350f; font-size: 13px; margin: 0; line-height: 1.6;">
                  <strong>⚠️ Didn't request this?</strong> If you didn't create a Booki11 account, please ignore this email. Your security is our priority.
                </p>
              </div>
            </div>

            <!-- Footer -->
            <div style="background: linear-gradient(to bottom, #f9fafb, #f3f4f6); padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <div style="margin-bottom: 20px;">
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🏏</span>
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🎯</span>
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🏆</span>
              </div>
              <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px 0; font-weight: 500;">
                Booki11 - Fair Play, Real Wins
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                © 2024 Booki11. All rights reserved.
              </p>
            </div>
          </div>

          <!-- Email Client Note -->
          <div style="max-width: 600px; margin: 20px auto; text-align: center;">
            <p style="color: #9ca3af; font-size: 11px; margin: 0;">
              This is an automated email. Please do not reply to this message.
            </p>
          </div>
        </body>
        </html>
      `,
    };

    const result = await brevo.sendMail(mailOptions as any);
    if ((result as any)?.messageId) {
      return { ok: true };
    }
    return { ok: false };
  } catch (error) {
    const err: any = error;
    if (err?.response) {
    }
    return { ok: false };
  }
};

/**
 * Send Password Reset OTP Email via Brevo SMTP
 * Sends OTP to user's email for password reset verification
 */
export const sendPasswordResetOTPEmail = async (
  email: string,
  name: string,
  otp: string,
  ttlMinutes: number
): Promise<{ ok: boolean }> => {
  try {
    // In development, log OTP to console for easier testing
    if (process.env.NODE_ENV === 'development') {
    }

    const brevo = createBrevoTransporter();
    try {
      await brevo.verify();
    } catch (verifyErr: any) {
      return { ok: false };
    }

    const mailOptions = {
      from: {
        name: process.env.BREVO_FROM_NAME || 'Booki11',
        address: process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com',
      },
      to: email,
      subject: '🔒 Password Reset OTP - Booki11',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
          <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);">
            <!-- Header with Security Theme -->
            <div style="background: linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #991b1b 100%); padding: 40px 30px; text-align: center; position: relative;">
              <div style="background: rgba(255, 255, 255, 0.1); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; border: 3px solid rgba(255, 255, 255, 0.3);">
                <span style="font-size: 40px;">🔒</span>
              </div>
              <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);">Booki11</h1>
              <p style="color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 500; letter-spacing: 1px;">P2P CRICKET BETTING</p>
              <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.2);">
                <p style="color: #ffffff; margin: 0; font-size: 15px; font-weight: 600;">🔐 Password Reset Request</p>
              </div>
            </div>

            <!-- Content -->
            <div style="padding: 40px 30px;">
              <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 700;">Hello ${name || 'User'}! 👋</h2>
              <p style="color: #4b5563; font-size: 16px; line-height: 1.8; margin: 0 0 30px 0;">
                We received a request to reset your <strong style="color: #dc2626;">Booki11</strong> account password. 
                Use the OTP code below to proceed with the password reset:
              </p>

              <!-- OTP Box -->
              <div style="background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); border: 3px solid #dc2626; border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0; box-shadow: 0 4px 6px rgba(220, 38, 38, 0.1);">
                <p style="color: #7f1d1d; font-size: 14px; font-weight: 600; margin: 0 0 15px 0; text-transform: uppercase; letter-spacing: 1px;">Your Reset Code</p>
                <div style="background: #ffffff; border: 2px dashed #dc2626; border-radius: 10px; padding: 20px; margin: 10px 0;">
                  <div style="font-size: 42px; font-weight: 800; color: #b91c1c; letter-spacing: 12px; font-family: 'Courier New', Consolas, monospace; text-shadow: 0 2px 4px rgba(185, 28, 28, 0.2);">
                    ${otp}
                  </div>
                </div>
                <p style="color: #991b1b; font-size: 13px; font-weight: 500; margin: 15px 0 0 0;">
                  ⏱️ Valid for ${ttlMinutes} minutes
                </p>
              </div>

              <!-- Security Warning -->
              <div style="background: #fef2f2; border-left: 4px solid #dc2626; border-radius: 8px; padding: 18px 20px; margin: 25px 0;">
                <p style="color: #991b1b; font-size: 14px; margin: 0 0 10px 0; font-weight: 700;">
                  ⚠️ SECURITY ALERT
                </p>
                <p style="color: #7f1d1d; font-size: 13px; margin: 0; line-height: 1.7;">
                  If you <strong>did not request</strong> this password reset, please ignore this email and ensure your account is secure. 
                  Your password will <strong>not be changed</strong> without entering this OTP.
                </p>
              </div>

              <!-- Info Box -->
              <div style="background: #f0fdf4; border-left: 4px solid #10b981; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
                <p style="color: #065f46; font-size: 14px; margin: 0; line-height: 1.6;">
                  <strong>🛡️ Security Tip:</strong> Never share your OTP with anyone, including Booki11 staff. We will never ask for your verification codes.
                </p>
              </div>

              <div style="text-align: center; margin-top: 30px; padding: 20px; background: #f9fafb; border-radius: 10px;">
                <p style="color: #6b7280; font-size: 13px; margin: 0; line-height: 1.6;">
                  After entering the OTP, you'll be able to create a new password for your account.
                </p>
              </div>
            </div>

            <!-- Footer -->
            <div style="background: linear-gradient(to bottom, #f9fafb, #f3f4f6); padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
              <div style="margin-bottom: 20px;">
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🏏</span>
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🎯</span>
                <span style="display: inline-block; margin: 0 8px; font-size: 24px;">🏆</span>
              </div>
              <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px 0; font-weight: 500;">
                Booki11 - Fair Play, Real Wins
              </p>
              <p style="color: #9ca3af; font-size: 12px; margin: 0;">
                © 2024 Booki11. All rights reserved.
              </p>
            </div>
          </div>

          <!-- Email Client Note -->
          <div style="max-width: 600px; margin: 20px auto; text-align: center;">
            <p style="color: #9ca3af; font-size: 11px; margin: 0;">
              This is an automated security email. Please do not reply to this message.
            </p>
          </div>
        </body>
        </html>
      `,
    };

    const result = await brevo.sendMail(mailOptions as any);
    if ((result as any)?.messageId) {
      return { ok: true };
    }
    return { ok: false };
  } catch (error) {
    const err: any = error;
    if (err?.response) {
    }
    return { ok: false };
  }
};
