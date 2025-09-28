/**
 * User-Friendly Error Messages
 * 
 * This module provides utilities to convert technical Supabase errors
 * into user-friendly messages with actionable suggestions.
 */

import { AuthError } from '@supabase/supabase-js';
import type { SupabaseError } from './types';

/**
 * Get user-friendly error message for any error
 */
export function getUserFriendlyErrorMessage(error: any): {
  title: string;
  message: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
} {
  // Handle authentication errors
  if (error instanceof AuthError || error?.name === 'AuthError') {
    return getAuthErrorMessage(error);
  }

  // Handle Supabase errors
  if (error?.type) {
    return getSupabaseErrorMessage(error as SupabaseError);
  }

  // Handle PostgreSQL errors
  if (error?.code) {
    return getDatabaseErrorMessage(error);
  }

  // Handle network errors
  if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
    return {
      title: 'Connection Error',
      message: 'Unable to connect to the server. Please check your internet connection.',
      suggestions: [
        'Check your internet connection',
        'Try refreshing the page',
        'Contact support if the problem persists'
      ],
      severity: 'error'
    };
  }

  // Default error message
  return {
    title: 'Unexpected Error',
    message: error?.message || 'An unexpected error occurred.',
    suggestions: [
      'Try refreshing the page',
      'Check your internet connection',
      'Contact support if the problem continues'
    ],
    severity: 'error'
  };
}

/**
 * Get user-friendly message for authentication errors
 */
function getAuthErrorMessage(error: AuthError): {
  title: string;
  message: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
} {
  switch (error.message) {
    case 'Invalid login credentials':
      return {
        title: 'Sign In Failed',
        message: 'The email or password you entered is incorrect.',
        suggestions: [
          'Double-check your email address',
          'Make sure your password is correct',
          'Try resetting your password if you forgot it'
        ],
        severity: 'error'
      };

    case 'Email not confirmed':
      return {
        title: 'Email Not Confirmed',
        message: 'Please check your email and click the confirmation link before signing in.',
        suggestions: [
          'Check your email inbox (including spam folder)',
          'Click the confirmation link in the email',
          'Request a new confirmation email if needed'
        ],
        severity: 'warning'
      };

    case 'User already registered':
      return {
        title: 'Account Already Exists',
        message: 'An account with this email address already exists.',
        suggestions: [
          'Try signing in instead of signing up',
          'Use a different email address',
          'Reset your password if you forgot it'
        ],
        severity: 'info'
      };

    case 'Password should be at least 6 characters':
      return {
        title: 'Password Too Short',
        message: 'Your password must be at least 6 characters long.',
        suggestions: [
          'Choose a longer password',
          'Include a mix of letters, numbers, and symbols',
          'Make sure your password is secure'
        ],
        severity: 'warning'
      };

    case 'Signup is disabled':
      return {
        title: 'Registration Disabled',
        message: 'New account registration is currently disabled.',
        suggestions: [
          'Contact an administrator for access',
          'Try again later',
          'Use an existing account if you have one'
        ],
        severity: 'warning'
      };

    case 'Auth session missing!':
      return {
        title: 'Session Expired',
        message: 'Your session has expired. Please sign in again.',
        suggestions: [
          'Sign in again to continue',
          'Make sure cookies are enabled',
          'Try refreshing the page'
        ],
        severity: 'warning'
      };

    default:
      return {
        title: 'Authentication Error',
        message: error.message || 'Authentication failed.',
        suggestions: [
          'Try signing in again',
          'Check your credentials',
          'Contact support if the problem persists'
        ],
        severity: 'error'
      };
  }
}

/**
 * Get user-friendly message for Supabase errors
 */
function getSupabaseErrorMessage(error: SupabaseError): {
  title: string;
  message: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
} {
  switch (error.type) {
    case 'connection':
      return {
        title: 'Connection Problem',
        message: 'Unable to connect to the database.',
        suggestions: [
          'Check your internet connection',
          'Try refreshing the page',
          'Wait a moment and try again'
        ],
        severity: 'error'
      };

    case 'auth':
      return {
        title: 'Authentication Required',
        message: 'You need to be signed in to perform this action.',
        suggestions: [
          'Sign in to your account',
          'Check if your session has expired',
          'Try refreshing the page'
        ],
        severity: 'warning'
      };

    case 'validation':
      return {
        title: 'Invalid Data',
        message: 'The information you provided is not valid.',
        suggestions: [
          'Check all required fields are filled',
          'Make sure data formats are correct',
          'Review any validation messages'
        ],
        severity: 'warning'
      };

    case 'query':
    default:
      return {
        title: 'Database Error',
        message: error.message || 'There was an issue with the database operation.',
        suggestions: [
          'Try the operation again',
          'Check your internet connection',
          'Contact support if the problem continues'
        ],
        severity: 'error'
      };
  }
}

