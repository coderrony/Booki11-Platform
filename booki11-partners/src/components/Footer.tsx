'use client';

import Link from 'next/link';
import { Mail, Send } from 'lucide-react';

/**
 * Simple and Clean Footer Component
 * Minimal design with essential contact information only
 */
export default function Footer() {
  return (
    <footer className="relative bg-gradient-to-b from-gray-900 via-black to-gray-900 border-t border-yellow-500/20">
      {/* Top decorative line */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-yellow-500/50 to-transparent"></div>
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        
        {/* Main Content */}
        <div className="flex flex-col items-center text-center space-y-8 max-w-2xl mx-auto">
          
          {/* Logo */}
          <Link href="/" className="inline-flex items-center space-x-3 group cursor-pointer">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-xl blur-lg opacity-60 group-hover:opacity-100 transition-all duration-300"></div>
              <div className="relative w-14 h-14 bg-gradient-to-br from-yellow-500 via-orange-500 to-yellow-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-2xl">B</span>
              </div>
            </div>
            <div className="text-left">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-orange-400 text-3xl font-black">
                Booki11
              </span>
              <p className="text-xs text-yellow-500/80 font-semibold tracking-wider">PARTNERS</p>
            </div>
          </Link>

          {/* Contact Information */}
          <div className="flex flex-col sm:flex-row items-center gap-6">
            
            {/* Email */}
            <a 
              href="mailto:support@booki11partners.com"
              className="flex items-center gap-3 bg-gray-800/50 hover:bg-gray-800 backdrop-blur-sm px-6 py-3 rounded-xl border border-gray-700 hover:border-yellow-500/50 transition-all duration-300 group cursor-pointer"
            >
              <div className="p-2 bg-yellow-500/10 rounded-lg group-hover:bg-yellow-500/20 transition-colors">
                <Mail className="w-5 h-5 text-yellow-400" />
              </div>
              <div className="text-left">
                <p className="text-xs text-gray-500">Email</p>
                <p className="text-sm text-gray-300 group-hover:text-yellow-400 transition-colors">
                  support@booki11partners.com
                </p>
              </div>
            </a>

            {/* Telegram */}
            <a 
              href="https://t.me/booki11partners"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 bg-gray-800/50 hover:bg-gray-800 backdrop-blur-sm px-6 py-3 rounded-xl border border-gray-700 hover:border-blue-500/50 transition-all duration-300 group cursor-pointer"
            >
              <div className="p-2 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors">
                <Send className="w-5 h-5 text-blue-400" />
              </div>
              <div className="text-left">
                <p className="text-xs text-gray-500">Telegram</p>
                <p className="text-sm text-gray-300 group-hover:text-blue-400 transition-colors">
                  @booki11partners
                </p>
              </div>
            </a>
          </div>

          {/* Quick Links */}
          <div className="flex flex-wrap justify-center gap-6 text-sm">
            <Link href="/about-us" className="text-gray-400 hover:text-yellow-400 transition-colors cursor-pointer">
              About Us
            </Link>
            <Link href="/sign-up" className="text-gray-400 hover:text-yellow-400 transition-colors cursor-pointer">
              Become a Partner
            </Link>
            <Link href="/contact-us" className="text-gray-400 hover:text-yellow-400 transition-colors cursor-pointer">
              Contact
            </Link>
            <Link href="/privacy-policy" className="text-gray-400 hover:text-yellow-400 transition-colors cursor-pointer">
              Privacy Policy
            </Link>
            <Link href="/terms-and-conditions" className="text-gray-400 hover:text-yellow-400 transition-colors cursor-pointer">
              Terms & Conditions
            </Link>
          </div>

          {/* Divider */}
          <div className="w-full h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent"></div>

          {/* Copyright & Age Restriction */}
          <div className="flex flex-col sm:flex-row items-center justify-between w-full gap-4">
            <p className="text-gray-500 text-sm">
              © {new Date().getFullYear()} <span className="text-yellow-400 font-semibold">Booki11 Partners</span>. All rights reserved.
            </p>
            
            <div className="flex items-center gap-3">
              <div className="bg-red-500/10 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-red-500/30">
                <span className="text-red-400 font-bold">18+</span>
              </div>
              <p className="text-gray-500 text-xs">Gamble Responsibly</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom decorative line */}
      <div className="h-0.5 bg-gradient-to-r from-transparent via-yellow-500/30 to-transparent"></div>
    </footer>
  );
}

