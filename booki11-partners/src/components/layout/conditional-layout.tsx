'use client';

import { usePathname } from 'next/navigation';
import { ReactNode, useEffect } from 'react';
import { isDashboardRoute, isNavbarRoute, getUserRoleFromRoute } from '@/utils/route-utils';
import { DashboardLayout } from './dashboard-layout';
import Navbar from '@/components/navbar';
import { routeLogger } from '@/utils/logger';

interface ConditionalLayoutProps {
  children: ReactNode;
}

/**
 * Conditional layout wrapper that renders either dashboard or navbar layout
 * based on the current route
 */
export function ConditionalLayout({ children }: ConditionalLayoutProps) {
  const pathname = usePathname();
  
  // Log route navigation for debugging and analytics
  useEffect(() => {
    routeLogger.route('Route navigation detected', pathname);
    
    if (isDashboardRoute(pathname)) {
      const userRole = getUserRoleFromRoute(pathname);
      routeLogger.route('Dashboard route accessed', pathname, userRole || 'unknown');
    } else if (isNavbarRoute(pathname)) {
      routeLogger.route('Navbar route accessed', pathname);
    } else {
      routeLogger.route('Unknown route pattern', pathname);
    }
  }, [pathname]);
  
  // Determine which layout to show based on current route
  if (isDashboardRoute(pathname)) {
    // Show dashboard layout for partner/admin/support routes
    const userRole = getUserRoleFromRoute(pathname);
    
    if (userRole) {
      routeLogger.info(`Rendering dashboard layout for ${userRole} role`);
      return (
        <DashboardLayout userRole={userRole}>
          {children}
        </DashboardLayout>
      );
    } else {
      routeLogger.warn('Dashboard route detected but no user role found');
    }
  }
  
  // Show navbar layout for home, auth, and public routes
  if (isNavbarRoute(pathname)) {
    routeLogger.info('Rendering navbar layout for public/auth route');
    return (
      <>
        <Navbar />
        <div className="pt-20"> {/* Add padding-top to account for fixed navbar */}
          {children}
        </div>
      </>
    );
  }
  
  // Default fallback - show just the children
  routeLogger.warn('No specific layout matched, using default fallback');
  return <>{children}</>;
}
