/**
 * Supabase Connection Monitor
 * 
 * This module provides connection health monitoring, retry logic,
 * and error recovery mechanisms for Supabase operations.
 */

import { testSupabaseConnection } from './client';
import { isDevelopment } from './config';
import { SupabaseLogger } from './logger';

export interface ConnectionStatus {
  isConnected: boolean;
  lastChecked: Date;
  consecutiveFailures: number;
  lastError?: string;
  uptime: number; // percentage
  averageResponseTime: number; // milliseconds
}

export interface ConnectionMonitorConfig {
  checkInterval: number; // milliseconds
  maxRetries: number;
  retryDelay: number; // milliseconds
  healthCheckTimeout: number; // milliseconds
}

export class ConnectionMonitor {
  private status: ConnectionStatus = {
    isConnected: false,
    lastChecked: new Date(),
    consecutiveFailures: 0,
    uptime: 0,
    averageResponseTime: 0
  };

  private config: ConnectionMonitorConfig = {
    checkInterval: 30000, // 30 seconds
    maxRetries: 3,
    retryDelay: 1000, // 1 second
    healthCheckTimeout: 5000 // 5 seconds
  };

  private intervalId: NodeJS.Timeout | null = null;
  private listeners: Array<(status: ConnectionStatus) => void> = [];
  private responseTimes: number[] = [];
  private totalChecks = 0;
  private successfulChecks = 0;

  constructor(config?: Partial<ConnectionMonitorConfig>) {
    if (config) {
      this.config = { ...this.config, ...config };
    }
  }

  /**
   * Start monitoring connection health
   */
  start(): void {
    if (this.intervalId) {
      this.stop();
    }

    if (isDevelopment()) {
      SupabaseLogger.info('Starting connection monitor', { interval: this.config.checkInterval });
    }

    // Initial health check
    this.performHealthCheck();

    // Set up periodic health checks
    this.intervalId = setInterval(() => {
      this.performHealthCheck();
    }, this.config.checkInterval);
  }

  /**
   * Stop monitoring connection health
   */
  stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
      
      if (isDevelopment()) {
        SupabaseLogger.info('Connection monitor stopped');
      }
    }
  }

  /**
   * Get current connection status
   */
  getStatus(): ConnectionStatus {
    return { ...this.status };
  }

  /**
   * Add listener for connection status changes
   */
  addListener(listener: (status: ConnectionStatus) => void): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Perform a single health check
   */
  async performHealthCheck(): Promise<boolean> {
    const startTime = Date.now();
    this.totalChecks++;

    try {
      // Test connection with timeout
      const connectionPromise = testSupabaseConnection();
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Health check timeout')), this.config.healthCheckTimeout);
      });

      const isConnected = await Promise.race([connectionPromise, timeoutPromise]);
      const responseTime = Date.now() - startTime;

      // Update response times
      this.responseTimes.push(responseTime);
      if (this.responseTimes.length > 10) {
        this.responseTimes.shift(); // Keep only last 10 measurements
      }

      if (isConnected) {
        this.successfulChecks++;
        this.status.consecutiveFailures = 0;
        this.status.lastError = undefined;
        
        if (isDevelopment()) {
          SupabaseLogger.debug('Health check successful', { responseTime });
        }
      } else {
        this.status.consecutiveFailures++;
        this.status.lastError = 'Connection test failed';
        
        SupabaseLogger.warn('Health check failed', { 
          consecutiveFailures: this.status.consecutiveFailures 
        });
      }

      this.updateStatus(isConnected, responseTime);
      return isConnected;

    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.status.consecutiveFailures++;
      this.status.lastError = (error as Error).message;

      SupabaseLogger.error('Health check error', { 
        error: (error as Error).message,
        consecutiveFailures: this.status.consecutiveFailures 
      });

      this.updateStatus(false, responseTime);
      return false;
    }
  }

  /**
   * Update connection status and notify listeners
   */
  private updateStatus(isConnected: boolean, responseTime: number): void {
    const wasConnected = this.status.isConnected;
    
    this.status.isConnected = isConnected;
    this.status.lastChecked = new Date();
    this.status.uptime = this.totalChecks > 0 ? (this.successfulChecks / this.totalChecks) * 100 : 0;
    this.status.averageResponseTime = this.responseTimes.length > 0 
      ? this.responseTimes.reduce((sum, time) => sum + time, 0) / this.responseTimes.length 
      : responseTime;

    // Notify listeners if connection status changed
    if (wasConnected !== isConnected) {
      if (isDevelopment()) {
        SupabaseLogger.info('Connection status changed', { 
          from: wasConnected, 
          to: isConnected 
        });
      }

      this.listeners.forEach(listener => {
        try {
          listener({ ...this.status });
        } catch (error) {
          SupabaseLogger.error('Error in connection status listener', { error });
        }
      });
    }
  }

  /**
   * Force a connection retry with exponential backoff
   */
  async retryConnection(): Promise<boolean> {
    if (isDevelopment()) {
      SupabaseLogger.info('Attempting connection retry', { 
        attempt: this.status.consecutiveFailures + 1,
        maxRetries: this.config.maxRetries 
      });
    }

    for (let attempt = 1; attempt <= this.config.maxRetries; attempt++) {
      try {
        const isConnected = await this.performHealthCheck();
        
        if (isConnected) {
          if (isDevelopment()) {
            SupabaseLogger.info('Connection retry successful', { attempt });
          }
          return true;
        }

        // Wait before next retry with exponential backoff
        if (attempt < this.config.maxRetries) {
          const delay = this.config.retryDelay * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
        }

      } catch (error) {
        SupabaseLogger.error('Connection retry failed', { 
          attempt, 
          error: (error as Error).message 
        });
      }
    }

    SupabaseLogger.error('All connection retry attempts failed', { 
      maxRetries: this.config.maxRetries 
    });
    
    return false;
  }

  /**
   * Get connection health summary
   */
  getHealthSummary(): {
    status: 'healthy' | 'degraded' | 'unhealthy';
    uptime: number;
    averageResponseTime: number;
    consecutiveFailures: number;
    recommendations: string[];
  } {
    const { uptime, averageResponseTime, consecutiveFailures, isConnected } = this.status;
    
    let status: 'healthy' | 'degraded' | 'unhealthy';
    const recommendations: string[] = [];

    if (!isConnected || consecutiveFailures >= 3) {
      status = 'unhealthy';
      recommendations.push('Check internet connection');
      recommendations.push('Verify Supabase project status');
      recommendations.push('Check environment variables');
    } else if (uptime < 95 || averageResponseTime > 2000) {
      status = 'degraded';
      recommendations.push('Monitor network stability');
      recommendations.push('Consider connection optimization');
    } else {
      status = 'healthy';
    }

    if (averageResponseTime > 1000) {
      recommendations.push('High response times detected - check network latency');
    }

    if (consecutiveFailures > 0) {
      recommendations.push('Recent connection failures - monitor closely');
    }

    return {
      status,
      uptime,
      averageResponseTime,
      consecutiveFailures,
      recommendations
    };
  }
}

