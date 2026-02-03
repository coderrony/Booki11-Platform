import { Request, Response, NextFunction } from 'express';
import validator from 'validator';

/**
 * Input Sanitization and Validation Middleware
 * Protects against SQL Injection, XSS, and other malicious inputs
 */

/**
 * Sanitize string input to prevent XSS
 */
export const sanitizeString = (input: string): string => {
  if (!input) return '';
  
  // Remove any HTML tags
  let sanitized = validator.escape(input);
  
  // Remove any script tags
  sanitized = sanitized.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove potential SQL injection patterns
  sanitized = sanitized.replace(/(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/gi, '');
  
  return sanitized.trim();
};

/**
 * Validate and sanitize email
 */
export const validateEmail = (email: string): { valid: boolean; sanitized: string; error?: string } => {
  if (!email) {
    return { valid: false, sanitized: '', error: 'Email is required' };
  }

  // Sanitize first
  const sanitized = validator.normalizeEmail(email.toLowerCase().trim()) || '';
  
  // Validate email format
  if (!validator.isEmail(sanitized)) {
    return { valid: false, sanitized: '', error: 'Invalid email format' };
  }

  // Additional security checks
  if (sanitized.length > 254) {
    return { valid: false, sanitized: '', error: 'Email too long' };
  }

  return { valid: true, sanitized };
};

/**
 * Validate numeric input (amount, etc.)
 */
export const validateAmount = (
  amount: any,
  options: { min?: number; max?: number; allowDecimals?: boolean } = {}
): { valid: boolean; value: number; error?: string } => {
  const { min = 0, max = Number.MAX_SAFE_INTEGER, allowDecimals = true } = options;

  // Convert to number
  const numValue = Number(amount);

  // Check if valid number
  if (!Number.isFinite(numValue) || isNaN(numValue)) {
    return { valid: false, value: 0, error: 'Invalid amount' };
  }

  // Check if positive
  if (numValue <= 0) {
    return { valid: false, value: 0, error: 'Amount must be positive' };
  }

  // Check decimals
  if (!allowDecimals && numValue % 1 !== 0) {
    return { valid: false, value: 0, error: 'Amount must be a whole number' };
  }

  // Check min/max
  if (numValue < min) {
    return { valid: false, value: 0, error: `Amount must be at least ${min}` };
  }

  if (numValue > max) {
    return { valid: false, value: 0, error: `Amount cannot exceed ${max}` };
  }

  return { valid: true, value: numValue };
};

/**
 * Middleware to validate transfer request
 */
export const validateTransferRequest = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { recipientEmail, amount } = req.body;

    // Validate email
    const emailValidation = validateEmail(recipientEmail);
    if (!emailValidation.valid) {
      res.status(400).json({ 
        success: false, 
        message: emailValidation.error || 'Invalid email address' 
      });
      return;
    }

    // Validate amount
    const minAmount = parseFloat(process.env.MIN_TRANSFER_AMOUNT || '3');
    const amountValidation = validateAmount(amount, { 
      min: minAmount, 
      max: 1000000,
      allowDecimals: true 
    });

    if (!amountValidation.valid) {
      res.status(400).json({ 
        success: false, 
        message: amountValidation.error || 'Invalid amount' 
      });
      return;
    }

    // Replace with sanitized values
    req.body.recipientEmail = emailValidation.sanitized;
    req.body.amount = amountValidation.value;

    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid request data' 
    });
  }
};

/**
 * Middleware to validate OTP request
 */
export const validateOTPRequest = (req: Request, res: Response, next: NextFunction) => {
  try {
    const { transferId, otp } = req.body;

    // Validate transferId (should be UUID/CUID format)
    if (!transferId || typeof transferId !== 'string' || transferId.length < 10) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid transfer ID' 
      });
      return;
    }

    // Validate OTP (should be 6 digits)
    const otpString = String(otp).trim();
    if (!/^\d{6}$/.test(otpString)) {
      res.status(400).json({ 
        success: false, 
        message: 'OTP must be exactly 6 digits' 
      });
      return;
    }

    // Sanitize OTP (only digits)
    req.body.otp = otpString.replace(/\D/g, '');
    req.body.transferId = sanitizeString(transferId);

    next();
  } catch (error) {
    res.status(400).json({ 
      success: false, 
      message: 'Invalid OTP request' 
    });
  }
};

/**
 * Rate limiting helper (to prevent brute force)
 */
export const createRateLimiter = (options: {
  windowMs: number;
  maxRequests: number;
}) => {
  const requests = new Map<string, { count: number; resetTime: number }>();

  return (identifier: string): boolean => {
    const now = Date.now();
    const record = requests.get(identifier);

    if (!record || now > record.resetTime) {
      requests.set(identifier, {
        count: 1,
        resetTime: now + options.windowMs
      });
      return true;
    }

    if (record.count >= options.maxRequests) {
      return false;
    }

    record.count++;
    return true;
  };
};

