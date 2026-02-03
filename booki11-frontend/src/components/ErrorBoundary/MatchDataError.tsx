import React from 'react';

/**
 * Error types for match data loading failures
 */
export type MatchDataErrorType = 
  | 'DATA_SYNC_IN_PROGRESS'
  | 'SERVICE_ERROR'
  | 'NETWORK_ERROR'
  | 'MATCH_NOT_FOUND'
  | 'INVALID_MATCH_ID';

/**
 * Props interface for MatchDataError component
 */
interface MatchDataErrorProps {
  error: string;
  onRetry: () => void;
}

/**
 * Error message configuration with titles and descriptions
 */
interface ErrorConfig {
  title: string;
  description: string;
  icon: 'sync' | 'server' | 'network' | 'notfound';
}

/**
 * Professional error display component for match data loading failures
 * Features different error types with appropriate messaging and retry functionality
 */
export const MatchDataError = ({ error, onRetry }: MatchDataErrorProps) => {
  /**
   * Map of error codes to user-friendly messages
   * Each error has a title, description, and icon type
   */
  const errorConfigs: Record<string, ErrorConfig> = {
    DATA_SYNC_IN_PROGRESS: {
      title: 'Match Data Syncing',
      description: 'We are currently updating the latest match information. This usually takes a few seconds. Please try again shortly.',
      icon: 'sync'
    },
    SERVICE_ERROR: {
      title: 'Service Temporarily Unavailable',
      description: 'We are experiencing technical difficulties loading match information. Our team has been notified and is working to resolve this.',
      icon: 'server'
    },
    NETWORK_ERROR: {
      title: 'Connection Problem',
      description: 'Unable to connect to our servers. Please check your internet connection and try again.',
      icon: 'network'
    },
    MATCH_NOT_FOUND: {
      title: 'Match Not Found',
      description: 'The requested match could not be found. It may have been removed or the link is incorrect.',
      icon: 'notfound'
    },
    INVALID_MATCH_ID: {
      title: 'Invalid Match',
      description: 'The match identifier is invalid. Please check the URL and try again.',
      icon: 'notfound'
    }
  };

  // Get error configuration or use default
  const config = errorConfigs[error] || {
    title: 'Something Went Wrong',
    description: 'An unexpected error occurred while loading match data. Please try again.',
    icon: 'server' as const
  };

  /**
   * Renders appropriate icon based on error type
   */
  const renderIcon = () => {
    const iconClasses = "w-8 h-8";
    
    switch (config.icon) {
      case 'sync':
        return (
          <svg className={`${iconClasses} text-yellow-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        );
      case 'network':
        return (
          <svg className={`${iconClasses} text-orange-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071c3.904-3.905 10.236-3.905 14.141 0M1.394 9.393c5.857-5.857 15.355-5.857 21.213 0" />
          </svg>
        );
      case 'notfound':
        return (
          <svg className={`${iconClasses} text-blue-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        );
      default:
        return (
          <svg className={`${iconClasses} text-red-500`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
    }
  };

  return (
    <div className="bg-gray-800 rounded-lg shadow-xl p-8 border border-gray-700">
      <div className="text-center">
        {/* Error Icon */}
        <div className="mx-auto w-16 h-16 bg-gray-700/50 rounded-full flex items-center justify-center mb-4">
          {renderIcon()}
        </div>

        {/* Error Title */}
        <h3 className="text-white text-xl font-bold mb-3">
          {config.title}
        </h3>

        {/* Error Description */}
        <p className="text-gray-400 mb-6 leading-relaxed max-w-md mx-auto">
          {config.description}
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button 
            onClick={onRetry} 
            className="bg-green-600 hover:bg-green-700 text-white font-medium px-6 py-3 rounded-lg transition-colors duration-200 shadow-lg shadow-green-900/50 flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Try Again
          </button>
          
          <button 
            onClick={() => window.location.href = '/'}
            className="bg-gray-700 hover:bg-gray-600 text-white font-medium px-6 py-3 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Go to Home
          </button>
        </div>

        {/* Help Text */}
        <p className="text-gray-500 text-sm mt-6">
          Need help? Contact our support team
        </p>
      </div>
    </div>
  );
};