// Singleton instance
export const connectionMonitor = new ConnectionMonitor();

/**
 * Initialize connection monitoring
 */
export function initializeConnectionMonitor(config?: Partial<ConnectionMonitorConfig>): void {
  if (config) {
    connectionMonitor.stop();
    Object.assign(connectionMonitor['config'], config);
  }
  
  connectionMonitor.start();
  
  if (isDevelopment()) {
    SupabaseLogger.info('Connection monitor initialized');
  }
}

/**
 * Cleanup connection monitoring
 */
export function cleanupConnectionMonitor(): void {
  connectionMonitor.stop();
  
  if (isDevelopment()) {
    SupabaseLogger.info('Connection monitor cleaned up');
  }
}

/**
 * Retry wrapper with connection monitoring
 */
export async function withConnectionRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      // Check connection health before attempting operation
      if (!connectionMonitor.getStatus().isConnected) {
        const reconnected = await connectionMonitor.retryConnection();
        if (!reconnected) {
          throw new Error('Unable to establish connection to Supabase');
        }
      }

      return await operation();

    } catch (error) {
      lastError = error as Error;
      
      SupabaseLogger.warn('Operation failed, checking connection', { 
        attempt, 
        error: lastError.message 
      });

      // If it's a connection-related error, try to reconnect
      if (isConnectionError(lastError)) {
        await connectionMonitor.performHealthCheck();
        
        if (attempt < maxRetries) {
          const delay = 1000 * Math.pow(2, attempt - 1);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
      }

      // If it's not a connection error or we've exhausted retries, throw
      if (attempt === maxRetries) {
        throw lastError;
      }
    }
  }

  throw lastError!;
}

/**
 * Check if an error is connection-related
 */
function isConnectionError(error: Error): boolean {
  const connectionErrorMessages = [
    'fetch',
    'network',
    'timeout',
    'connection',
    'ENOTFOUND',
    'ECONNREFUSED',
    'ETIMEDOUT'
  ];

  return connectionErrorMessages.some(msg => 
    error.message.toLowerCase().includes(msg.toLowerCase())
  );
}