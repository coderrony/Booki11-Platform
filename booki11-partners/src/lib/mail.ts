const domain = process.env.NEXT_PUBLIC_APP_URL;

// Generate 6-digit OTP
export const generateOTP = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send email via Brevo HTTP API (better for serverless environments like Vercel)
const sendEmailViaBrevoAPI = async (
  to: string,
  subject: string,
  htmlContent: string,
  senderName: string,
  senderEmail: string
) => {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) {
    throw new Error('BREVO_API_KEY is not configured');
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'accept': 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: {
        name: senderName,
        email: senderEmail,
      },
      to: [{ email: to }],
      subject: subject,
      htmlContent: htmlContent,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Brevo API error: ${response.status} - ${JSON.stringify(errorData)}`);
  }

  return await response.json();
};

// Send OTP via Brevo HTTP API
export const sendOTPEmail = async (email: string, otp: string, name: string) => {
  try {
    const senderName = process.env.BREVO_FROM_NAME || 'Booki11 Partners';
    const senderEmail = process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com';
    const subject = 'Your OTP for Email Verification - Booki11 Partners';
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
      </head>
      <body style="margin: 0; padding: 0; background-color: #f3f4f6; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;">
        <div style="max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1);">
          <!-- Header with Partners Theme -->
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 50%, #5b21b6 100%); padding: 40px 30px; text-align: center; position: relative;">
            <div style="background: rgba(255, 255, 255, 0.1); width: 80px; height: 80px; border-radius: 50%; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center; border: 3px solid rgba(255, 255, 255, 0.3);">
              <span style="font-size: 40px;">🤝</span>
            </div>
            <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700; text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);">Booki11 Partners</h1>
            <p style="color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 500; letter-spacing: 1px;">PARTNER COMMISSION PLATFORM</p>
            <div style="margin-top: 20px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.2);">
              <p style="color: #ffffff; margin: 0; font-size: 15px; font-weight: 600;">Email Verification</p>
            </div>
          </div>

          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 700;">Hello ${name || 'Partner'}!</h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.8; margin: 0 0 30px 0;">
              Welcome to <strong style="color: #667eea;">Booki11 Partners</strong> - your gateway to earning commissions! 
              To get started, please verify your email address using the OTP code below:
            </p>

            <!-- OTP Box -->
            <div style="background: linear-gradient(135deg, #ede9fe 0%, #ddd6fe 100%); border: 3px solid #667eea; border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0; box-shadow: 0 4px 6px rgba(102, 126, 234, 0.1);">
              <p style="color: #5b21b6; font-size: 14px; font-weight: 600; margin: 0 0 15px 0; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
              <div style="background: #ffffff; border: 2px dashed #667eea; border-radius: 10px; padding: 20px; margin: 10px 0;">
                <div style="font-size: 42px; font-weight: 800; color: #764ba2; letter-spacing: 12px; font-family: 'Courier New', Consolas, monospace; text-shadow: 0 2px 4px rgba(118, 75, 162, 0.2);">
                  ${otp}
                </div>
              </div>
              <p style="color: #6d28d9; font-size: 13px; font-weight: 500; margin: 15px 0 0 0;">
                Valid for 10 minutes
              </p>
            </div>

            <!-- Info Box -->
            <div style="background: #f5f3ff; border-left: 4px solid #667eea; border-radius: 8px; padding: 16px 20px; margin: 25px 0;">
              <p style="color: #5b21b6; font-size: 14px; margin: 0; line-height: 1.6;">
                <strong>Security Tip:</strong> Never share this OTP with anyone. Booki11 Partners staff will never ask for your verification code.
              </p>
            </div>

            <div style="background: #fef3c7; border-left: 4px solid #f59e0b; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
              <p style="color: #78350f; font-size: 13px; margin: 0; line-height: 1.6;">
                <strong>Didn't request this?</strong> If you didn't create a Booki11 Partners account, please ignore this email.
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: linear-gradient(to bottom, #f9fafb, #f3f4f6); padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px 0; font-weight: 500;">
              Booki11 Partners - Grow Your Earnings
            </p>
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              2024 Booki11 Partners. All rights reserved.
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
    `;

    const result = await sendEmailViaBrevoAPI(email, subject, htmlContent, senderName, senderEmail);
    return { success: result };
  } catch (error) {
    console.error('Failed to send OTP email via Brevo API:', error);
    return { error: error };
  }
};

/**
 * Sends password reset OTP email to user
 * 
 * @param {string} email - User's email address
 * @param {string} otp - 6-digit OTP code
 * @param {string} name - User's name for personalization
 * @returns {Promise<{success?: any, error?: any}>} Email send result
 */
