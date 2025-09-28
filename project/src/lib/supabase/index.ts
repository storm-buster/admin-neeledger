/**
 * Supabase Integration Index
 * 
 * This module provides a centralized export point for all Supabase-related
 * functionality including client, services, types, and utilities.
 */

// Client and configuration
export { getSupabaseClient, testSupabaseConnection } from './client';
export { getConfig, isDevelopment } from './config';

// Authentication
export { AuthService, authService } from './auth';

// Services
export { BaseService } from './services/base';
export { ProjectService, projectService } from './services/projectService';
export { KYCService, kycService } from './services/kycService';
export { ACVAService, acvaService } from './services/acvaService';
export { ValidationService, validationService } from './services/validationService';
export { VerificationService, verificationService } from './services/verificationService';
export { StatsService, statsService } from './services/statsService';

// Testing
export { RLSTestSuite, rlsTestSuite } from './testing/rlsTests';

// Types and interfaces
export type * from './types';
export type * from './models';

// Type converters
export { TypeConverters } from './models';