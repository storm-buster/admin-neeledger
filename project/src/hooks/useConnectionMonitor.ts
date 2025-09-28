/**
 * React Connection Monitor Hook
 * 
 * This hook provides React integration for connection monitoring,
 * including real-time status updates and retry functionality.
 */

import { useState, useEffect, useCallback } from 'react';
import { connectionMonitor, ConnectionStatus, initializeConnectionMonitor } from '../lib/supabase/connectionMonitor';

export interface UseConnectionMonitorReturn {
  status: ConnectionStatus;
  isHealthy: boolean;
  isDegraded: boolean;
  isUnhealthy: boolean;
  retryConnection: () => Promise<boolean>;
  startMonitoring: () => void;
  stopMonitoring: () => void;
}

/**
 * Hook for monitoring Supabase connection health
 */
export function useConnectionMonitor(): UseConnectionMonitorReturn {
  const [status, setStatus] = useState<ConnectionStatus>(connectionMonitor.getStatus());

  useEffect(() => {
    // Subscribe to connection status changes
    const unsubscribe = connectionMonitor.addListener((newStatus) => {
      setStatus(newStatus);
    });

    // Get initial status
    setStatus(connectionMonitor.getStatus());

    return unsubscribe;
  }, []);

  const retryConnection = useCallback(async (): Promise<boolean> => {
    return await connectionMonitor.retryConnection();
  }, []);

  const startMonitoring = useCallback(() => {
    connectionMonitor.start();
  }, []);

  const stopMonitoring = useCallback(() => {
    connectionMonitor.stop();
  }, []);

  // Determine health status
  const healthSummary = connectionMonitor.getHealthSummary();
  const isHealthy = healthSummary.status === 'healthy';
  const isDegraded = healthSummary.status === 'degraded';
  const isUnhealthy = healthSummary.status === 'unhealthy';

  return {
    status,
    isHealthy,
    isDegraded,
    isUnhealthy,
    retryConnection,
    startMonitoring,
    stopMonitoring
  };
}

/**
 * Hook for connection health summary
 */
export function useConnectionHealth() {
  const [healthSummary, setHealthSummary] = useState(connectionMonitor.getHealthSummary());

  useEffect(() => {
    const unsubscribe = connectionMonitor.addListener(() => {
      setHealthSummary(connectionMonitor.getHealthSummary());
    });

    // Update initial summary
    setHealthSummary(connectionMonitor.getHealthSummary());

    return unsubscribe;
  }, []);

  return healthSummary;
}

/**
 * Hook to initialize connection monitoring on app startup
 */
export function useConnectionMonitorInit() {
  useEffect(() => {
    // Initialize connection monitoring when the app starts
    initializeConnectionMonitor({
      checkInterval: 30000, // 30 seconds
      maxRetries: 3,
      retryDelay: 1000,
      healthCheckTimeout: 5000
    });

    // Cleanup on unmount
    return () => {
      connectionMonitor.stop();
    };
  }, []);
}