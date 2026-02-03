/**
 * Professional error messages for production use
 * Never show raw server errors to users
 */

export const ERROR_MESSAGES = {
  // Network errors
  NETWORK_ERROR: 'দুঃখিত, নেটওয়ার্ক সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
  SERVER_ERROR: 'সার্ভার সমস্যার কারণে অনুরোধটি সম্পূর্ণ করা যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।',
  TIMEOUT_ERROR: 'অনুরোধটি সময়সীমা অতিক্রম করেছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
  
  // Authentication errors
  UNAUTHORIZED: 'আপনার সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার লগইন করুন।',
  INVALID_CREDENTIALS: 'ইমেইল অথবা পাসওয়ার্ড ভুল। অনুগ্রহ করে সঠিক তথ্য দিন।',
  ACCESS_DENIED: 'এই কার্যক্রমের জন্য আপনার অনুমতি নেই।',
  
  // Betting errors
  INSUFFICIENT_BALANCE: 'আপনার অ্যাকাউন্টে পর্যাপ্ত ব্যালেন্স নেই।',
  BET_NOT_AVAILABLE: 'এই বেটিং অপশনটি আর উপলব্ধ নেই।',
  INVALID_BET_AMOUNT: 'বেট অ্যামাউন্ট সঠিক নয়। অনুগ্রহ করে একটি বৈধ পরিমাণ দিন।',
  
  // P2P Trading errors
  TRADE_NOT_FOUND: 'ট্রেড খুঁজে পাওয়া যায়নি।',
  TRADE_ALREADY_COMPLETED: 'এই ট্রেডটি ইতিমধ্যে সম্পূর্ণ হয়েছে।',
  INVALID_TRADE_AMOUNT: 'ট্রেড অ্যামাউন্ট সঠিক নয়।',
  
  // Validation errors
  REQUIRED_FIELD: 'এই ফিল্ডটি আবশ্যক।',
  INVALID_EMAIL: 'অনুগ্রহ করে একটি বৈধ ইমেইল ঠিকানা দিন।',
  INVALID_PHONE: 'অনুগ্রহ করে একটি বৈধ ফোন নম্বর দিন।',
  PASSWORD_TOO_SHORT: 'পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।',
  
  // General errors
  SOMETHING_WENT_WRONG: 'কিছু সমস্যা হয়েছে। অনুগ্রহ করে পরে আবার চেষ্টা করুন।',
  DATA_LOAD_ERROR: 'তথ্য লোড করতে সমস্যা হয়েছে। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।',
  FEATURE_UNAVAILABLE: 'এই ফিচারটি বর্তমানে উপলব্ধ নেই। শীঘ্রই আসছে।',
};

/**
 * Convert server error to user-friendly message
 */
export function getErrorMessage(error: any): string {
  // Handle network errors
  if (!error.response) {
    return ERROR_MESSAGES.NETWORK_ERROR;
  }
  
  // Handle HTTP status codes
  const status = error.response?.status;
  switch (status) {
    case 401:
      return ERROR_MESSAGES.UNAUTHORIZED;
    case 403:
      return ERROR_MESSAGES.ACCESS_DENIED;
    case 404:
      return ERROR_MESSAGES.DATA_LOAD_ERROR;
    case 408:
      return ERROR_MESSAGES.TIMEOUT_ERROR;
    case 500:
    case 502:
    case 503:
    case 504:
      return ERROR_MESSAGES.SERVER_ERROR;
    default:
      break;
  }
  
  // Handle specific error codes from backend
  const errorCode = error.response?.data?.code;
  switch (errorCode) {
    case 'INSUFFICIENT_BALANCE':
      return ERROR_MESSAGES.INSUFFICIENT_BALANCE;
    case 'OPTION_EXPIRED':
      return ERROR_MESSAGES.BET_NOT_AVAILABLE;
    case 'INVALID_CREDENTIALS':
      return ERROR_MESSAGES.INVALID_CREDENTIALS;
    default:
      break;
  }
  
  // Handle specific error messages from backend (if they're user-friendly)
  const message = error.response?.data?.message;
  if (message && typeof message === 'string') {
    // Only show backend message if it's in Bangla or looks user-friendly
    if (message.match(/[\u0980-\u09FF]/) || message.length < 100) {
      return message;
    }
  }
  
  // Default fallback
  return ERROR_MESSAGES.SOMETHING_WENT_WRONG;
}

/**
 * Success messages for user actions
 */
export const SUCCESS_MESSAGES = {
  BET_PLACED: 'আপনার বেট সফলভাবে প্লেস হয়েছে!',
  BET_ACCEPTED: 'বেট সফলভাবে গ্রহণ করা হয়েছে!',
  TRADE_CREATED: 'ট্রেড অর্ডার সফলভাবে তৈরি হয়েছে!',
  TRADE_COMPLETED: 'ট্রেড সফলভাবে সম্পূর্ণ হয়েছে!',
  COINS_TRANSFERRED: 'কয়েন সফলভাবে ট্রান্সফার হয়েছে!',
  PROFILE_UPDATED: 'প্রোফাইল সফলভাবে আপডেট হয়েছে!',
  EMAIL_VERIFIED: 'ইমেইল সফলভাবে ভেরিফাই হয়েছে!',
  PASSWORD_CHANGED: 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে!',
};
