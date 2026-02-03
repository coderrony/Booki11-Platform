'use client';

import React, { Component, ReactNode } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';
import { ERROR_MESSAGES } from '@/utils/errorMessages';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

/**
 * Production-ready error boundary that never shows technical errors to users
 */
export class ProductionErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    // Log error for debugging (in production, this would go to error tracking service)
    console.error('Error Boundary caught an error:', error);
    
    return {
      hasError: true,
      error
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error details for debugging
    console.error('Error Boundary Error Details:', {
      error: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      timestamp: new Date().toISOString()
    });

    // In production, send this to error tracking service like Sentry
    // Example: Sentry.captureException(error, { contexts: { react: errorInfo } });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: undefined });
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI if provided
      if (this.props.fallback) {
        return this.props.fallback;
      }

      // Default professional error UI
      return (
        <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
          <Card className="w-full max-w-md bg-gray-800 border-gray-700">
            <CardHeader className="text-center">
              <div className="flex justify-center mb-4">
                <AlertTriangle className="h-16 w-16 text-yellow-500" />
              </div>
              <CardTitle className="text-white text-xl">
                কিছু সমস্যা হয়েছে
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-gray-300 text-center">
                {ERROR_MESSAGES.SOMETHING_WENT_WRONG}
              </p>
              
              <div className="flex flex-col space-y-2">
                <Button 
                  onClick={this.handleRetry}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  আবার চেষ্টা করুন
                </Button>
                
                <Button 
                  onClick={this.handleGoHome}
                  variant="outline"
                  className="w-full border-gray-600 text-gray-300 hover:bg-gray-700"
                >
                  <Home className="mr-2 h-4 w-4" />
                  হোম পেজে যান
                </Button>
              </div>

              <div className="text-center text-xs text-gray-500 pt-4 border-t border-gray-700">
                সমস্যা অব্যাহত থাকলে সাপোর্ট টিমের সাথে যোগাযোগ করুন
              </div>
            </CardContent>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Simple error fallback for smaller components
 */
export function SimpleErrorFallback({ 
  retry 
}: { 
  error?: Error; 
  retry?: () => void;
}) {
  return (
    <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 text-center">
      <AlertTriangle className="h-8 w-8 text-yellow-500 mx-auto mb-3" />
      <p className="text-gray-300 mb-4">
        {ERROR_MESSAGES.DATA_LOAD_ERROR}
      </p>
      {retry && (
        <Button 
          onClick={retry}
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
        >
          <RefreshCw className="mr-2 h-3 w-3" />
          আবার চেষ্টা করুন
        </Button>
      )}
    </div>
  );
}
