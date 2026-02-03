import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';

import { RegisterSchema } from '@/schemas/auth';
import { prisma } from '@/lib/prisma';
import { generateOTP, sendOTPEmail } from '@/lib/mail';
import { checkRateLimit } from '@/lib/rate-limiter';
import { 
  sanitizeString, 
  sanitizeEmail, 
  sanitizePhone, 
  sanitizeURL,
  isInputSafe 
} from '@/lib/input-sanitizer';

/**
 * POST /api/auth/register
 * - Validates input with Zod
 * - Sanitizes all inputs to prevent XSS/injection attacks
 * - Rate limits registration attempts
 * - Ensures email uniqueness
 * - Creates user with hashed password
 * - Generates and stores OTP (10 minutes)
 * - Sends OTP via Brevo
 * - Returns success with redirect URL to OTP page
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Validate payload using Zod
    const parsed = RegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid fields!', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const {
      fName,
      lName,
      email,
      password,
      contact,
      contactUrl,
      website,
      phone,
    } = parsed.data;

    // Sanitize inputs to prevent XSS and injection attacks
    const cleanFName = sanitizeString(fName);
    const cleanLName = sanitizeString(lName);
    const cleanEmail = sanitizeEmail(email);
    const cleanContactUrl = sanitizeURL(contactUrl);
    const cleanWebsite = website ? sanitizeURL(website) : null;
    const cleanPhone = phone ? sanitizePhone(phone) : null;

    // Additional security checks
    const nameCheck = isInputSafe(cleanFName + ' ' + cleanLName);
    if (!nameCheck.safe) {
      return NextResponse.json(
        { error: 'Invalid input detected in name fields' },
        { status: 400 }
      );
    }

    // Check rate limit for registration (prevent spam)
    const ipAddress = request.headers.get('x-forwarded-for') || 
                      request.headers.get('x-real-ip') || 
                      'unknown';
    const rateLimitKey = `register:${ipAddress}`;
    const rateLimitResult = checkRateLimit(rateLimitKey, {
      maxAttempts: 3,
      windowMs: 60 * 60 * 1000, // 1 hour
      blockDurationMs: 2 * 60 * 60 * 1000, // 2 hours
    });

    if (!rateLimitResult.success) {
      return NextResponse.json(
        { error: 'Too many registration attempts. Please try again later.' },
        { status: 429 }
      );
    }

    // Check if user already exists
    const existing = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (existing) {
      return NextResponse.json(
        { error: 'Email already in use!' },
        { status: 409 }
      );
    }

    // Hash password with strong bcrypt settings
    const hashedPassword = await bcrypt.hash(password, 12); // Increased cost factor from 10 to 12
    const fullName = `${cleanFName} ${cleanLName}`.trim();

    // Create user with sanitized data
    await prisma.user.create({
      data: {
        name: fullName,
        firstName: cleanFName,
        lastName: cleanLName,
        email: cleanEmail,
        password: hashedPassword,
        contact: contact ?? null,
        contactUrl: cleanContactUrl ?? null,
        website: cleanWebsite,
        phone: cleanPhone,
      },
    });

    // Generate and store OTP (10 minutes)
    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.user.update({
      where: { email: cleanEmail },
      data: { otp, otpExpires },
    });

    // Send OTP email via Brevo
    const emailResult = await sendOTPEmail(cleanEmail, otp, fullName || 'User');
    if ((emailResult as any)?.error) {
      return NextResponse.json(
        { error: 'Registration successful but failed to send OTP email. Please try again.' },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: 'Registration successful! Please check your email for OTP verification.',
        redirectTo: `/otp-verification?email=${encodeURIComponent(email)}`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API /auth/register error:', error);
    return NextResponse.json(
      { error: 'Registration failed. Please try again.' },
      { status: 500 }
    );
  }
}



