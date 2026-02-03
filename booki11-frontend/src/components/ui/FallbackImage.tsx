'use client';

import React, { useState } from 'react';
import Image, { ImageProps } from 'next/image';

interface FallbackImageProps extends Omit<ImageProps, 'onError'> {
  fallback?: string;
  fallbackComponent?: React.ReactNode;
}

/**
 * Image component with fallback support
 * Shows fallback image or component if main image fails to load
 */
export default function FallbackImage({ 
  src, 
  fallback, 
  fallbackComponent, 
  alt,
  ...props 
}: FallbackImageProps) {
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  if (error) {
    if (fallbackComponent) {
      return <>{fallbackComponent}</>;
    }
    
    if (fallback) {
      return (
        <Image
          {...props}
          src={fallback}
          alt={alt}
          onError={() => setError(true)}
          onLoad={() => setLoading(false)}
        />
      );
    }

    // Default fallback - country flag placeholder
    return (
      <div 
        className={`bg-gray-600 flex items-center justify-center text-gray-300 text-xs font-medium ${props.className}`}
        style={{ width: props.width, height: props.height }}
      >
        {alt?.slice(0, 2).toUpperCase() || '??'}
      </div>
    );
  }

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      onError={() => setError(true)}
      onLoad={() => setLoading(false)}
      style={{
        ...props.style,
        opacity: loading ? 0.7 : 1,
        transition: 'opacity 0.2s ease-in-out'
      }}
    />
  );
}
