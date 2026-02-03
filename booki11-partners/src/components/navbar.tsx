'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Menu, X, Sparkles, TrendingUp, Shield } from "lucide-react";
import useMySession from '@/hooks/useSession';

/**
 * Professional Navbar Component for Betting Application
 * 
 * Features:
 * - Glass morphism design with premium gradient effects
 * - Animated logo with glow effects
 * - Eye-catching CTAs with hover animations
 * - Smooth mobile menu with slide-in animation
 * - Professional color scheme (gold/yellow for betting theme)
 * - Floating scroll effects
 * - Modern badges and indicators
 */
export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const session = useMySession();
  const pathname = usePathname();

  /**
   * Auto-close mobile menu on route change
   */
  useEffect(() => {
    setIsMenuOpen(false);
  }, [pathname]);

  /**
   * Handle navbar background change on scroll
   * Creates floating effect when user scrolls down
   */
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <nav 
      className={`w-full py-3 px-4 md:px-6 fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled 
          ? 'bg-gradient-to-r from-gray-900/95 via-black/95 to-gray-900/95 backdrop-blur-xl shadow-2xl shadow-yellow-500/10 border-b border-yellow-500/20' 
          : 'bg-gradient-to-r from-black/40 via-gray-900/40 to-black/40 backdrop-blur-md border-b border-white/10'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Logo Section - Premium Design */}
        <Link href="/" className="flex items-center space-x-3 group cursor-pointer">
          <div className="relative">
            {/* Animated glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-500 rounded-xl blur-lg opacity-60 group-hover:opacity-100 transition-all duration-300 animate-pulse"></div>
            
            {/* Logo container */}
            <div className="relative w-11 h-11 bg-gradient-to-br from-yellow-500 via-orange-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-300">
              <span className="text-white font-black text-2xl drop-shadow-lg">B</span>
              <Sparkles className="absolute -top-1 -right-1 w-4 h-4 text-yellow-300 animate-pulse" />
            </div>
          </div>
          
          {/* Brand name with gradient */}
          <div className="flex flex-col">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 via-orange-400 to-yellow-500 text-xl md:text-2xl font-black tracking-tight group-hover:from-yellow-300 group-hover:to-orange-400 transition-all duration-300">
              Booki11
            </span>
            <span className="text-xs text-yellow-500/80 font-semibold tracking-wider">PARTNERS</span>
          </div>
          
          {/* Live indicator badge */}
          <div className="hidden md:flex items-center gap-1.5 bg-green-500/20 backdrop-blur-sm px-3 py-1 rounded-full border border-green-500/30">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
            </span>
            <span className="text-green-400 text-xs font-bold">LIVE</span>
          </div>
        </Link>
        
        {/* Desktop Navigation Links - Premium Style */}
        <div className="hidden lg:flex items-center space-x-1">
          <a 
            href="#benefits" 
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('benefits')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="group relative px-4 py-2 text-gray-300 hover:text-yellow-400 transition-all duration-300 cursor-pointer"
          >
            <span className="relative z-10 font-semibold flex items-center gap-1">
              Benefits
              <TrendingUp className="w-4 h-4 text-green-400" />
            </span>
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/0 via-yellow-500/10 to-yellow-500/0 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-yellow-500 to-orange-500 group-hover:w-full transition-all duration-300"></div>
          </a>
          
          <a 
            href="#faq" 
            onClick={(e) => {
              e.preventDefault();
              document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
            className="group relative px-4 py-2 text-gray-300 hover:text-yellow-400 transition-all duration-300 cursor-pointer"
          >
            <span className="relative z-10 font-semibold">FAQ</span>
            <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/0 via-yellow-500/10 to-yellow-500/0 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300"></div>
            <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-0 h-0.5 bg-gradient-to-r from-yellow-500 to-orange-500 group-hover:w-full transition-all duration-300"></div>
          </a>
        </div>

        {/* CTA Buttons - Eye-catching Design */}
        <div className="flex items-center space-x-3">
          {!session?.user && (
            <>
              {/* Login Button - Premium Outline Style */}
              <Link href="/sign-in" className="hidden md:block">
                <Button 
                  variant="ghost" 
                  className="relative group px-5 py-2.5 text-gray-200 hover:text-white font-semibold border-2 border-gray-700 hover:border-yellow-500 bg-gray-900/50 hover:bg-gradient-to-r hover:from-yellow-500/20 hover:to-orange-500/20 backdrop-blur-sm transition-all duration-300 cursor-pointer overflow-hidden shadow-lg hover:shadow-yellow-500/30"
                >
                  <span className="relative z-10 flex items-center gap-2 group-hover:scale-105 transition-transform duration-300">
                    <Shield className="w-4 h-4 text-gray-400 group-hover:text-yellow-400 transition-colors duration-300" />
                    Log in
                  </span>
                  {/* Glow effect on hover */}
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    <div className="absolute inset-0 bg-gradient-to-r from-yellow-500/10 via-orange-500/10 to-yellow-500/10"></div>
                  </div>
                  {/* Border glow */}
                  <div className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-sm bg-gradient-to-r from-yellow-500/50 to-orange-500/50 -z-10"></div>
                </Button>
              </Link>
              
              {/* Register Button - Main CTA with premium effects */}
              <Link href="/sign-up">
                <Button className="relative group px-6 py-2.5 bg-gradient-to-r from-yellow-500 via-orange-500 to-yellow-600 hover:from-yellow-400 hover:via-orange-400 hover:to-yellow-500 text-black font-bold shadow-lg shadow-yellow-500/50 hover:shadow-yellow-500/70 hover:shadow-2xl transition-all duration-300 cursor-pointer transform hover:scale-105 overflow-hidden">
                  <span className="relative z-10 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 animate-pulse" />
                    Register Now
                  </span>
                  {/* Animated shine effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700"></div>
                </Button>
              </Link>
            </>
          )}

          {/* Mobile Menu Button - Enhanced */}
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden text-white hover:text-yellow-400 transition-all duration-300 cursor-pointer relative group"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            <div className="relative w-6 h-6">
              <Menu className={`w-6 h-6 absolute transition-all duration-300 ${
                isMenuOpen ? 'opacity-0 rotate-180 scale-0' : 'opacity-100 rotate-0 scale-100'
              }`} />
              <X className={`w-6 h-6 absolute transition-all duration-300 ${
                isMenuOpen ? 'opacity-100 rotate-0 scale-100' : 'opacity-0 -rotate-180 scale-0'
              }`} />
            </div>
          </Button>
        </div>
      </div>

      {/* Mobile Menu - Premium Slide-in Design */}
      <div className={`lg:hidden overflow-hidden transition-all duration-500 ease-in-out ${
        isMenuOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
      }`}>
        <div className="mt-4 pb-4 border-t border-yellow-500/20 bg-gradient-to-b from-black/50 to-transparent backdrop-blur-lg rounded-b-2xl">
          <div className="flex flex-col space-y-2 pt-4 px-2">
            {/* Mobile Links with Icons */}
            <a 
              href="#benefits" 
              onClick={(e) => {
                e.preventDefault();
                setIsMenuOpen(false);
                setTimeout(() => {
                  document.getElementById('benefits')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              }}
              className="group flex items-center gap-3 text-gray-300 hover:text-yellow-400 transition-all duration-300 transform hover:translate-x-2 px-4 py-3 rounded-lg hover:bg-yellow-500/10 cursor-pointer"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-green-500/20 to-emerald-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <TrendingUp className="w-4 h-4 text-green-400" />
              </div>
              <span className="font-semibold">Benefits</span>
            </a>
            
            <a 
              href="#faq" 
              onClick={(e) => {
                e.preventDefault();
                setIsMenuOpen(false);
                setTimeout(() => {
                  document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              }}
              className="group flex items-center gap-3 text-gray-300 hover:text-yellow-400 transition-all duration-300 transform hover:translate-x-2 px-4 py-3 rounded-lg hover:bg-yellow-500/10 cursor-pointer"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500/20 to-cyan-500/20 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                <Shield className="w-4 h-4 text-blue-400" />
              </div>
              <span className="font-semibold">FAQ</span>
            </a>

                        {/* Mobile CTA Buttons */}
                        {!session?.user && (
                          <div className="flex flex-col gap-2 pt-4 px-2">
                            <Link href="/sign-in" className="w-full" onClick={() => setIsMenuOpen(false)}>
                              <Button 
                                variant="outline" 
                                className="w-full bg-gray-900/50 border-2 border-gray-700 hover:border-yellow-500 text-gray-200 hover:text-white hover:bg-gradient-to-r hover:from-yellow-500/20 hover:to-orange-500/20 font-semibold cursor-pointer transition-all duration-300 shadow-lg hover:shadow-yellow-500/30"
                              >
                                <Shield className="w-4 h-4 mr-2 text-gray-400 hover:text-yellow-400 transition-colors" />
                                Log in
                              </Button>
                            </Link>
                            <Link href="/sign-up" className="w-full" onClick={() => setIsMenuOpen(false)}>
                              <Button className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 hover:from-yellow-400 hover:to-orange-400 text-black font-bold shadow-lg shadow-yellow-500/50 cursor-pointer">
                                <Sparkles className="w-4 h-4 mr-2" />
                                Register Now
                              </Button>
                            </Link>
                          </div>
                        )}
          </div>
        </div>
      </div>
    </nav>
  );
}
