/**
 * Connection Status Component
 * 
 * This component displays the current Supabase connection status
 * and provides retry functionality when connection issues occur.
 */

import React, { useState } from 'react';
import { Wifi, WifiOff, AlertTriangle, RefreshCw, CheckCircle } from 'lucide-react';
import { useConnectionMonitor, useConnectionHealth } from '../../hooks/useConnectionMonitor';

interface ConnectionStatusProps {
  showDetails?: boolean;
  className?: string;
}

export default function ConnectionStatus({ showDetails = false, className = '' }: ConnectionStatusProps) {
  const { status, isHealthy, isDegraded, isUnhealthy, retryConnection } = useConnectionMonitor();
  const healthSummary = useConnectionHealth();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await retryConnection();
    } finally {
      setIsRetrying(false);
    }
  };

  const getStatusIcon = () => {
    if (isRetrying) {
      return <RefreshCw className="w-4 h-4 animate-spin" />;
    }
    
    if (isHealthy) {
      return <Wifi className="w-4 h-4 text-green-500" />;
    } else if (isDegraded) {
      return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
    } else {
      return <WifiOff className="w-4 h-4 text-red-500" />;
    }
  };

  const getStatusColor = () => {
    if (isHealthy) return 'text-green-600 bg-green-50 border-green-200';
    if (isDegraded) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  const getStatusText = () => {
    if (isRetrying) return 'Reconnecting...';
    if (isHealthy) return 'Connected';
    if (isDegraded) return 'Degraded';
    return 'Disconnected';
  };

  if (!showDetails) {
    // Compact status indicator
    return (
      <div className={`inline-flex items-center space-x-2 ${className}`}>
        {getStatusIcon()}
        <span className={`text-sm font-medium ${
          isHealthy ? 'text-green-600' : 
          isDegraded ? 'text-yellow-600' : 'text-red-600'
        }`}>
          {getStatusText()}
        </span>
        {!isHealthy && !isRetrying && (
          <button
            onClick={handleRetry}
            className="text-xs text-blue-600 hover:text-blue-700 underline"
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  // Detailed status panel
  return (
    <div className={`rounded-lg border p-4 ${getStatusColor()} ${className}`}>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center space-x-2">
          {getStatusIcon()}
          <span className="font-medium">{getStatusText()}</span>
        </div>
        {!isHealthy && !isRetrying && (
          <button
            onClick={handleRetry}
            className="inline-flex items-center px-3 py-1 text-sm font-medium rounded-md border border-current hover:bg-white/20 transition-colors"
          >
            <RefreshCw className="w-3 h-3 mr-1" />
            Retry
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm">
        <div>
          <span className="font-medium">Uptime:</span>
          <span className="ml-2">{healthSummary.uptime.toFixed(1)}%</span>
        </div>
        <div>
          <span className="font-medium">Response Time:</span>
          <span className="ml-2">{Math.round(healthSummary.averageResponseTime)}ms</span>
        </div>
        <div>
          <span className="font-medium">Last Check:</span>
          <span className="ml-2">{status.lastChecked.toLocaleTimeString()}</span>
        </div>
        <div>
          <span className="font-medium">Failures:</span>
          <span className="ml-2">{status.consecutiveFailures}</span>
        </div>
      </div>

      {status.lastError && (
        <div className="mt-3 p-2 bg-white/20 rounded text-xs">
          <span className="font-medium">Last Error:</span>
          <span className="ml-2">{status.lastError}</span>
        </div>
      )}

      {healthSummary.recommendations.length > 0 && (
        <div className="mt-3">
          <span className="font-medium text-xs">Recommendations:</span>
          <ul className="mt-1 text-xs space-y-1">
            {healthSummary.recommendations.map((rec, index) => (
              <li key={index} className="flex items-start">
                <span className="mr-2">•</span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * Simple connection indicator for headers/toolbars
 */
export function ConnectionIndicator({ className = '' }: { className?: string }) {
  const { isHealthy, isDegraded, isUnhealthy } = useConnectionMonitor();

  return (
    <div className={`flex items-center ${className}`}>
      <div className={`w-2 h-2 rounded-full ${
        isHealthy ? 'bg-green-500' :
        isDegraded ? 'bg-yellow-500' : 'bg-red-500'
      }`} />
      <span className="ml-2 text-xs text-gray-600">
        {isHealthy ? 'Online' : isDegraded ? 'Slow' : 'Offline'}
      </span>
    </div>
  );
}

/**
 * Connection status banner for critical connection issues
 */
export function ConnectionBanner() {
  const { isUnhealthy, retryConnection } = useConnectionMonitor();
  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      await retryConnection();
    } finally {
      setIsRetrying(false);
    }
  };

  if (!isUnhealthy) return null;

  return (
    <div className="bg-red-600 text-white px-4 py-2">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center space-x-2">
          <WifiOff className="w-4 h-4" />
          <span className="text-sm font-medium">
            Connection to Supabase lost. Some features may not work properly.
          </span>
        </div>
        <button
          onClick={handleRetry}
          disabled={isRetrying}
          className="inline-flex items-center px-3 py-1 text-sm font-medium bg-white/20 rounded hover:bg-white/30 disabled:opacity-50 transition-colors"
        >
          {isRetrying ? (
            <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
          ) : (
            <RefreshCw className="w-3 h-3 mr-1" />
          )}
          {isRetrying ? 'Retrying...' : 'Retry Connection'}
        </button>
      </div>
    </div>
  );
}