/**
 * Supabase Logging Utilities
 * 
 * This module provides logging functionality for Supabase operations,
 * including operation tracking, performance monitoring, and debug information.
 */

import { isDevelopment, isProduction } from './config';

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  service?: string;
  operation?: string;
  duration?: number;
  details?: any;
}

/**
 * Logger class for Supabase operations
 */
export class SupabaseLogger {
  private static logs: LogEntry[] = [];
  private static maxLogs = 1000; // Keep last 1000 logs in memory

  /**
   * Log a debug message
   * @param message Log message
   * @param details Additional details
   * @param service Service name
   * @param operation Operation name
   */
  static debug(
    message: string, 
    details?: any, 
    service?: string, 
    operation?: string
  ): void {
    if (isDevelopment()) {
      this.log('debug', message, details, service, operation);
    }
  }

  /**
   * Log an info message
   * @param message Log message
   * @param details Additional details
   * @param service Service name
   * @param operation Operation name
   */
  static info(
    message: string, 
    details?: any, 
    service?: string, 
    operation?: string
  ): void {
    this.log('info', message, details, service, operation);
  }

  /**
   * Log a warning message
   * @param message Log message
   * @param details Additional details
   * @param service Service name
   * @param operation Operation name
   */
  static warn(
    message: string, 
    details?: any, 
    service?: string, 
    operation?: string
  ): void {
    this.log('warn', message, details, service, operation);
  }

  /**
   * Log an error message
   * @param message Log message
   * @param details Additional details
   * @param service Service name
   * @param operation Operation name
   */
  static error(
    message: string, 
    details?: any, 
    service?: string, 
    operation?: string
  ): void {
    this.log('error', message, details, service, operation);
  }

  /**
   * Log a timed operation
   * @param operation Operation name
   * @param service Service name
   * @param fn Function to time
   * @returns Promise with function result
   */
  static async timeOperation<T>(
    operation: string,
    service: string,
    fn: () => Promise<T>
  ): Promise<T> {
    const startTime = Date.now();
    
    try {
      this.debug(`Starting ${operation}`, undefined, service, operation);
      
      const result = await fn();
      const duration = Date.now() - startTime;
      
      this.info(
        `Completed ${operation}`, 
        { success: true }, 
        service, 
        operation
      );
      
      // Log performance if operation took longer than 1 second
      if (duration > 1000) {
        this.warn(
          `Slow operation detected: ${operation} took ${duration}ms`,
          { duration },
          service,
          operation
        );
      }
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      
      this.error(
        `Failed ${operation}`,
        { error, duration },
        service,
        operation
      );
      
      throw error;
    }
  }

  /**
   * Core logging method
   * @param level Log level
   * @param message Log message
   * @param details Additional details
   * @param service Service name
   * @param operation Operation name
   */
  private static log(
    level: LogLevel,
    message: string,
    details?: any,
    service?: string,
    operation?: string
  ): void {
    const logEntry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      service,
      operation,
      details
    };

    // Add to in-memory logs
    this.logs.push(logEntry);
    
    // Keep only the last maxLogs entries
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Console output
    this.outputToConsole(logEntry);

    // In production, you might want to send to external logging service
    if (isProduction() && (level === 'error' || level === 'warn')) {
      this.sendToExternalLogger(logEntry);
    }
  }

  /**
   * Output log entry to console with appropriate formatting
   * @param entry Log entry
   */
  private static outputToConsole(entry: LogEntry): void {
    const prefix = entry.service ? `[${entry.service}]` : '[Supabase]';
    const operation = entry.operation ? ` ${entry.operation}:` : '';
    const timestamp = isDevelopment() ? 
      entry.timestamp.toLocaleTimeString() : 
      entry.timestamp.toISOString();

    const logMessage = `${prefix}${operation} ${entry.message}`;

    switch (entry.level) {
      case 'debug':
        if (isDevelopment()) {
          console.debug(`🔍 ${timestamp} ${logMessage}`, entry.details);
        }
        break;
      case 'info':
        console.info(`ℹ️ ${timestamp} ${logMessage}`, entry.details || '');
        break;
      case 'warn':
        console.warn(`⚠️ ${timestamp} ${logMessage}`, entry.details || '');
        break;
      case 'error':
        console.error(`❌ ${timestamp} ${logMessage}`, entry.details || '');
        break;
    }
  }

  /**
   * Send log entry to external logging service (placeholder)
   * @param entry Log entry
   */
  private static sendToExternalLogger(entry: LogEntry): void {
    // Placeholder for external logging service integration
    // Examples: Sentry, LogRocket, DataDog, etc.
    
    if (isDevelopment()) {
      console.log('📤 Would send to external logger:', entry);
    }
    
    // Example implementation:
    // try {
    //   fetch('/api/logs', {
    //     method: 'POST',
    //     headers: { 'Content-Type': 'application/json' },
    //     body: JSON.stringify(entry)
    //   });
    // } catch (error) {
    //   console.error('Failed to send log to external service:', error);
    // }
  }

  /**
   * Get recent logs
   * @param count Number of logs to retrieve
   * @param level Filter by log level
   * @returns Array of log entries
   */
  static getRecentLogs(count: number = 50, level?: LogLevel): LogEntry[] {
    let logs = this.logs;
    
    if (level) {
      logs = logs.filter(log => log.level === level);
    }
    
    return logs.slice(-count);
  }

  /**
   * Clear all logs
   */
  static clearLogs(): void {
    this.logs = [];
    if (isDevelopment()) {
      console.log('🧹 Cleared all Supabase logs');
    }
  }

  /**
   * Get logs as JSON string for export
   * @param count Number of logs to export
   * @returns JSON string of logs
   */
  static exportLogs(count: number = 100): string {
    const logs = this.getRecentLogs(count);
    return JSON.stringify(logs, null, 2);
  }
}

/**
 * Convenience function to create a logger for a specific service
 * @param serviceName Name of the service
 * @returns Service-specific logger functions
 */
export function createServiceLogger(serviceName: string) {
  return {
    debug: (message: string, details?: any, operation?: string) => 
      SupabaseLogger.debug(message, details, serviceName, operation),
    
    info: (message: string, details?: any, operation?: string) => 
      SupabaseLogger.info(message, details, serviceName, operation),
    
    warn: (message: string, details?: any, operation?: string) => 
      SupabaseLogger.warn(message, details, serviceName, operation),
    
    error: (message: string, details?: any, operation?: string) => 
      SupabaseLogger.error(message, details, serviceName, operation),
    
    timeOperation: <T>(operation: string, fn: () => Promise<T>) => 
      SupabaseLogger.timeOperation(operation, serviceName, fn)
  };
}