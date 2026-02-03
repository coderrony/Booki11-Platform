/**
 * Input Sanitization Utility
 * 
 * Provides functions to sanitize user inputs and prevent XSS attacks
 */

/**
 * Sanitize string input by removing potentially dangerous characters
 * Prevents XSS attacks by escaping HTML entities
 */
export function sanitizeString(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }

  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .trim();
}

/**
 * Sanitize HTML content - strips all HTML tags
 */
export function sanitizeHTML(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }

  // Remove all HTML tags
  return input.replace(/<[^>]*>/g, '').trim();
}

/**
 * Sanitize email address
 */
export function sanitizeEmail(email: string): string {
  if (typeof email !== 'string') {
    return '';
  }

  // Remove any characters that are not valid in email addresses
  return email
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9@._+-]/g, '');
}

/**
 * Sanitize URL
 */
export function sanitizeURL(url: string): string {
  if (typeof url !== 'string') {
    return '';
  }

  try {
    const parsed = new URL(url);
    // Only allow http and https protocols
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Sanitize phone number - keep only digits and +
 */
export function sanitizePhone(phone: string): string {
  if (typeof phone !== 'string') {
    return '';
  }

  return phone.replace(/[^0-9+]/g, '').trim();
}

/**
 * Sanitize alphanumeric input (for usernames, promo codes, etc.)
 */
export function sanitizeAlphanumeric(input: string): string {
  if (typeof input !== 'string') {
    return '';
  }

  return input.replace(/[^a-zA-Z0-9_-]/g, '').trim();
}

/**
 * Sanitize object by applying sanitization to all string values
 */
export function sanitizeObject<T extends Record<string, any>>(
  obj: T,
  options: {
    fields?: (keyof T)[];
    excludeFields?: (keyof T)[];
    sanitizer?: (value: string) => string;
  } = {}
): T {
  const sanitizer = options.sanitizer || sanitizeString;
  const result = { ...obj };

  for (const key in result) {
    // Skip if field is in exclude list
    if (options.excludeFields?.includes(key)) {
      continue;
    }

    // Only process if field is in whitelist (if provided)
    if (options.fields && !options.fields.includes(key)) {
      continue;
    }

    if (typeof result[key] === 'string') {
      result[key] = sanitizer(result[key]) as any;
    } else if (typeof result[key] === 'object' && result[key] !== null) {
      result[key] = sanitizeObject(result[key], options);
    }
  }

  return result;
}

/**
 * Validate and sanitize OTP code
 */
export function sanitizeOTP(otp: string): string {
  if (typeof otp !== 'string') {
    return '';
  }

  // OTP should only contain digits
  const cleaned = otp.replace(/[^0-9]/g, '');
  
  // Limit to 6 digits
  return cleaned.substring(0, 6);
}

/**
 * Detect potential SQL injection patterns
 */
export function detectSQLInjection(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const sqlPatterns = [
    /(\bor\b|\band\b).*?[=<>]/i,
    /union.*?select/i,
    /select.*?from/i,
    /insert.*?into/i,
    /delete.*?from/i,
    /drop.*?table/i,
    /update.*?set/i,
    /;.*?--/,
    /\/\*.*?\*\//,
  ];

  return sqlPatterns.some(pattern => pattern.test(input));
}

/**
 * Detect potential XSS patterns
 */
export function detectXSS(input: string): boolean {
  if (typeof input !== 'string') {
    return false;
  }

  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i, // onclick=, onload=, etc.
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /eval\(/i,
  ];

  return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Comprehensive security check for user input
 */
export function isInputSafe(input: string): {
  safe: boolean;
  reason?: string;
} {
  if (detectSQLInjection(input)) {
    return {
      safe: false,
      reason: 'Potential SQL injection detected',
    };
  }

  if (detectXSS(input)) {
    return {
      safe: false,
      reason: 'Potential XSS attack detected',
    };
  }

  return { safe: true };
}