/**
 * Get user-friendly message for database errors
 */
function getDatabaseErrorMessage(error: any): {
  title: string;
  message: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
} {
  switch (error.code) {
    case 'PGRST116':
      return {
        title: 'Not Found',
        message: 'The requested item could not be found.',
        suggestions: [
          'Check if the item still exists',
          'Try refreshing the page',
          'Make sure you have the correct permissions'
        ],
        severity: 'info'
      };

    case 'PGRST301':
      return {
        title: 'Access Denied',
        message: 'You do not have permission to access this resource.',
        suggestions: [
          'Make sure you are signed in',
          'Check if you have the required permissions',
          'Contact an administrator if you need access'
        ],
        severity: 'warning'
      };

    case '23505':
      return {
        title: 'Duplicate Entry',
        message: 'This information already exists in the system.',
        suggestions: [
          'Check if the item already exists',
          'Use different information',
          'Update the existing item instead'
        ],
        severity: 'warning'
      };

    case '23503':
      return {
        title: 'Cannot Delete',
        message: 'This item cannot be deleted because it is being used by other data.',
        suggestions: [
          'Remove related items first',
          'Check what is using this item',
          'Contact support for assistance'
        ],
        severity: 'warning'
      };

    case '42501':
      return {
        title: 'Permission Denied',
        message: 'You do not have permission to perform this action.',
        suggestions: [
          'Make sure you are signed in',
          'Check your account permissions',
          'Contact an administrator for access'
        ],
        severity: 'warning'
      };

    default:
      return {
        title: 'Database Error',
        message: error.message || 'A database error occurred.',
        suggestions: [
          'Try the operation again',
          'Check your internet connection',
          'Contact support if the problem persists'
        ],
        severity: 'error'
      };
  }
}

/**
 * Get error message for specific operations
 */
export function getOperationErrorMessage(
  operation: 'create' | 'read' | 'update' | 'delete',
  entityType: string,
  error: any
): {
  title: string;
  message: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
} {
  const baseMessage = getUserFriendlyErrorMessage(error);
  
  const operationText = {
    create: 'create',
    read: 'load',
    update: 'update',
    delete: 'delete'
  }[operation];

  return {
    ...baseMessage,
    title: `Failed to ${operationText} ${entityType}`,
    message: `Unable to ${operationText} the ${entityType}. ${baseMessage.message}`,
  };
}

/**
 * Format error for display in UI components
 */
export function formatErrorForDisplay(error: any): {
  message: string;
  details?: string;
  canRetry: boolean;
} {
  const friendlyError = getUserFriendlyErrorMessage(error);
  
  return {
    message: friendlyError.message,
    details: process.env.NODE_ENV === 'development' ? error?.message : undefined,
    canRetry: friendlyError.severity !== 'info' && !error?.message?.includes('permission')
  };
}

/**
 * Check if an error is recoverable (user can retry)
 */
export function isRecoverableError(error: any): boolean {
  // Authentication errors are usually not recoverable without user action
  if (error instanceof AuthError) {
    return !['Invalid login credentials', 'User already registered'].includes(error.message);
  }

  // Permission errors are not recoverable
  if (error?.code === 'PGRST301' || error?.code === '42501') {
    return false;
  }

  // Validation errors require user input changes
  if (error?.code === '23505' || error?.message?.includes('validation')) {
    return false;
  }

  // Most other errors are potentially recoverable
  return true;
}

/**
 * Get retry delay based on error type
 */
export function getRetryDelay(error: any, attempt: number): number {
  // Connection errors: exponential backoff
  if (error?.message?.includes('fetch') || error?.message?.includes('network')) {
    return Math.min(1000 * Math.pow(2, attempt - 1), 10000);
  }

  // Database errors: shorter delay
  if (error?.code) {
    return Math.min(500 * attempt, 3000);
  }

  // Default delay
  return 1000 * attempt;
}