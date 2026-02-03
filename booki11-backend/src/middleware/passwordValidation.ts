import { Request, Response, NextFunction } from 'express';

/**
 * Password Validation Middleware
 * Enforces strong password requirements for security
 * SECURITY: Prevents weak passwords that can be easily compromised
 */

interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validate password strength
 * Simplified Requirements:
 * - Minimum 8 characters
 * - Maximum 128 characters
 * - At least one uppercase letter
 * - At least one lowercase letter
 * - At least one number
 */
export function validatePassword(password: string): PasswordValidationResult {
  const errors: string[] = [];

  if (!password || typeof password !== 'string') {
    return {
      valid: false,
      errors: ['Password is required']
    };
  }

  // Check length
  if (password.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  if (password.length > 128) {
    errors.push('Password must not exceed 128 characters');
  }

  // Check for uppercase letter
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  // Check for lowercase letter
  if (!/[a-z]/.test(password)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  // Check for number
  if (!/[0-9]/.test(password)) {
    errors.push('Password must contain at least one number');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Middleware to validate password in registration
 */
export function validatePasswordMiddleware(req: Request, res: Response, next: NextFunction): void {
  const { password } = req.body;

  const validation = validatePassword(password);

  if (!validation.valid) {
    res.status(400).json({
      success: false,
      message: 'Password does not meet security requirements',
      errors: validation.errors
    });
    return;
  }

  next();
}

/**
 * Middleware to validate password reset
 */
export function validatePasswordResetMiddleware(req: Request, res: Response, next: NextFunction): void {
  const { newPassword } = req.body;

  const validation = validatePassword(newPassword);

  if (!validation.valid) {
    res.status(400).json({
      success: false,
      message: 'New password does not meet security requirements',
      errors: validation.errors
    });
    return;
  }

  next();
}

/**
 * Middleware to validate password change for authenticated users
 */
export function validatePasswordChangeMiddleware(req: Request, res: Response, next: NextFunction): void {
  const { newPassword } = req.body;

  const validation = validatePassword(newPassword);

  if (!validation.valid) {
    res.status(400).json({
      success: false,
      message: 'New password does not meet security requirements',
      errors: validation.errors
    });
    return;
  }

  next();
}

/**
 * Calculate password strength score
 * Returns score from 0 (very weak) to 100 (very strong)
 */
export function calculatePasswordStrength(password: string): number {
  if (!password) return 0;

  let score = 0;

  // Length score (max 30 points)
  score += Math.min(password.length * 2, 30);

  // Character variety (max 40 points)
  if (/[a-z]/.test(password)) score += 10;
  if (/[A-Z]/.test(password)) score += 10;
  if (/[0-9]/.test(password)) score += 10;
  if (/[^a-zA-Z0-9]/.test(password)) score += 10;

  // Character diversity (max 30 points)
  const uniqueChars = new Set(password.split('')).size;
  score += Math.min(uniqueChars * 2, 30);

  // Penalize for repeated patterns
  if (/(.)\1{2,}/.test(password)) score -= 10;

  // Penalize for common words
  const lowerPassword = password.toLowerCase();
  const commonWords = ['password', 'admin', 'user', '12345', 'qwerty'];
  if (commonWords.some(word => lowerPassword.includes(word))) {
    score -= 20;
  }

  return Math.max(0, Math.min(100, score));
}

export default {
  validatePassword,
  validatePasswordMiddleware,
  validatePasswordResetMiddleware,
  validatePasswordChangeMiddleware,
  calculatePasswordStrength
};

