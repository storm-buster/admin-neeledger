/**
 * Supabase TypeScript Type Definitions
 * 
 * This module contains all TypeScript interfaces and types for Supabase integration.
 * These types ensure type safety across the application when working with Supabase data.
 */

import { User, Session, AuthError, AuthChangeEvent } from '@supabase/supabase-js';

// Re-export commonly used Supabase types
export type { User, Session, AuthError, AuthChangeEvent };

/**
 * Configuration interfaces
 */
export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export interface SupabaseClientWrapper {
  client: any; // Will be properly typed when we import SupabaseClient
  isConnected: boolean;
  testConnection(): Promise<boolean>;
}

/**
 * Authentication related types
 */
export interface AuthResponse {
  user: User | null;
  session: Session | null;
  error: AuthError | null;
}

export interface AuthState {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: AuthError | null;
}

/**
 * Error handling types
 */
export type SupabaseErrorType = 'connection' | 'query' | 'auth' | 'validation';

export interface SupabaseError {
  type: SupabaseErrorType;
  message: string;
  details?: any;
  timestamp: Date;
}

/**
 * Service layer types
 */
export interface BaseService<T> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
}

/**
 * React hook return types
 */
export interface UseSupabaseReturn {
  client: any; // Will be properly typed later
  isLoading: boolean;
  error: Error | null;
  isConnected: boolean;
}

export interface UseAuthReturn {
  user: User | null;
  session: Session | null;
  loading: boolean;
  error: AuthError | null;
  signIn: (email: string, password: string) => Promise<AuthResponse>;
  signUp: (email: string, password: string) => Promise<AuthResponse>;
  signOut: () => Promise<void>;
}

/**
 * Testing types
 */
export interface TestResult {
  testName: string;
  passed: boolean;
  expectedBehavior: string;
  actualResult: any;
  error?: string;
}

export interface RLSTestSuite {
  testAuthenticatedAccess(userId: string): Promise<TestResult>;
  testAnonymousAccess(): Promise<TestResult>;
  testCrossUserAccess(userId1: string, userId2: string): Promise<TestResult>;
  testCRUDOperations(userId: string): Promise<TestResult[]>;
}

/**
 * Re-export database model types
 */
export type {
  BaseEntity,
  Profile,
  DbProject,
  DbProjectTimeline,
  DbAccount,
  DbACVA,
  DbProjectACVA,
  DbValidation,
  DbVerification,
  DbDashboardStats,
  DbNotification,
  DbXAIResult,
  DbFileUpload,
  DbAuditLog,
  TypeConverters
} from './models';