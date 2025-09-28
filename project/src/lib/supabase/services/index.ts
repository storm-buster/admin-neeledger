/**
 * Supabase Services Module
 * 
 * This module exports all Supabase service classes and their singleton instances.
 */

// Base service
export { BaseSupabaseService } from './base';

// Project service
export { ProjectService, projectService } from './projectService';

// KYC service
export { KYCService, kycService } from './kycService';

// ACVA service
export { ACVAService, acvaService } from './acvaService';

// Validation service
export { ValidationService, validationService } from './validationService';

// Verification service
export { VerificationService, verificationService } from './verificationService';

// Stats service
export { StatsService, statsService } from './statsService';