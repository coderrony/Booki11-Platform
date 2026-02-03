/**
 * Input Sanitization Utilities
 * SECURITY: Protects against XSS (Cross-Site Scripting) attacks
 * Sanitizes all user inputs before storing or displaying
 */

/**
 * Sanitize HTML content to prevent XSS attacks
 * Removes all potentially dangerous HTML tags and attributes
 * @param dirty - Unsanitized HTML string
 * @returns Sanitized HTML string safe for display
 */
export function sanitizeHTML(dirty: string): string {
  if (!dirty || typeof dirty !== 'string') return '';

  // Create a temporary div to parse HTML
  const temp = document.createElement('div');
  temp.textContent = dirty; // This automatically escapes HTML
  return temp.innerHTML;
}

/**
 * Sanitize string input (email, name, etc.)
 * Removes potentially dangerous characters and scripts
 * @param input - Raw string input
 * @returns Sanitized string
 */
export function sanitizeString(input: string): string {
  if (!input || typeof input !== 'string') return '';

  return input
    .trim()
    // Remove script tags
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove event handlers
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    // Remove javascript: protocol
    .replace(/javascript:/gi, '')
    // Remove data: protocol (can be used for XSS)
    .replace(/data:text\/html/gi, '')
    // Remove other dangerous patterns
    .replace(/<iframe/gi, '')
    .replace(/<embed/gi, '')
    .replace(/<object/gi, '');
}

/**
 * Sanitize email address
 * Validates and sanitizes email format
 * @param email - Raw email input
 * @returns Sanitized email or empty string if invalid
 */
export function sanitizeEmail(email: string): string {
  if (!email || typeof email !== 'string') return '';

  const sanitized = sanitizeString(email.toLowerCase().trim());
  
  // Basic email validation regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  
  if (!emailRegex.test(sanitized)) {
    return '';
  }

  return sanitized;
}

/**
 * Sanitize phone number
 * Removes all non-numeric characters except + at start
 * @param phone - Raw phone input
 * @returns Sanitized phone number
 */
export function sanitizePhone(phone: string): string {
  if (!phone || typeof phone !== 'string') return '';

  // Keep only digits and + at the start
  let sanitized = phone.trim();
  
  if (sanitized.startsWith('+')) {
    sanitized = '+' + sanitized.slice(1).replace(/\D/g, '');
  } else {
    sanitized = sanitized.replace(/\D/g, '');
  }

  return sanitized;
}

/**
 * Sanitize numeric input
 * Ensures only valid numbers are accepted
 * @param value - Raw numeric input
 * @param allowDecimal - Whether to allow decimal values
 * @returns Sanitized number or 0 if invalid
 */
export function sanitizeNumber(value: string | number, allowDecimal: boolean = false): number {
  if (typeof value === 'number') return value;
  if (!value) return 0;

  const str = String(value).trim();
  
  if (allowDecimal) {
    const parsed = parseFloat(str);
    return isNaN(parsed) ? 0 : parsed;
  } else {
    const parsed = parseInt(str, 10);
    return isNaN(parsed) ? 0 : parsed;
  }
}

/**
 * Sanitize URL to prevent javascript: and data: protocols
 * @param url - Raw URL input
 * @returns Sanitized URL or empty string if dangerous
 */
export function sanitizeURL(url: string): string {
  if (!url || typeof url !== 'string') return '';

  const sanitized = url.trim().toLowerCase();

  // Block dangerous protocols
  const dangerousProtocols = ['javascript:', 'data:', 'vbscript:', 'file:'];
  
  for (const protocol of dangerousProtocols) {
    if (sanitized.startsWith(protocol)) {
      // console.warn('Blocked dangerous URL protocol:', protocol);
      return '';
    }
  }

  return url.trim();
}

/**
 * Sanitize object by sanitizing all string properties
 * Recursively sanitizes nested objects
 * @param obj - Object to sanitize
 * @returns Sanitized object
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  if (!obj || typeof obj !== 'object') return obj;

  const sanitized = { ...obj };

  for (const key in sanitized) {
    if (typeof sanitized[key] === 'string') {
      sanitized[key] = sanitizeString(sanitized[key] as string) as any;
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeObject(sanitized[key]);
    }
  }

  return sanitized;
}

/**
 * Escape HTML special characters
 * Converts < > & " ' to HTML entities
 * @param str - String to escape
 * @returns Escaped string
 */
