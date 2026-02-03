'use client';

import React, { Component, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  isHydrationError: boolean;
}

/**
 * Error boundary specifically for handling hydration errors
 * Automatically recovers from hydration mismatches
 */
export class HydrationErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, isHydrationError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Check if this is a hydration error
    const isHydrationError = error.message.includes('hydration') || 
                            error.message.includes('Hydration') ||
                            error.message.includes('server rendered HTML');
    
    return {
      hasError: true,
      isHydrationError
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log hydration errors for debugging
    if (this.state.isHydrationError) {
      // console.warn('Hydration error caught:', error.message);
      // console.warn('This is likely caused by browser extensions or dynamic content.');
      
      // Auto-recover from hydration errors after a short delay
      setTimeout(() => {
        this.setState({ hasError: false, isHydrationError: false });
      }, 100);
    } else {
      console.error('Non-hydration error:', error, errorInfo);
    }
  }

  render() {
    if (this.state.hasError && !this.state.isHydrationError) {
      // Only show error UI for non-hydration errors
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-gray-800 rounded-lg shadow-xl p-8">
            <div className="text-center">
              {/* Error Icon */}
              <div className="mx-auto w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
                <svg 
                  className="w-8 h-8 text-red-500" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
                  />
                </svg>
              </div>

              {/* Error Title */}
              <h2 className="text-white text-2xl font-bold mb-3">
                Something Went Wrong
              </h2>

              {/* Error Description */}
              <p className="text-gray-400 mb-6 leading-relaxed">
                We encountered an unexpected error while loading this page. 
                Please refresh and try again.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button 
                  onClick={() => window.location.reload()}
                  className="bg-green-600 hover:bg-green-700 text-white font-medium px-6 py-3 rounded-lg transition-colors duration-200 shadow-lg shadow-green-900/50"
                >
                  Refresh Page
                </button>
                <button 
                  onClick={() => window.history.back()}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-medium px-6 py-3 rounded-lg transition-colors duration-200"
                >
                  Go Back
                </button>
              </div>

              {/* Help Text */}
              <p className="text-gray-500 text-sm mt-6">
                If the problem persists, please contact support
              </p>
            </div>
          </div>
        </div>
      );
    }

    // For hydration errors, continue rendering normally
    return this.props.children;
  }
}

