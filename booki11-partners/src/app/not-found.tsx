'use client';

import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Home, ArrowLeft, Search, HelpCircle, Mail } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
      <div 
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
        }}
      />
      
      {/* Floating Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>
      
      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        {/* 404 Number */}
        <div className="mb-8">
          <h1 className="text-9xl md:text-[12rem] font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-purple-400 to-blue-600 leading-none tracking-tight">
            404
          </h1>
          <div className="relative -mt-8">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-400/20 to-purple-400/20 blur-2xl"></div>
          </div>
        </div>
        
        {/* Brand Logo */}
        <div className="flex justify-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center shadow-2xl">
            <span className="text-white font-bold text-2xl">B</span>
          </div>
        </div>
        
        {/* Error Message */}
        <div className="space-y-4 mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Oops! Page Not Found
          </h2>
          <p className="text-lg text-gray-300 max-w-2xl mx-auto leading-relaxed">
            The page you&apos;re looking for seems to have vanished into thin air. 
            Don&apos;t worry, it happens to the best of us!
          </p>
          <p className="text-sm text-gray-400">
            Error Code: 404 | Page Not Found
          </p>
        </div>
        
        {/* Suggestions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12 max-w-3xl mx-auto">
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <Search className="w-8 h-8 text-blue-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Check the URL</h3>
            <p className="text-gray-300 text-sm">Make sure the web address is correct</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <HelpCircle className="w-8 h-8 text-purple-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Need Help?</h3>
            <p className="text-gray-300 text-sm">Contact our support team</p>
          </div>
          
          <div className="bg-white/10 backdrop-blur-md rounded-xl p-6 border border-white/20">
            <Mail className="w-8 h-8 text-indigo-400 mx-auto mb-3" />
            <h3 className="text-white font-semibold mb-2">Report Issue</h3>
            <p className="text-gray-300 text-sm">Let us know about broken links</p>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link href="/">
            <Button className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white font-medium px-8 py-4 rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl group">
              <Home className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
              Back to Dashboard
            </Button>
          </Link>
          
          <Button 
            variant="outline" 
            onClick={() => window.history.back()}
            className="bg-white/10 border-white/20 text-white hover:bg-white/20 px-8 py-4 rounded-lg transition-all duration-300 group"
          >
            <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
            Go Back
          </Button>
        </div>
        
        {/* Footer */}
        <div className="mt-16 pt-8 border-t border-white/10">
          <div className="flex items-center justify-center gap-2 text-gray-400 text-sm">
            <div className="w-6 h-6 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center">
              <span className="text-white font-bold text-xs">B</span>
            </div>
            <span>© 2024 Booki11 Partners. All rights reserved.</span>
          </div>
        </div>
      </div>
      
      {/* Animated Background Particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute animate-float-slow">
          <div className="w-2 h-2 bg-blue-400/30 rounded-full"></div>
        </div>
        <div className="absolute top-1/3 right-1/4 animate-float-medium">
          <div className="w-1 h-1 bg-purple-400/40 rounded-full"></div>
        </div>
        <div className="absolute bottom-1/3 left-1/3 animate-float-fast">
          <div className="w-1.5 h-1.5 bg-indigo-400/35 rounded-full"></div>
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