/**
 * Supabase Error Handling Utilities
 * 
 * This module provides comprehensive error handling for Supabase operations,
 * including error classification, user-friendly messages, and retry logic.
 */

import { AuthError } from '@supabase/supabase-js';
import { isDevelopment } from './config';
import type { SupabaseError, SupabaseErrorType } from './types';

/**
 * Error handler class for Supabase operations
 */
export class SupabaseErrorHandler {
  /**
   * Handle and classify Supabase errors
   * @param error Raw error from Supabase
   * @returns Standardized SupabaseError
   */
  static handleError(error: any): SupabaseError {
    const timestamp = new Date();
    
    // Handle authentication errors
    if (error instanceof AuthError || error?.name === 'AuthError') {
      return {
        type: 'auth',
        message: this.getAuthErrorMessage(error),
        details: error,
        timestamp
      };
    }
    
    // Handle PostgreSQL/database errors
    if (error?.code) {
      return {
        type: 'query',
        message: this.getDatabaseErrorMessage(error),
        details: error,
        timestamp
      };
    }
    
    // Handle network/connection errors
    if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
      return {
        type: 'connection',
        message: 'Unable to connect to the database. Please check your internet connection.',
        details: error,
        timestamp
      };
    }
    
    // Handle validation errors
    if (error?.message?.includes('validation') || error?.message?.includes('invalid')) {
      return {
        type: 'validation',
        message: 'The provided data is invalid. Please check your input and try again.',
        details: error,
        timestamp
      };
    }
    
    // Default error handling
    return {
      type: 'query',
      message: error?.message || 'An unexpected error occurred. Please try again.',
      details: error,
      timestamp
    };
  }

  /**
   * Get user-friendly message for authentication errors
   * @param error Authentication error
   * @returns User-friendly error message
   */
  private static getAuthErrorMessage(error: AuthError): string {
    switch (error.message) {
      case 'Invalid login credentials':
        return 'Invalid email or password. Please check your credentials and try again.';
      case 'Email not confirmed':
        return 'Please check your email and click the confirmation link before signing in.';
      case 'User already registered':
        return 'An account with this email already exists. Please sign in instead.';
      case 'Password should be at least 6 characters':
        return 'Password must be at least 6 characters long.';
      case 'Signup is disabled':
        return 'New account registration is currently disabled.';
      case 'Auth session missing!':
        return 'Your session has expired. Please sign in again.';
      default:
        return error.message || 'Authentication failed. Please try again.';
    }
  }

  /**
   * Get user-friendly message for database errors
   * @param error Database error
   * @returns User-friendly error message
   */
  private static getDatabaseErrorMessage(error: any): string {
    switch (error.code) {
      case 'PGRST116':
        return 'The requested record was not found.';
      case 'PGRST301':
        return 'You do not have permission to access this resource.';
      case '23505':
        return 'A record with this information already exists.';
      case '23503':
        return 'Cannot delete this record because it is referenced by other data.';
      case '42501':
        return 'You do not have permission to perform this action.';
      default:
        return error.message || 'A database error occurred. Please try again.';
    }
  }

  /**
   * Log error with appropriate detail level
   * @param error SupabaseError to log
   */
  static logError(error: SupabaseError): void {
    const logMessage = `[${error.type.toUpperCase()}] ${error.message}`;
    
    if (isDevelopment()) {
      console.error('🚨 Supabase Error:', {
        type: error.type,
        message: error.message,
        details: error.details,
        timestamp: error.timestamp
      });
    } else {
      // In production, log less detailed information
      console.error(logMessage);
      
      // Here you could send to external logging service
      // Example: sendToLoggingService(error);
    }
  }

  /**
   * Determine if an error should trigger a retry
   * @param error SupabaseError to check
   * @returns boolean indicating if retry is appropriate
   */
  static shouldRetry(error: SupabaseError): boolean {
    // Retry connection errors
    if (error.type === 'connection') {
      return true;
    }
    
    // Don't retry auth errors (user needs to fix credentials)
    if (error.type === 'auth') {
      return false;
    }
    
    // Don't retry validation errors (user needs to fix input)
    if (error.type === 'validation') {
      return false;
    }
    
    // Retry some database errors
    if (error.type === 'query') {
      // Don't retry permission errors
      if (error.details?.code === 'PGRST301' || error.details?.code === '42501') {
        return false;
      }
      
      // Don't retry constraint violations
      if (error.details?.code === '23505' || error.details?.code === '23503') {
        return false;
      }
      
      // Retry other query errors (might be temporary)
      return true;
    }
    
    return false;
  }

  /**
   * Get retry delay in milliseconds based on attempt number
   * @param attempt Attempt number (starting from 1)
   * @returns Delay in milliseconds
   */
  static getRetryDelay(attempt: number): number {
    // Exponential backoff: 1s, 2s, 4s, 8s, 16s
    return Math.min(1000 * Math.pow(2, attempt - 1), 16000);
  }
}

/**
 * Retry wrapper for Supabase operations
 * @param operation Function to retry
 * @param maxAttempts Maximum number of attempts
 * @returns Promise with operation result
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxAttempts: number = 3
): Promise<T> {
  let lastError: SupabaseError;
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = SupabaseErrorHandler.handleError(error);
      
      // Log the error
      SupabaseErrorHandler.logError(lastError);
      
      // Check if we should retry
      if (attempt === maxAttempts || !SupabaseErrorHandler.shouldRetry(lastError)) {
        throw lastError;
      }
      
      // Wait before retrying
      const delay = SupabaseErrorHandler.getRetryDelay(attempt);
      if (isDevelopment()) {
        console.log(`🔄 Retrying operation in ${delay}ms (attempt ${attempt + 1}/${maxAttempts})`);
      }
      
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  throw lastError!;
}