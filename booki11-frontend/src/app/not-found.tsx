'use client';

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Home, ArrowLeft, Search, HelpCircle, Mail } from "lucide-react";

/**
 * 404 Not Found Page
 * Beautiful and interactive error page with helpful suggestions
 */
export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-3 sm:p-4 relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0"
        style={{
          backgroundColor: '#131B2B',
        }}
      />
      
      {/* Floating Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-40 sm:w-64 h-40 sm:h-64 bg-green-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-64 sm:w-96 h-64 sm:h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-48 sm:w-80 h-48 sm:h-80 bg-teal-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 w-full max-w-4xl mx-auto text-center px-2 sm:px-4">
        {/* 404 Number */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-7xl sm:text-9xl md:text-[12rem] font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 via-emerald-400 to-green-600 leading-none tracking-tight">
            404
          </h1>
          <div className="relative -mt-4 sm:-mt-8">
            <div className="absolute inset-0 bg-gradient-to-r from-green-400/20 to-emerald-400/20 blur-2xl"></div>
          </div>
        </div>
        
        {/* Brand Logo */}
        <div className="flex justify-center mb-4 sm:mb-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center shadow-2xl ring-2 sm:ring-4 ring-green-400/30">
            <span className="text-white font-bold text-xl sm:text-2xl">B</span>
          </div>
        </div>
        
        {/* Error Message */}
        <div className="space-y-3 sm:space-y-4 mb-8 sm:mb-12 px-2">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 sm:mb-4">
            Oops! Page Not Found
          </h2>
          <p className="text-base sm:text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed px-2">
            The page you&apos;re looking for seems to have vanished into thin air. 
            Don&apos;t worry, it happens to the best of us!
          </p>
          <p className="text-xs sm:text-sm text-gray-400">
            Error Code: 404 | Page Not Found
          </p>
        </div>
        
        {/* Suggestions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 mb-8 sm:mb-12 max-w-3xl mx-auto px-2">
          <div className="bg-white/10 backdrop-blur-md rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20 hover:bg-white/15 transition-all duration-300">
            <Search className="w-6 h-6 sm:w-8 sm:h-8 text-green-400 mx-auto mb-2 sm:mb-3" />
            <h3 className="text-white font-semibold mb-1 sm:mb-2 text-sm sm:text-base">Check the URL</h3>
            <p className="text-gray-300 text-xs sm:text-sm">Make sure the web address is correct</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20 hover:bg-white/15 transition-all duration-300">
            <HelpCircle className="w-6 h-6 sm:w-8 sm:h-8 text-emerald-400 mx-auto mb-2 sm:mb-3" />
            <h3 className="text-white font-semibold mb-1 sm:mb-2 text-sm sm:text-base">Need Help?</h3>
            <p className="text-gray-300 text-xs sm:text-sm">Contact our support team</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-lg sm:rounded-xl p-4 sm:p-6 border border-white/20 hover:bg-white/15 transition-all duration-300 sm:col-span-2 md:col-span-1">
            <Mail className="w-6 h-6 sm:w-8 sm:h-8 text-teal-400 mx-auto mb-2 sm:mb-3" />
            <h3 className="text-white font-semibold mb-1 sm:mb-2 text-sm sm:text-base">Report Issue</h3>
            <p className="text-gray-300 text-xs sm:text-sm">Let us know about broken links</p>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center items-center px-2">
          <Link href="/" className="w-full sm:w-auto">
            <Button className="w-full sm:w-auto bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white font-medium px-6 sm:px-8 py-3 sm:py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl group text-sm sm:text-base">
              <Home className="w-4 h-4 sm:w-5 sm:h-5 mr-2 group-hover:scale-110 transition-transform" />
              Back to Home
            </Button>
          </Link>
          
          <Button 
            variant="outline" 
            onClick={() => window.history.back()}
            className="w-full sm:w-auto bg-white/10 border-white/20 text-white hover:bg-white/20 px-6 sm:px-8 py-3 sm:py-4 rounded-lg transition-all duration-300 group text-sm sm:text-base"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
            Go Back
          </Button>
        </div>
        
        {/* Footer */}
        <div className="mt-10 sm:mt-16 pt-6 sm:pt-8 border-t border-white/10 px-2">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2 text-gray-400 text-xs sm:text-sm">
            <div className="w-5 h-5 sm:w-6 sm:h-6 bg-gradient-to-r from-green-500 to-green-600 rounded-full flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-[10px] sm:text-xs">B</span>
            </div>
            <span className="text-center">© 2024 Booki11 Platform. All rights reserved.</span>
          </div>
        </div>
      </div>
      
      {/* Animated Background Particles - Hidden on very small screens */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none hidden sm:block">
        <div className="absolute top-1/4 left-1/4 animate-float-slow">
          <div className="w-2 h-2 bg-green-400/30 rounded-full"></div>
        </div>
        <div className="absolute top-1/3 right-1/4 animate-float-medium">
          <div className="w-1 h-1 bg-emerald-400/40 rounded-full"></div>
        </div>
        <div className="absolute bottom-1/3 left-1/3 animate-float-fast">
          <div className="w-1.5 h-1.5 bg-teal-400/35 rounded-full"></div>
        </div>
      </div>
      
      {/* Custom CSS */}
      <style jsx>{`
        @keyframes float-slow {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          25% { transform: translateY(-20px) translateX(10px); }
          50% { transform: translateY(-10px) translateX(-5px); }
          75% { transform: translateY(-30px) translateX(15px); }
        }
        
        @keyframes float-medium {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          33% { transform: translateY(-15px) translateX(-10px); }
          66% { transform: translateY(-25px) translateX(5px); }
        }
        
        @keyframes float-fast {
          0%, 100% { transform: translateY(0px) translateX(0px); }
          50% { transform: translateY(-20px) translateX(-15px); }
        }
        
        .animate-float-slow {
          animation: float-slow 6s ease-in-out infinite;
        }
        
        .animate-float-medium {
          animation: float-medium 4s ease-in-out infinite;
        }
        
        .animate-float-fast {
          animation: float-fast 3s ease-in-out infinite;
        }
      `}</style>
    </div>
  );
}