'use client';

import { FC } from 'react';
import { cn } from '@/lib/utils';

/**
 * LoadingIndicator Props Interface
 * @property size - Size variant of the loader (sm, md, lg)
 * @property message - Optional loading message to display
 * @property className - Additional CSS classes for customization
 * @property showText - Whether to show loading text animation
 */
interface LoadingIndicatorProps {
  size?: 'sm' | 'md' | 'lg';
  message?: string;
  className?: string;
  showText?: boolean;
}

/**
 * Professional Loading Indicator Component
 * Features:
 * - Multiple animation layers for visual depth
 * - Configurable sizes (sm, md, lg)
 * - Optional loading message
 * - Brand-aligned green color scheme
 * - Smooth animations with hardware acceleration
 * 
 * @example
 * // Basic usage
 * <LoadingIndicator />
 * 
 * @example
 * // With custom size and message
 * <LoadingIndicator size="lg" message="Loading matches..." showText />
 */
const LoadingIndicator: FC<LoadingIndicatorProps> = ({ 
  size = 'md', 
  message,
  className,
  showText = false
}) => {
  /**
   * Size configurations for the loading spinner
   * Each size has specific dimensions for outer ring, inner ring, and center dot
   */
  const sizeConfig = {
    sm: {
      outer: 'w-8 h-8 border-2',
      inner: 'w-6 h-6 border-2',
      dot: 'w-2 h-2',
      text: 'text-xs',
    },
    md: {
      outer: 'w-12 h-12 border-3',
      inner: 'w-8 h-8 border-2',
      dot: 'w-3 h-3',
      text: 'text-sm',
    },
    lg: {
      outer: 'w-16 h-16 border-4',
      inner: 'w-12 h-12 border-3',
      dot: 'w-4 h-4',
      text: 'text-base',
    },
  };

  const config = sizeConfig[size];

  return (
    <div 
      role="status" 
      className={cn(
        'flex flex-col items-center justify-center gap-3',
        className
      )}
    >
      {/* Multi-layer Spinner */}
      <div className="relative flex items-center justify-center">
        {/* Outer spinning ring with green accent */}
        <div 
          className={cn(
            config.outer,
            'border-gray-600/30 border-t-green-500 rounded-full animate-spin'
          )}
          style={{
            animationDuration: '1s',
          }}
        />
        
        {/* Inner spinning ring (reverse direction) with emerald accent */}
        <div 
          className={cn(
            config.inner,
            'absolute border-gray-700/20 border-t-emerald-400 rounded-full animate-spin'
          )}
          style={{
            animationDuration: '0.8s',
            animationDirection: 'reverse',
          }}
        />
        
        {/* Center pulsing dot for visual focus */}
        <div 
          className={cn(
            config.dot,
            'absolute bg-gradient-to-r from-green-400 to-emerald-400 rounded-full animate-pulse shadow-lg shadow-green-400/50'
          )}
        />
      </div>

      {/* Optional Loading Message */}
      {message && (
        <p className={cn(
          config.text,
          'text-gray-300 font-medium animate-pulse'
        )}>
          {message}
        </p>
      )}

      {/* Optional Loading Text with Bouncing Dots */}
      {showText && !message && (
        <div className="flex items-center space-x-1 text-gray-400">
          <span className={config.text}>Loading</span>
          <div className="flex space-x-1">
            {/* Animated dots with staggered delays */}
            <div 
              className="w-1 h-1 bg-green-400 rounded-full animate-bounce" 
              style={{ animationDelay: '0ms' }}
            />
            <div 
              className="w-1 h-1 bg-green-400 rounded-full animate-bounce" 
              style={{ animationDelay: '150ms' }}
            />
            <div 
              className="w-1 h-1 bg-green-400 rounded-full animate-bounce" 
              style={{ animationDelay: '300ms' }}
            />
          </div>
        </div>
      )}

      {/* Screen reader text for accessibility */}
      <span className="sr-only">
        {message || 'Loading, please wait...'}
      </span>
    </div>
  );
};

export default LoadingIndicator;