export const sendPasswordResetOTPEmail = async (email: string, otp: string, name: string) => {
  try {
    const senderName = process.env.BREVO_FROM_NAME || 'Booki11 Partners';
    const senderEmail = process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com';
    const subject = 'Password Reset Code - Booki11 Partners';
    const htmlContent = `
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
            <h1 style="color: #ffffff; margin: 0; font-size: 32px; font-weight: 700;">Booki11 Partners</h1>
            <p style="color: rgba(255, 255, 255, 0.95); margin: 12px 0 0 0; font-size: 16px; font-weight: 500;">Password Reset Request</p>
          </div>

          <!-- Content -->
          <div style="padding: 40px 30px;">
            <h2 style="color: #1f2937; margin: 0 0 20px 0; font-size: 24px; font-weight: 700;">Hello ${name || 'Partner'}!</h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.8; margin: 0 0 30px 0;">
              We received a request to reset your <strong style="color: #dc2626;">Booki11 Partners</strong> account password. 
              Use the OTP code below to proceed with the password reset:
            </p>

            <!-- OTP Box -->
            <div style="background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); border: 3px solid #dc2626; border-radius: 12px; padding: 30px; text-align: center; margin: 30px 0;">
              <p style="color: #7f1d1d; font-size: 14px; font-weight: 600; margin: 0 0 15px 0; text-transform: uppercase;">Your Reset Code</p>
              <div style="background: #ffffff; border: 2px dashed #dc2626; border-radius: 10px; padding: 20px; margin: 10px 0;">
                <div style="font-size: 42px; font-weight: 800; color: #b91c1c; letter-spacing: 12px; font-family: 'Courier New', Consolas, monospace;">
                  ${otp}
                </div>
              </div>
              <p style="color: #991b1b; font-size: 13px; font-weight: 500; margin: 15px 0 0 0;">
                Valid for 10 minutes
              </p>
            </div>

            <!-- Security Warning -->
            <div style="background: #fef2f2; border-left: 4px solid #dc2626; border-radius: 8px; padding: 18px 20px; margin: 25px 0;">
              <p style="color: #991b1b; font-size: 14px; margin: 0 0 10px 0; font-weight: 700;">
                SECURITY ALERT
              </p>
              <p style="color: #7f1d1d; font-size: 13px; margin: 0; line-height: 1.7;">
                If you did not request this password reset, please ignore this email. 
                Your password will not be changed without entering this OTP.
              </p>
            </div>
          </div>

          <!-- Footer -->
          <div style="background: linear-gradient(to bottom, #f9fafb, #f3f4f6); padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 13px; margin: 0 0 8px 0; font-weight: 500;">
              Booki11 Partners - Grow Your Earnings
            </p>
            <p style="color: #9ca3af; font-size: 12px; margin: 0;">
              2024 Booki11 Partners. All rights reserved.
            </p>
          </div>
        </div>
      </body>
      </html>
    `;

    const result = await sendEmailViaBrevoAPI(email, subject, htmlContent, senderName, senderEmail);
    return { success: result };
  } catch (error) {
    console.error('Failed to send password reset OTP email via Brevo API:', error);
    return { error: error };
  }
};

// Password reset email function (if needed later)
export const sendPasswordResetEmail = async (email: string, token: string) => {
  const resetLink = `${domain}/auth/new-password?token=${token}`;

  try {
    const senderName = process.env.BREVO_FROM_NAME || 'Booki11 Partners';
    const senderEmail = process.env.BREVO_FROM_EMAIL || 'noreply@booki11.com';
    const subject = 'Reset your password - Booki11 Partners';
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; border-radius: 10px; text-align: center; margin-bottom: 20px;">
          <h1 style="color: white; margin: 0; font-size: 28px;">Booki11 Partners</h1>
          <p style="color: white; margin: 10px 0 0 0; font-size: 16px;">Password Reset</p>
        </div>
        
        <div style="background: #f8f9fa; padding: 30px; border-radius: 10px; text-align: center;">
          <h2 style="color: #333; margin-bottom: 20px;">Password Reset Request</h2>
          <p style="color: #666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
            You requested to reset your password. Click the button below to reset your password:
          </p>
          
          <a href="${resetLink}" style="background: #667eea; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">
            Reset Password
          </a>
          
          <p style="color: #666; font-size: 14px; margin-top: 25px;">
            This link will expire in 1 hour. If you didn't request this reset, please ignore this email.
          </p>
        </div>
        
        <div style="text-align: center; margin-top: 20px; padding: 20px; background: #f1f3f4; border-radius: 10px;">
          <p style="color: #666; font-size: 12px; margin: 0;">
            2024 Booki11 Partners. All rights reserved.
          </p>
        </div>
      </div>
    `;

    const result = await sendEmailViaBrevoAPI(email, subject, htmlContent, senderName, senderEmail);
    return { success: result };
  } catch (error) {
    console.error('Failed to send password reset email via Brevo API:', error);
    return { error: error };
  }
};
