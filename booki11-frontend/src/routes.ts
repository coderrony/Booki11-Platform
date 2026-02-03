
import {
  Home,
  TrendingUp,
  Target,
  Landmark,
  MessageSquare,
  User
} from 'lucide-react';


export const publicRoutes = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/matches', label: 'Live Matches', icon: TrendingUp },
];

export const authenticatedRoutes = [
  { href: '/my-bets', label: 'My Bets', icon: Target },
  { href: '/bank', label: 'Bank', icon: Landmark },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/account', label: 'My Profile', icon: User },
];

/**
 * An array of routes that are used for authentication
 * These routes will redirect logged in users to /settings
 * @type {string[]}
 */
export const authRoutes:string[] = [
  "/login",
  "/register",
  "/forgot-password",
  "/otp-verification",
  "/verify-email",
];


/**
 * The default redirect path after logging in
 * @type {string}
 */
export const DEFAULT_LOGIN_REDIRECT:string = "/";
