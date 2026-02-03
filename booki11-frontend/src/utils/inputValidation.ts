/**
 * Secure Input Validation Utilities for Bet Offer Forms
 * 
 * This module provides security-hardened input validation functions
 * to prevent XSS, injection attacks, and invalid data submission.
 */

/**
 * Sanitizes and validates integer input (for Expected Runs)
 * Only allows positive integers, no decimals, no special characters
 * 
 * @param value - Raw input value
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @returns Sanitized value or empty string if invalid
 */
export function sanitizeInteger(value: string, min: number = 0, max: number = 1000): string {
  // Remove any non-numeric characters except leading minus for negative numbers
  const cleaned = value.replace(/[^\d]/g, '');
  
  // Return empty if no valid digits
  if (cleaned === '') return '';
  
  // Parse as integer
  const numValue = parseInt(cleaned, 10);
  
  // Validate range
  if (isNaN(numValue) || numValue < min || numValue > max) {
    return '';
  }
  
  // Return string representation of valid integer
  return numValue.toString();
}

/**
 * Sanitizes and validates decimal input (for Take Profit and Stake Amount)
 * Allows positive/negative numbers with up to 2 decimal places
 * 
 * @param value - Raw input value
 * @param min - Minimum allowed value
 * @param max - Maximum allowed value
 * @param allowNegative - Whether negative values are allowed
 * @returns Sanitized value or empty string if invalid
 */
export function sanitizeDecimal(
  value: string, 
  min: number = 0, 
  max: number = 1000000,
  allowNegative: boolean = false
): string {
  // Allow empty input
  if (value === '') return '';
  
  // Remove any characters except digits, decimal point, and optionally minus sign
  let cleaned = value;
  if (allowNegative) {
    cleaned = value.replace(/[^\d.-]/g, '');
  } else {
    cleaned = value.replace(/[^\d.]/g, '');
  }
  
  // Prevent multiple decimal points
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    cleaned = parts[0] + '.' + parts.slice(1).join('');
  }
  
  // Limit decimal places to 2
  if (parts.length === 2 && parts[1].length > 2) {
    cleaned = parts[0] + '.' + parts[1].substring(0, 2);
  }
  
  // If just a decimal point, allow it for user input flow
  if (cleaned === '.' || cleaned === '-.') {
    return cleaned;
  }
  
  // Parse as float
  const numValue = parseFloat(cleaned);
  
  // Validate it's a valid number
  if (isNaN(numValue)) {
    return '';
  }
  
  // Validate range (allow partial input during typing)
  if (numValue < min || numValue > max) {
    return '';
  }
  
  return cleaned;
}

/**
 * Formats a number to display with exactly 2 decimal places
 * Used for displaying values in bet offer cards
 * 
 * @param value - Number or string to format
 * @returns Formatted string with 2 decimal places
 */
export function formatToTwoDecimals(value: number | string): string {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  
  if (isNaN(num)) return '0.00';
  
  return num.toFixed(2);
}

/**
 * Validates Expected Runs input
 * Must be a positive integer within cricket's realistic range
 * 
 * @param value - Input value to validate
 * @returns Object with isValid flag and error message
 */
export function validateExpectedRuns(value: string): { isValid: boolean; error: string } {
  if (!value || value.trim() === '') {
    return { isValid: false, error: 'Please enter expected runs' };
  }
  
  const numValue = parseInt(value, 10);
  
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Expected runs must be a whole number' };
  }
  
  if (numValue <= 0) {
    return { isValid: false, error: 'Expected runs must be greater than 0' };
  }
  
  if (numValue > 500) {
    return { isValid: false, error: 'Expected runs cannot exceed 500' };
  }
  
  // Check if it's not a decimal
  if (value.includes('.')) {
    return { isValid: false, error: 'Expected runs must be a whole number (no decimals)' };
  }
  
  return { isValid: true, error: '' };
}

/**
 * Validates Take Profit input
 * Can be any number within reasonable betting odds range
 * 
 * @param value - Input value to validate
 * @returns Object with isValid flag and error message
 */
export function validateTakeProfit(value: string): { isValid: boolean; error: string } {
  // Take profit is optional, so empty is valid
  if (!value || value.trim() === '' || value === '0') {
    return { isValid: true, error: '' };
  }
  
  const numValue = parseFloat(value);
  
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Take profit must be a valid number' };
  }
  
  if (numValue < -500 || numValue > 500) {
    return { isValid: false, error: 'Take profit must be between -500% and +500%' };
  }
  
  return { isValid: true, error: '' };
}

/**
 * Validates Stake Amount input
 * Must be at least 1 coin and within user's balance
 * 
 * @param value - Input value to validate
 * @param userBalance - User's available balance
 * @returns Object with isValid flag and error message
 */
export function validateStakeAmount(value: string, userBalance: number): { isValid: boolean; error: string } {
  if (!value || value.trim() === '') {
    return { isValid: false, error: 'Please enter stake amount' };
  }
  
  const numValue = parseFloat(value);
  
  if (isNaN(numValue)) {
    return { isValid: false, error: 'Stake amount must be a valid number' };
  }
  
  if (numValue < 1) {
    return { isValid: false, error: 'Minimum stake amount is 1 coin' };
  }
  
  if (numValue > userBalance) {
    return { isValid: false, error: `Insufficient balance. You have ${formatToTwoDecimals(userBalance)} coins` };
  }
  
  if (numValue > 1000000) {
    return { isValid: false, error: 'Maximum stake amount is 1,000,000 coins' };
  }
  
  return { isValid: true, error: '' };
}

/**
 * Prevents XSS attacks by escaping HTML characters
 * Used as an additional security layer for any text inputs
 * 
 * @param text - Text to sanitize
 * @returns Sanitized text safe for display
 */
export function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
  };
  
  return text.replace(/[&<>"'/]/g, (char) => map[char]);
}

/**
 * Validates that input doesn't contain potentially dangerous patterns
 * Blocks common injection attack patterns
 * 
 * @param value - Input value to check
 * @returns true if input is safe, false otherwise
 */
export function isSafeInput(value: string): boolean {
  // Block common injection patterns
  const dangerousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i, // onclick=, onerror=, etc.
    /eval\(/i,
    /expression\(/i,
    /vbscript:/i,
    /data:text\/html/i,
  ];
  
  return !dangerousPatterns.some(pattern => pattern.test(value));
}