export function escapeHTML(str: string): string {
  if (!str || typeof str !== 'string') return '';

  const htmlEscapeMap: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;'
  };

  return str.replace(/[&<>"'/]/g, (char) => htmlEscapeMap[char] || char);
}

/**
 * Validate and sanitize password
 * Checks for minimum requirements and removes dangerous characters
 * @param password - Raw password input
 * @returns Object with validation result and sanitized password
 */
export function validateAndSanitizePassword(password: string): {
  valid: boolean;
  sanitized: string;
  errors: string[];
} {
  const errors: string[] = [];
  
  if (!password || typeof password !== 'string') {
    return {
      valid: false,
      sanitized: '',
      errors: ['Password is required']
    };
  }

  // Don't trim passwords as spaces might be intentional
  const sanitized = password;

  // Check length
  if (sanitized.length < 8) {
    errors.push('Password must be at least 8 characters long');
  }

  // Check for uppercase
  if (!/[A-Z]/.test(sanitized)) {
    errors.push('Password must contain at least one uppercase letter');
  }

  // Check for lowercase
  if (!/[a-z]/.test(sanitized)) {
    errors.push('Password must contain at least one lowercase letter');
  }

  // Check for number
  if (!/[0-9]/.test(sanitized)) {
    errors.push('Password must contain at least one number');
  }

  // Check for special character (optional but recommended)
  // if (!/[!@#$%^&*(),.?":{}|<>]/.test(sanitized)) {
  //   errors.push('Password should contain at least one special character');
  // }

  return {
    valid: errors.length === 0,
    sanitized,
    errors
  };
}

/**
 * Sanitize form data before submission
 * Applies appropriate sanitization based on field types
 * @param formData - Form data object
 * @returns Sanitized form data
 */
export function sanitizeFormData(formData: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = {};

  for (const [key, value] of Object.entries(formData)) {
    if (value === null || value === undefined) {
      sanitized[key] = value;
      continue;
    }

    // Apply field-specific sanitization
    switch (key.toLowerCase()) {
      case 'email':
        sanitized[key] = sanitizeEmail(value as string);
        break;
      
      case 'phone':
      case 'phonenumber':
      case 'mobile':
        sanitized[key] = sanitizePhone(value as string);
        break;
      
      case 'url':
      case 'website':
      case 'link':
        sanitized[key] = sanitizeURL(value as string);
        break;
      
      case 'password':
      case 'confirmpassword':
      case 'newpassword':
        // Don't sanitize passwords, just validate
        sanitized[key] = value;
        break;
      
      default:
        if (typeof value === 'string') {
          sanitized[key] = sanitizeString(value);
        } else if (typeof value === 'object') {
          sanitized[key] = sanitizeObject(value);
        } else {
          sanitized[key] = value;
        }
    }
  }

  return sanitized;
}

/**
 * Check if string contains potential SQL injection patterns
 * @param input - String to check
 * @returns true if potentially dangerous
 */
export function containsSQLInjection(input: string): boolean {
  if (!input || typeof input !== 'string') return false;

  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|EXECUTE)\b)/gi,
    /(\bUNION\b.*\bSELECT\b)/gi,
    /(;|\-\-|\/\*|\*\/)/g,
    /(\bOR\b.*=.*)/gi,
    /(\bAND\b.*=.*)/gi,
  ];

  return sqlPatterns.some(pattern => pattern.test(input));
}

/**
 * Log security violation
 * Records attempted security breaches for monitoring
 * @param type - Type of violation
 * @param input - The malicious input
 * @param context - Additional context
 */
export function logSecurityViolation(_type: string, _input: string, _context?: string): void {
  // Security violations are logged server-side
  // Client-side logging disabled for production security
  // In production, this would send to a security monitoring service
  // Example: sendToSecurityMonitoring({ type: _type, input: _input, context: _context });
  
  // Prevent unused variable warnings while keeping function signature for compatibility
  void _type;
  void _input;
  void _context;
}

