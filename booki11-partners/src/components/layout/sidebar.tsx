'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { adminRoutes, partnerRoutes, supportRoutes, UserRole } from '@/routes';
import { logout } from '@/actions/auth/logout';
import useMySession from '@/hooks/useSession';

interface SidebarProps {
  userRole: UserRole;
}

export function Sidebar({ userRole }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const session = useMySession();
  let navItems = partnerRoutes;

  // Auto-close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (userRole === 'partner') {
    navItems = partnerRoutes;
  }

  if (userRole === 'admin') {
    navItems = adminRoutes;
  }

  if (userRole === 'support') {
    navItems = supportRoutes;
  }



  return (
    <>
      {/* Mobile Menu Toggle Button - Fixed at top */}
      <Button
        variant='ghost'
        size='sm'
        onClick={() => setMobileOpen(!mobileOpen)}
        className='lg:hidden fixed top-3 left-3 z-50 p-2 bg-slate-800 text-white hover:bg-slate-700 rounded-lg shadow-lg'
      >
        {mobileOpen ? <X className='h-5 w-5' /> : <Menu className='h-5 w-5' />}
      </Button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div 
          className='lg:hidden fixed inset-0 bg-black/50 z-40'
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div
        className={cn(
          'flex flex-col h-screen bg-slate-900 border-r border-slate-700 transition-all duration-300',
          // Desktop: normal sidebar behavior
          'hidden lg:flex',
          collapsed ? 'lg:w-16' : 'lg:w-64',
        )}
      >
        {/* Header */}
        <div className='flex items-center justify-between p-4 border-b border-slate-700'>
          {!collapsed && (
            <div>
              <h2 className='text-lg font-semibold text-white'>
                {userRole === 'admin' && 'Admin Panel'}
                {userRole === 'support' && 'Support Panel'}
                {userRole === 'partner' && "Partner Panel"}
              </h2>
              <p className='text-sm text-slate-400 truncate max-w-[180px]' title={session?.user?.email || ''}>
                {session?.user?.email || 'Loading...'}
              </p>
            </div>
          )}
          <Button
            variant='ghost'
            size='sm'
            onClick={() => setCollapsed(!collapsed)}
            className='p-2 text-slate-400 hover:text-white hover:bg-slate-800'
          >
            {collapsed ? (
              <ChevronRight className='h-4 w-4' />
            ) : (
              <ChevronLeft className='h-4 w-4' />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <nav className='flex-1 p-4 space-y-1 overflow-y-auto'>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800 transition-all duration-200',
                    collapsed ? 'px-2' : 'px-3',
                    isActive && 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg',
                  )}
                >
                  <Icon className={cn('h-4 w-4', collapsed ? '' : 'mr-3')} />
                  {!collapsed && <span className="font-medium">{item.label}</span>}
                </Button>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className='p-4 border-t border-slate-700'>
          <Button
            variant='ghost'
            onClick={()=> logout()}
            className={cn(
              'w-full flex items-center rounded-lg px-3 py-2 font-medium text-red-400 hover:text-white hover:bg-gradient-to-r hover:from-red-600 hover:to-red-700 hover:shadow-lg hover:shadow-red-500/25 transition-all duration-300 transform hover:scale-105 border border-red-500/30 hover:border-red-500 group cursor-pointer',
              collapsed ? 'justify-center' : 'justify-start',
            )}
          >
            <LogOut
              className={cn(
                'h-4 w-4 transition-all duration-300 group-hover:animate-pulse',
                collapsed ? '' : 'mr-3',
              )}
            />
            {!collapsed && (
              <span className="transition-all duration-300 group-hover:font-bold">
                Log Out
              </span>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile Sidebar - Slide in from left */}
      <div
        className={cn(
          'lg:hidden fixed top-0 left-0 h-screen w-64 bg-slate-900 border-r border-slate-700 z-50 transition-transform duration-300 ease-in-out',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        {/* Mobile Header */}
        <div className='flex items-center justify-between p-4 pt-14 border-b border-slate-700'>
          <div>
            <h2 className='text-base font-semibold text-white'>
              {userRole === 'admin' && 'Admin Panel'}
              {userRole === 'support' && 'Support Panel'}
              {userRole === 'partner' && "Partner Panel"}
            </h2>
            <p className='text-xs text-slate-400 truncate max-w-[180px]' title={session?.user?.email || ''}>
              {session?.user?.email || 'Loading...'}
            </p>
          </div>
        </div>

        {/* Mobile Navigation */}
        <nav className='flex-1 p-3 space-y-1 overflow-y-auto max-h-[calc(100vh-180px)]'>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = pathname === item.href;

            return (
              <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
                <Button
                  variant="ghost"
                  className={cn(
                    'w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800 transition-all duration-200 px-3 py-2 text-sm',
                    isActive && 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg',
                  )}
                >
                  <Icon className='h-4 w-4 mr-3' />
                  <span className="font-medium">{item.label}</span>
                </Button>
              </Link>
            );
          })}
        </nav>

        {/* Mobile Footer */}
        <div className='absolute bottom-0 left-0 right-0 p-3 border-t border-slate-700 bg-slate-900'>
          <Button
            variant='ghost'
            onClick={()=> logout()}
            className='w-full flex items-center justify-start rounded-lg px-3 py-2 font-medium text-red-400 hover:text-white hover:bg-gradient-to-r hover:from-red-600 hover:to-red-700 transition-all duration-300 border border-red-500/30 hover:border-red-500 group cursor-pointer text-sm'
          >
            <LogOut className='h-4 w-4 mr-3 transition-all duration-300 group-hover:animate-pulse' />
            <span className="transition-all duration-300 group-hover:font-bold">Log Out</span>
          </Button>
        </div>
      </div>
    </>
  );
}
