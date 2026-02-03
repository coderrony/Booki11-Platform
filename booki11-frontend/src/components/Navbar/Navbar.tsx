'use client';

import { FC, useState, useEffect, useCallback } from 'react';
import { Button } from '../ui/button';
import { io, Socket } from 'socket.io-client';
import { walletApi } from '@/lib/apis/walletApi';
import { messagesApi } from '@/lib/apis/messagesApi';
import { usePathname } from 'next/navigation';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Wallet,
  User,
  LogOut,
  Menu,
  X,
  TrendingUp,
  Sparkles,
  ChevronDown,
  MessageSquare,
  Target,
} from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { useAuth } from '@/contexts/AuthContext';
import LoadingIndicator from '../LoadingIndicator';
import { authenticatedRoutes, publicRoutes } from '@/routes';
import { cn } from '@/lib/utils';

/**
 * Navbar Component Props Interface
 */
interface NavbarProps {
  className?: string;
}

/**
 * Professional Navbar Component for Betting Platform
 * Features:
 * - Glassmorphism design with backdrop blur
 * - Animated balance display with real-time updates
 * - Premium user profile section
 * - Responsive mobile menu
 * - Eye-catching hover effects
 * - Modern betting-themed styling
 */
const Navbar: FC<NavbarProps> = () => {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [balance, setBalance] = useState<number>(0);
  const [lockedBalance, setLockedBalance] = useState<number>(0);
  const [balanceAnimating, setBalanceAnimating] = useState(false);
  const [unreadMessageCount, setUnreadMessageCount] = useState<number>(0);
  const [, setSocket] = useState<Socket | null>(null);
  const pathname = usePathname();

  // Backend already deducts locked from balance, so we display balance directly
  // availableBalance = balance (backend handles the calculation)
  const availableBalance = balance;

  /**
   * Fetch current user balance from API
   */
  const fetchBalance = useCallback(async () => {
    try {
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setBalance(data.data.balance || 0);
        setLockedBalance(data.data.lockedBalance || 0);
      }
    } catch {
      // Silent fail - balance will remain 0
    }
  }, []);

  /**
   * Fetch unread message count from API
   */
  const fetchUnreadMessageCount = useCallback(async () => {
    try {
      const data = await messagesApi.getUnreadCount() as any;
      if (data.success) {
        setUnreadMessageCount(data.data.count || 0);
      }
    } catch {
      // Silent fail - count will remain 0
    }
  }, []);

  /**
   * Initialize WebSocket connection and fetch user balance
   * Listens for real-time balance updates
   */
  useEffect(() => {
    if (user && isAuthenticated) {
      fetchBalance();
      fetchUnreadMessageCount();
      
      // Setup WebSocket for real-time balance updates
      const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
      
      newSocket.on('connect', () => {
        // console.log(`[Navbar] Socket connected, joining room: user_${user.id}`);
        newSocket.emit('join_user_room', user.id);
      });
      
      // Handle real-time balance updates
      newSocket.on('balance_updated', (data: any) => {
        // console.log(`[Navbar] ⚡ Balance updated via socket:`, data);
        setBalanceAnimating(true);
        
        // Update immediately
        setBalance(data.balance);
        setLockedBalance(data.lockedBalance || 0);
        
        // Force update again after animation
        setTimeout(() => {
          setBalance(data.balance);
          setLockedBalance(data.lockedBalance || 0);
          setBalanceAnimating(false);
        }, 600);
      });

      // Handle new message notifications
      newSocket.on('user:message:new', () => {
        fetchUnreadMessageCount();
      });
      
      newSocket.on('disconnect', () => {
        // console.log('[Navbar] Socket disconnected');
      });
      
      setSocket(newSocket);
      
      return () => {
        // console.log('[Navbar] Cleaning up socket connection');
        newSocket.disconnect();
      };
    }
  }, [user, isAuthenticated, fetchBalance, fetchUnreadMessageCount]);

  /**
   * Listen for auth state changes from login
   * This ensures the navbar updates immediately after login
   */
  useEffect(() => {
    const handleAuthChange = () => {
      // Force re-fetch balance when auth state changes
      if (user && isAuthenticated) {
        fetchBalance();
      }
    };

    window.addEventListener('auth-state-changed', handleAuthChange);
    
    return () => {
      window.removeEventListener('auth-state-changed', handleAuthChange);
    };
  }, [user, isAuthenticated, fetchBalance]);

  /**
   * Listen for balance refresh requests from P2P trades
   * This ensures balance updates immediately after trade creation
   */
  useEffect(() => {
    const handleBalanceRefresh = () => {
      // console.log('[Navbar] Balance refresh requested');
      if (user && isAuthenticated) {
        fetchBalance();
      }
    };

    window.addEventListener('balance-refresh-needed', handleBalanceRefresh);
    
    return () => {
      window.removeEventListener('balance-refresh-needed', handleBalanceRefresh);
    };
  }, [user, isAuthenticated, fetchBalance]);

  /**
   * Auto-close mobile menu and profile dropdown on route change
   * This ensures the menus close when user navigates to a new page
   * Also refresh unread count when leaving messages page
   */
  useEffect(() => {
    setIsMobileMenuOpen(false);
    setIsProfileMenuOpen(false);
    
    // Refresh unread count when route changes (in case user read messages)
    if (user && isAuthenticated) {
      fetchUnreadMessageCount();
    }
  }, [pathname, user, isAuthenticated, fetchUnreadMessageCount]);

  /**
   * Loading state navbar with minimal design
   */
  if (loading) {
    return (
      <nav className="sticky top-0 z-50 backdrop-blur-md bg-[#0a0f1a]/95 border-b border-green-500/20 shadow-lg">
        <div className="container">
          <div className="flex justify-between items-center h-16 sm:h-20">
            {/* Logo */}
            <div className="flex items-center">
              <div className="relative group">
                <div className="hidden sm:block absolute -inset-1 bg-gradient-to-r from-green-500 to-emerald-500 rounded-lg blur opacity-25 group-hover:opacity-40 transition duration-300"></div>
                <h1 className="relative text-xl sm:text-3xl font-black tracking-tight">
                  <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">Booki</span>
                  <span className="bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">11</span>
              </h1>
              </div>
            </div>
            {/* Loading Indicator */}
            <div className="flex items-center">
              <LoadingIndicator size="sm" />
            </div>
          </div>
        </div>
      </nav>
    );
  }

  return (
    <nav className="sticky top-0 z-50 backdrop-blur-xl bg-[#0a0f1a]/95 border-b border-green-500/20 shadow-2xl">
      {/* Animated gradient line on top */}
      <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-green-400 to-transparent opacity-50"></div>
      
      <div className="container relative">
        <div className="flex justify-between items-center h-16 sm:h-20">
          {/* Premium Logo with Glow Effect */}
          <div className="flex items-center space-x-3 sm:space-x-6">
            <Link href="/" className="relative group">
              {/* Glow effect background - hidden on mobile */}
              <div className="hidden sm:block absolute -inset-2 bg-gradient-to-r from-green-500/20 to-emerald-500/20 rounded-xl blur-lg opacity-0 group-hover:opacity-100 transition-all duration-500"></div>
              
          {/* Logo */}
              <div className="relative flex items-center space-x-1.5 sm:space-x-2 px-2 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 group-hover:border-green-500/40 transition-all duration-300">
                <div className="relative">
                  <div className="w-7 h-7 sm:w-10 sm:h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-md sm:rounded-lg flex items-center justify-center shadow-lg shadow-green-500/30 group-hover:shadow-green-500/50 transition-all duration-300 group-hover:scale-110">
                    <span className="text-white font-black text-sm sm:text-lg">B</span>
                  </div>
                  <div className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 w-2 h-2 sm:w-3 sm:h-3 bg-orange-400 rounded-full animate-pulse"></div>
                </div>
                <div className="flex flex-col">
                  <h1 className="text-lg sm:text-2xl font-black tracking-tight leading-none">
                    <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">Booki</span>
                    <span className="bg-gradient-to-r from-orange-400 to-red-400 bg-clip-text text-transparent">11</span>
                  </h1>
                  <span className="hidden sm:block text-[8px] uppercase tracking-wider text-green-400/70 font-semibold">Premium Betting</span>
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation with Modern Style */}
          <div className="hidden lg:flex items-center space-x-1">
            {/* Show filtered public routes only when authenticated */}
            {isAuthenticated && publicRoutes
              .filter((link) => link.label !== 'Live Matches')
              .map((link) => {
                const IconComponent = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="group relative px-4 py-2 rounded-lg overflow-hidden transition-all duration-300"
                  >
                    {/* Hover background effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/10 to-green-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    
                    {/* Content */}
                    <div className="relative flex items-center space-x-2">
                      <IconComponent className="w-4 h-4 text-gray-400 group-hover:text-green-400 transition-all duration-300 group-hover:scale-110" />
                      <span className="text-sm font-semibold text-gray-300 group-hover:text-white transition-colors duration-300">
                        {link.label}
                      </span>
                    </div>
                    
                    {/* Bottom border on hover */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-green-400 to-emerald-400 group-hover:w-full transition-all duration-300"></div>
                  </Link>
                );
              })}

            {/* Show filtered authenticated routes - exclude Messages and My Profile */}
            {isAuthenticated &&
              authenticatedRoutes
                .filter((link) => link.label !== 'Messages' && link.label !== 'My Profile')
                .map((link) => {
                  const IconComponent = link.icon;
                  return (
                    <Link
                      key={link.href}
                      href={link.href}
                      className="group relative px-4 py-2 rounded-lg overflow-hidden transition-all duration-300"
                    >
                      {/* Hover background effect */}
                      <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/10 to-green-500/0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      
                      {/* Content */}
                      <div className="relative flex items-center space-x-2">
                        <IconComponent className="w-4 h-4 text-gray-400 group-hover:text-green-400 transition-all duration-300 group-hover:scale-110" />
                        <span className="text-sm font-semibold text-gray-300 group-hover:text-white transition-colors duration-300">
                          {link.label}
                        </span>
                      </div>
                      
                      {/* Bottom border on hover */}
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-green-400 to-emerald-400 group-hover:w-full transition-all duration-300"></div>
                    </Link>
                  );
                })}
          </div>

          {/* User Section - Right Side */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            {isAuthenticated ? (
              <>
                {/* Premium Balance Display Card - Compact on Mobile */}
                <div className={cn(
                  "flex items-center space-x-1.5 sm:space-x-2 px-2 py-1 sm:px-3 sm:py-1.5 md:px-4 md:py-2 rounded-lg sm:rounded-xl transition-all duration-300",
                  "bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/30",
                  "hover:border-green-500/50 hover:shadow-lg hover:shadow-green-500/20",
                  balanceAnimating && "scale-105 border-green-400/60 shadow-xl shadow-green-400/30"
                )}>
                  <div className="relative">
                    <Wallet className={cn(
                      "w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5 text-green-400 transition-all duration-300",
                      balanceAnimating && "animate-bounce"
                    )} />
                    {balanceAnimating && (
                      <Sparkles className="absolute -top-1 -right-1 w-2 h-2 sm:w-2.5 sm:h-2.5 text-yellow-400 animate-spin" />
                    )}
                  </div>
                  <div className="flex flex-col">
                    <span className="hidden md:block text-[9px] sm:text-[10px] uppercase text-gray-400 font-medium tracking-wide">Available</span>
                    <div className="flex items-center space-x-0.5 sm:space-x-1">
                      <span className={cn(
                        "text-xs sm:text-base md:text-lg font-black bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent transition-all duration-300",
                        balanceAnimating && "scale-110"
                      )}>
                        {availableBalance.toFixed(2)}
                      </span>
                      <span className="text-[9px] sm:text-[10px] md:text-xs text-gray-400 font-semibold">C</span>
                    </div>
                  </div>
                  <TrendingUp className="hidden md:block w-4 h-4 text-emerald-400 animate-pulse" />
                </div>

                {/* Premium Profile Dropdown */}
                <DropdownMenu open={isProfileMenuOpen} onOpenChange={setIsProfileMenuOpen}>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      className="relative h-auto p-0 hover:bg-transparent group"
                    >
                      <div className="flex items-center space-x-1 sm:space-x-2 px-2 py-1.5 sm:px-3 sm:py-2 rounded-lg sm:rounded-xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 hover:border-green-500/40 transition-all duration-300">
                        <div className="relative">
                          <Avatar className="h-7 w-7 sm:h-9 sm:w-9 ring-1 sm:ring-2 ring-green-400/30 group-hover:ring-green-400/60 transition-all duration-300">
                            <AvatarFallback className="bg-gradient-to-br from-green-400 to-emerald-500 text-white font-black text-xs sm:text-sm">
                          {user?.firstName?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                          <div className="absolute -bottom-0.5 -right-0.5 w-2 h-2 sm:w-3 sm:h-3 bg-green-400 rounded-full border-2 border-[#0a0f1a] animate-pulse"></div>
                        </div>
                        <ChevronDown className="hidden sm:block w-4 h-4 text-gray-400 group-hover:text-green-400 transition-colors duration-300" />
                      </div>
                    </Button>
                  </DropdownMenuTrigger>
                  
                  <DropdownMenuContent
                    className="w-72 bg-[#0f1419]/95 backdrop-blur-xl border-green-500/30 shadow-2xl shadow-green-500/10 rounded-2xl p-2"
                    align="end"
                    forceMount
                  >
                    {/* User Info Header */}
                    <div className="relative p-4 mb-2 rounded-xl bg-gradient-to-br from-green-500/10 to-emerald-500/10 border border-green-500/20">
                      {/* Background pattern */}
                      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-5 rounded-xl"></div>
                      
                      <div className="relative flex items-start gap-3">
                        <Avatar className="h-12 w-12 ring-2 ring-green-400/40 shadow-lg">
                          <AvatarFallback className="bg-gradient-to-br from-green-400 to-emerald-500 text-white font-black text-lg">
                          {user?.firstName?.charAt(0)?.toUpperCase() || 'U'}
                        </AvatarFallback>
                      </Avatar>
                        <div className="flex-1 space-y-1">
                          <p className="font-bold text-white text-base">
                          {user?.firstName} {user?.lastName}
                        </p>
                          <p className="text-xs text-gray-400 truncate">
                          {user?.email}
                        </p>
                          <div className="flex items-center space-x-2 mt-2 px-3 py-1.5 rounded-lg bg-green-500/10 border border-green-500/20">
                            <Wallet className="w-3.5 h-3.5 text-green-400" />
                            <span className="text-sm font-black bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                              {availableBalance.toFixed(2)}
                            </span>
                            <span className="text-xs text-gray-400 font-medium">Coins</span>
                          </div>
                          {lockedBalance > 0 && lockedBalance < 999999 && (
                            <div className="flex items-center justify-between mt-1 px-2 py-1 rounded bg-yellow-900/20 border border-yellow-600/30">
                              <span className="text-xs text-yellow-400">Locked:</span>
                              <span className="text-xs text-yellow-400 font-semibold">{lockedBalance.toFixed(2)} coins</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Menu Items */}
                    <div className="space-y-1">
                      <DropdownMenuItem className="rounded-lg text-gray-300 hover:text-white hover:bg-green-500/10 cursor-pointer transition-all duration-200 py-2.5 px-3" onClick={() => setIsProfileMenuOpen(false)}>
                        <Link href="/account" className="flex items-center w-full">
                          <User className="mr-3 h-4 w-4 text-green-400" />
                          <span className="font-medium text-sm">My Profile</span>
                        </Link>
                      </DropdownMenuItem>
                      
                      <DropdownMenuItem className="rounded-lg text-gray-300 hover:text-white hover:bg-green-500/10 cursor-pointer transition-all duration-200 py-2.5 px-3" onClick={() => setIsProfileMenuOpen(false)}>
                        <Link href="/bank" className="flex items-center w-full">
                          <Wallet className="mr-3 h-4 w-4 text-green-400" />
                          <span className="font-medium text-sm">Wallet & Bank</span>
                        </Link>
                      </DropdownMenuItem>
                      
                      <DropdownMenuItem className="rounded-lg text-gray-300 hover:text-white hover:bg-green-500/10 cursor-pointer transition-all duration-200 py-2.5 px-3" onClick={() => setIsProfileMenuOpen(false)}>
                        <Link href="/messages" className="flex items-center justify-between w-full">
                          <div className="flex items-center">
                            <MessageSquare className="mr-3 h-4 w-4 text-green-400" />
                            <span className="font-medium text-sm">Messages</span>
                          </div>
                          {unreadMessageCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-[10px] font-bold text-white bg-red-500 rounded-full animate-pulse">
                              {unreadMessageCount > 99 ? '99+' : unreadMessageCount}
                            </span>
                          )}
                        </Link>
                      </DropdownMenuItem>
                    </div>

                    {/* Mobile Navigation Links - Only visible on mobile */}
                    <div className="lg:hidden mt-2 pt-2 border-t border-green-500/20 space-y-1">
                      <DropdownMenuItem className="rounded-lg text-gray-300 hover:text-white hover:bg-green-500/10 cursor-pointer transition-all duration-200 py-2.5 px-3" onClick={() => setIsProfileMenuOpen(false)}>
                        <Link href="/my-bets" className="flex items-center w-full">
                          <Target className="mr-3 h-4 w-4 text-green-400" />
                          <span className="font-medium text-sm">My Bets</span>
                        </Link>
                      </DropdownMenuItem>
                    </div>

                    {/* Logout Button */}
                    <div className="mt-2 pt-2 border-t border-green-500/20">
                      <DropdownMenuItem
                        className="rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer transition-all duration-200 py-2.5 px-3"
                        onClick={logout}
                      >
                        <LogOut className="mr-3 h-4 w-4" />
                        <span className="font-semibold text-sm">Sign Out</span>
                      </DropdownMenuItem>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                {/* Login Button */}
                <Link
                  href="/login"
                  className="hidden sm:block px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg text-xs sm:text-sm font-semibold text-gray-300 hover:text-white transition-all duration-300 hover:bg-white/5"
                >
                  Login
                </Link>
                
                {/* Premium Join Button */}
                <Button
                  asChild
                  className="relative overflow-hidden group px-3 py-1.5 sm:px-6 sm:py-2.5 rounded-lg sm:rounded-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-bold shadow-lg shadow-green-500/30 hover:shadow-xl hover:shadow-green-500/50 transition-all duration-300 border-0 text-xs sm:text-sm"
                >
                  <Link href="/register" className="relative z-10 flex items-center space-x-1 sm:space-x-2">
                    <Sparkles className="w-3 h-3 sm:w-4 sm:h-4 animate-pulse" />
                    <span>Join</span>
                  </Link>
                </Button>
              </>
            )}

            {/* Mobile Menu Button with Animated Icons - Only show for non-authenticated users */}
            {!isAuthenticated && (
              <div className="lg:hidden">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="relative p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-green-500/10 transition-all duration-300"
                >
                  <div className="relative w-5 h-5">
                    <Menu 
                      className={cn(
                        "absolute inset-0 h-5 w-5 transition-all duration-300 ease-in-out",
                        isMobileMenuOpen 
                          ? "rotate-90 opacity-0 scale-0" 
                          : "rotate-0 opacity-100 scale-100"
                      )} 
                    />
                    <X 
                      className={cn(
                        "absolute inset-0 h-5 w-5 transition-all duration-300 ease-in-out",
                        isMobileMenuOpen 
                          ? "rotate-0 opacity-100 scale-100" 
                          : "-rotate-90 opacity-0 scale-0"
                      )} 
                    />
                  </div>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Premium Mobile Navigation Menu - Only show for non-authenticated users */}
        {!isAuthenticated && (
          <div className={cn(
            "lg:hidden absolute left-0 right-0 top-full border-t border-green-500/20 backdrop-blur-xl bg-[#0a0f1a]/98 shadow-2xl max-h-[calc(100vh-4rem)] overflow-y-auto",
            "transition-all duration-300 ease-in-out transform origin-top",
            isMobileMenuOpen 
              ? "opacity-100 scale-y-100 translate-y-0" 
              : "opacity-0 scale-y-0 -translate-y-2 pointer-events-none"
          )}>
            <div className={cn(
              "px-3 py-3 space-y-2 transition-all duration-300 delay-75",
              isMobileMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-4"
            )}>
              {/* Mobile Auth Buttons for non-authenticated users */}
              <div className="space-y-2">
                <Link
                  href="/login"
                  className="flex items-center justify-center px-3 py-2.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/5 transition-all duration-300 font-semibold text-sm"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="flex items-center justify-center space-x-1.5 px-3 py-2.5 rounded-lg bg-gradient-to-r from-green-500 to-emerald-500 text-white font-bold shadow-lg transition-all duration-300 text-sm"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Join Now</span>
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
