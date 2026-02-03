/**
 * Route utility functions for determining layout types
 * Helps decide whether to show dashboard or navbar layout
 */

import { 
  authRoutes, 
  publicRoutes, 
  partnerRoutes, 
  adminRoutes, 
  supportRoutes 
} from '@/routes';

/**
 * Check if current path is a dashboard route (partner/admin/support)
 * @param pathname - Current pathname
 * @returns boolean indicating if it's a dashboard route
 */
export function isDashboardRoute(pathname: string): boolean {
  // Check if path starts with any dashboard route
  const dashboardPaths = [
    ...partnerRoutes.map(route => route.href),
    ...adminRoutes.map(route => route.href),
    ...supportRoutes.map(route => route.href)
  ];
  
  return dashboardPaths.some(path => pathname.startsWith(path));
}

/**
 * Check if current path should show navbar (home, auth, public routes)
 * @param pathname - Current pathname
 * @returns boolean indicating if it should show navbar
 */
export function isNavbarRoute(pathname: string): boolean {
  // Home route
  if (pathname === '/') return true;
  
  // Auth routes
  if (authRoutes.includes(pathname)) return true;
  
  // Public routes
  if (publicRoutes.includes(pathname)) return true;
  
  return false;
}

/**
 * Get the user role based on the current route
 * @param pathname - Current pathname
 * @returns UserRole or null
 */
export function getUserRoleFromRoute(pathname: string): 'partner' | 'admin' | 'support' | null {
  if (partnerRoutes.some(route => pathname.startsWith(route.href))) {
    return 'partner';
  }
  
  if (adminRoutes.some(route => pathname.startsWith(route.href))) {
    return 'admin';
  }
  
  if (supportRoutes.some(route => pathname.startsWith(route.href))) {
    return 'support';
  }
  
  return null;
}
