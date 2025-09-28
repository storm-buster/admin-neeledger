/**
 * Error Notification Component
 * 
 * This component displays error notifications with user-friendly messages
 * and actionable suggestions for resolving issues.
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, X, RefreshCw, Info, AlertCircle } from 'lucide-react';
import { getUserFriendlyErrorMessage, isRecoverableError } from '../../lib/supabase/errorMessages';

interface ErrorNotificationProps {
  error: any;
  onDismiss?: () => void;
  onRetry?: () => void;
  autoHide?: boolean;
  autoHideDelay?: number;
  className?: string;
}

export default function ErrorNotification({
  error,
  onDismiss,
  onRetry,
  autoHide = false,
  autoHideDelay = 5000,
  className = ''
}: ErrorNotificationProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);

  const friendlyError = getUserFriendlyErrorMessage(error);
  const canRetry = isRecoverableError(error) && onRetry;

  // Auto-hide functionality
  useEffect(() => {
    if (autoHide && friendlyError.severity !== 'error') {
      const timer = setTimeout(() => {
        setIsVisible(false);
        onDismiss?.();
      }, autoHideDelay);

      return () => clearTimeout(timer);
    }
  }, [autoHide, autoHideDelay, friendlyError.severity, onDismiss]);

  const handleRetry = async () => {
    if (!onRetry) return;
    
    setIsRetrying(true);
    try {
      await onRetry();
      setIsVisible(false);
      onDismiss?.();
    } catch (retryError) {
      console.error('Retry failed:', retryError);
    } finally {
      setIsRetrying(false);
    }
  };

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  const getIcon = () => {
    switch (friendlyError.severity) {
      case 'info':
        return <Info className="w-5 h-5 text-blue-500" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5 text-yellow-500" />;
      case 'error':
      default:
        return <AlertCircle className="w-5 h-5 text-red-500" />;
    }
  };

  const getBackgroundColor = () => {
    switch (friendlyError.severity) {
      case 'info':
        return 'bg-blue-50 border-blue-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'error':
      default:
        return 'bg-red-50 border-red-200';
    }
  };

  const getTextColor = () => {
    switch (friendlyError.severity) {
      case 'info':
        return 'text-blue-800';
      case 'warning':
        return 'text-yellow-800';
      case 'error':
      default:
        return 'text-red-800';
    }
  };

  return (
    <div className={`rounded-lg border p-4 ${getBackgroundColor()} ${className}`}>
      <div className="flex items-start">
        <div className="flex-shrink-0">
          {getIcon()}
        </div>
        
        <div className="ml-3 flex-1">
          <h3 className={`text-sm font-medium ${getTextColor()}`}>
            {friendlyError.title}
          </h3>
          
          <p className={`mt-1 text-sm ${getTextColor()}`}>
            {friendlyError.message}
          </p>

          {friendlyError.suggestions.length > 0 && (
            <div className="mt-3">
              <p className={`text-xs font-medium ${getTextColor()}`}>
                Try these solutions:
              </p>
              <ul className={`mt-1 text-xs ${getTextColor()} space-y-1`}>
                {friendlyError.suggestions.map((suggestion, index) => (
                  <li key={index} className="flex items-start">
                    <span className="mr-2">•</span>
                    <span>{suggestion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Development details */}
          {process.env.NODE_ENV === 'development' && error?.message && (
            <details className="mt-3">
              <summary className={`text-xs ${getTextColor()} cursor-pointer font-medium`}>
                Technical Details
              </summary>
              <pre className={`mt-1 text-xs ${getTextColor()} font-mono bg-white/50 p-2 rounded overflow-x-auto`}>
                {error.message}
                {error.stack && `\n\nStack:\n${error.stack}`}
              </pre>
            </details>
          )}
        </div>

        <div className="ml-4 flex-shrink-0 flex space-x-2">
          {canRetry && (
            <button
              onClick={handleRetry}
              disabled={isRetrying}
              className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded border ${
                friendlyError.severity === 'error' 
                  ? 'border-red-300 text-red-700 hover:bg-red-100' 
                  : friendlyError.severity === 'warning'
                  ? 'border-yellow-300 text-yellow-700 hover:bg-yellow-100'
                  : 'border-blue-300 text-blue-700 hover:bg-blue-100'
              } disabled:opacity-50 transition-colors`}
            >
              {isRetrying ? (
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
              ) : (
                <RefreshCw className="w-3 h-3 mr-1" />
              )}
              {isRetrying ? 'Retrying...' : 'Retry'}
            </button>
          )}
          
          <button
            onClick={handleDismiss}
            className={`inline-flex items-center p-1 rounded hover:bg-white/50 transition-colors ${getTextColor()}`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Toast-style error notification
 */
export function ErrorToast({
  error,
  onDismiss,
  position = 'top-right'
}: {
  error: any;
  onDismiss?: () => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left';
}) {
  const [isVisible, setIsVisible] = useState(true);
  const friendlyError = getUserFriendlyErrorMessage(error);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
      onDismiss?.();
    }, 5000);

    return () => clearTimeout(timer);
  }, [onDismiss]);

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  const positionClasses = {
    'top-right': 'top-4 right-4',
    'top-left': 'top-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'bottom-left': 'bottom-4 left-4'
  };

  return (
    <div className={`fixed ${positionClasses[position]} z-50 max-w-sm w-full`}>
      <div className={`rounded-lg border p-4 shadow-lg ${
        friendlyError.severity === 'error' ? 'bg-red-50 border-red-200' :
        friendlyError.severity === 'warning' ? 'bg-yellow-50 border-yellow-200' :
        'bg-blue-50 border-blue-200'
      }`}>
        <div className="flex items-start">
          <div className="flex-shrink-0">
            {friendlyError.severity === 'error' ? (
              <AlertCircle className="w-5 h-5 text-red-500" />
            ) : friendlyError.severity === 'warning' ? (
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
            ) : (
              <Info className="w-5 h-5 text-blue-500" />
            )}
          </div>
          
          <div className="ml-3 flex-1">
            <p className={`text-sm font-medium ${
              friendlyError.severity === 'error' ? 'text-red-800' :
              friendlyError.severity === 'warning' ? 'text-yellow-800' :
              'text-blue-800'
            }`}>
              {friendlyError.title}
            </p>
            <p className={`mt-1 text-xs ${
              friendlyError.severity === 'error' ? 'text-red-700' :
              friendlyError.severity === 'warning' ? 'text-yellow-700' :
              'text-blue-700'
            }`}>
              {friendlyError.message}
            </p>
          </div>

          <button
            onClick={handleDismiss}
            className={`ml-2 inline-flex items-center p-1 rounded hover:bg-white/50 transition-colors ${
              friendlyError.severity === 'error' ? 'text-red-500' :
              friendlyError.severity === 'warning' ? 'text-yellow-500' :
              'text-blue-500'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}