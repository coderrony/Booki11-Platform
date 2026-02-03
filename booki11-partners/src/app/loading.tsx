'use client';

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Background Overlay */}
      <div 
        className="absolute inset-0 backdrop-blur-sm"
        style={{
          background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 25%, #334155 50%, #1e293b 75%, #0f172a 100%)',
        }}
      />
      
      {/* Loading Content */}
      <div className="relative z-10 flex flex-col items-center space-y-6">
        {/* Brand Logo */}
        <div className="relative">
          <div className="w-20 h-20 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full flex items-center justify-center shadow-2xl">
            <span className="text-white font-bold text-3xl">B</span>
          </div>
          {/* Pulsing Ring Animation */}
          <div className="absolute inset-0 rounded-full border-4 border-blue-400/30 animate-ping"></div>
          <div className="absolute inset-0 rounded-full border-2 border-blue-400/50 animate-pulse"></div>
        </div>
        
        {/* Brand Name */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold text-white tracking-wide">
            Booki11 Partners
          </h1>
          <p className="text-gray-300 text-sm">
            Loading your dashboard...
          </p>
        </div>
        
        {/* Modern Loading Spinner */}
        <div className="relative">
          {/* Outer ring */}
          <div className="w-16 h-16 border-4 border-gray-600 border-t-blue-400 rounded-full animate-spin"></div>
          {/* Inner ring */}
          <div className="absolute inset-2 w-12 h-12 border-4 border-gray-700 border-t-purple-400 rounded-full animate-spin animate-reverse"></div>
          {/* Center dot */}
          <div className="absolute inset-6 w-4 h-4 bg-gradient-to-r from-blue-400 to-purple-400 rounded-full animate-pulse"></div>
        </div>
        
        {/* Loading Progress Bar */}
        <div className="w-64 h-1 bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full animate-loading-bar"></div>
        </div>
        
        {/* Loading Text Animation */}
        <div className="flex items-center space-x-1 text-gray-400">
          <span className="text-sm">Loading</span>
          <div className="flex space-x-1">
            <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
            <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
            <div className="w-1 h-1 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
          </div>
        </div>
      </div>
      
      {/* Custom CSS for additional animations */}
      <style jsx>{`
        @keyframes loading-bar {
          0% {
            transform: translateX(-100%);
          }
          50% {
            transform: translateX(0%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        
        @keyframes reverse {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }
        
        .animate-loading-bar {
          animation: loading-bar 2s ease-in-out infinite;
        }
        
        .animate-reverse {
          animation: reverse 2s linear infinite;
        }
        
        /* Floating particles effect */
        .floating-particles::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background-image: 
            radial-gradient(2px 2px at 20px 30px, rgba(96, 165, 250, 0.3), transparent),
            radial-gradient(2px 2px at 40px 70px, rgba(168, 85, 247, 0.3), transparent),
            radial-gradient(1px 1px at 90px 40px, rgba(96, 165, 250, 0.4), transparent),
            radial-gradient(1px 1px at 130px 80px, rgba(168, 85, 247, 0.4), transparent);
          background-repeat: repeat;
          background-size: 150px 150px;
          animation: float 20s linear infinite;
          pointer-events: none;
        }
        
        @keyframes float {
          0% { transform: translate(0, 0); }
          100% { transform: translate(-150px, -150px); }
        }
      `}</style>
      
      {/* Floating Particles Background */}
      <div className="absolute inset-0 floating-particles opacity-30"></div>
    </div>
  );
}
