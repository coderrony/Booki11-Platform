import { 
  Home, 
  CircleUser, 
  Users, 
  MessageSquare,
  Wallet,
  RefreshCw,
  UserCog,
  ShoppingCart
} from 'lucide-react';

// Auth routes
export const authRoutes = [
  '/sign-in',
  '/sign-up',
  '/otp-verification',
  '/forgot-password',
  '/reset-password',
];
// Public routes
export const publicRoutes = [
  '/terms-and-conditions',
  '/privacy-policy',
  '/contact-us',
  '/about-us',
  '/api/commission',
];

// User roles
export type UserRole = 'partner' | 'admin' | 'support';

// Viewer routes
export const viewRoutesPath = '/';

// Partner routes
export const partnerRoutes = [
  { href: '/partner', icon: Home, label: 'Dashboard' },
  { href: '/partner/messages', icon: MessageSquare, label: 'Messages' },
  { href: '/partner/account', icon: CircleUser, label: 'Account' },
];

// Admin routes
export const adminRoutes = [
  { href: '/admin', icon: Home, label: 'Dashboard' },
  { href: '/admin/partners', icon: Users, label: 'Partners Management' },
  { href: '/admin/user-management', icon: UserCog, label: 'User Management' },
  { href: '/admin/p2p-management', icon: ShoppingCart, label: 'P2P Management' },
  { href: '/admin/messages', icon: MessageSquare, label: 'Send Messages' },
  { href: '/admin/withdrawals', icon: Wallet, label: 'Withdrawals' },
  { href: '/admin/bet-settlement', icon: Users, label: 'Bet Settlement' },
  { href: '/admin/re-settlement', icon: RefreshCw, label: 'Re-settlement' },
];

// Support routes
export const supportRoutes = [
  { href: '/support', icon: Home, label: 'Dashboard' },
  { href: '/support/user-management', icon: UserCog, label: 'User Management' },
  { href: '/support/p2p-management', icon: ShoppingCart, label: 'P2P Management' },
  { href: '/support/messages', icon: MessageSquare, label: 'Send Messages' },
  { href: '/support/withdrawals', icon: Wallet, label: 'Withdrawals' },
  { href: '/support/bet-settlement', icon: Users, label: 'Bet Settlement' },
  { href: '/support/re-settlement', icon: RefreshCw, label: 'Re-settlement' },
];


// API auth prefix
export const apiAuthPrefix = '/api/auth';

// Default redirect path after login
export const DEFAULT_LOGIN_PARTNER_REDIRECT = '/partner';

export const DEFAULT_LOGIN_ADMIN_REDIRECT = '/admin';

export const DEFAULT_LOGIN_SUPPORT_REDIRECT = '/support';
