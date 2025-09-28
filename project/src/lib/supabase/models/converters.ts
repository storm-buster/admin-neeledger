/**
 * Type Conversion Utilities
 * 
 * This module provides utilities to convert between application types
 * and database types, handling the mapping between different naming conventions.
 */

import type {
  Project,
  Account,
  ACVA,
  Validation,
  Verification,
  DashboardStats,
  Notification,
  ProjectTimeline
} from '../../../types';

import type {
  DbProject,
  DbAccount,
  DbACVA,
  DbValidation,
  DbVerification,
  DbDashboardStats,
  DbNotification,
  DbProjectTimeline
} from './index';

/**
 * Convert database project to application project
 */
export function dbProjectToProject(dbProject: DbProject, timeline?: DbProjectTimeline[]): Project {
  return {
    id: dbProject.id,
    accountId: dbProject.account_id,
    creditsIssued: dbProject.credits_issued,
    startDate: dbProject.start_date,
    riskAssessment: dbProject.risk_assessment,
    bufferCredits: dbProject.buffer_credits,
    country: dbProject.country,
    status: dbProject.status,
    timeline: timeline ? timeline.map(dbTimelineToTimeline) : [],
    metadata: dbProject.metadata
  };
}

/**
 * Convert application project to database project
 */
export function projectToDbProject(project: Project, userId: string): Omit<DbProject, 'id' | 'created_at' | 'updated_at'> {
  return {
    account_id: project.accountId,
    user_id: userId,
    credits_issued: project.creditsIssued,
    start_date: project.startDate,
    risk_assessment: project.riskAssessment,
    buffer_credits: project.bufferCredits,
    country: project.country,
    status: project.status,
    metadata: project.metadata
  };
}

/**
 * Convert database timeline to application timeline
 */
export function dbTimelineToTimeline(dbTimeline: DbProjectTimeline): ProjectTimeline {
  return {
    date: dbTimeline.date,
    event: dbTimeline.event,
    creditsIssued: dbTimeline.credits_issued,
    acvaId: dbTimeline.acva_id,
    status: dbTimeline.status
  };
}

/**
 * Convert application timeline to database timeline
 */
export function timelineToDbTimeline(
  timeline: ProjectTimeline, 
  projectId: string
): Omit<DbProjectTimeline, 'id' | 'created_at' | 'updated_at'> {
  return {
    project_id: projectId,
    date: timeline.date,
    event: timeline.event,
    credits_issued: timeline.creditsIssued,
    acva_id: timeline.acvaId,
    status: timeline.status
  };
}

/**
 * Convert database account to application account
 */
export function dbAccountToAccount(dbAccount: DbAccount, projectIds: string[] = []): Account {
  return {
    id: dbAccount.id,
    companyName: dbAccount.company_name,
    projects: projectIds,
    kycDocument: dbAccount.kyc_document || '',
    accountType: dbAccount.account_type,
    email: dbAccount.email,
    registrationDate: dbAccount.registration_date,
    kycStatus: dbAccount.kyc_status
  };
}

/**
 * Convert application account to database account
 */
export function accountToDbAccount(account: Account, userId: string): Omit<DbAccount, 'id' | 'created_at' | 'updated_at'> {
  return {
    user_id: userId,
    company_name: account.companyName,
    kyc_document: account.kycDocument,
    account_type: account.accountType,
    email: account.email,
    registration_date: account.registrationDate,
    kyc_status: account.kycStatus
  };
}

/**
 * Convert database ACVA to application ACVA
 */
export function dbACVAToACVA(dbACVA: DbACVA, projectIds: string[] = []): ACVA {
  return {
    id: dbACVA.id,
    agencyName: dbACVA.agency_name,
    country: dbACVA.country,
    projectsAssigned: projectIds,
    status: dbACVA.status,
    accreditationDocs: dbACVA.accreditation_docs,
    contactInfo: dbACVA.contact_info
  };
}

/**
 * Convert application ACVA to database ACVA
 */
export function acvaToDbACVA(acva: ACVA, userId?: string): Omit<DbACVA, 'id' | 'created_at' | 'updated_at'> {
  return {
    user_id: userId,
    agency_name: acva.agencyName,
    country: acva.country,
    status: acva.status,
    accreditation_docs: acva.accreditationDocs,
    contact_info: acva.contactInfo
  };
}

/**
 * Convert database validation to application validation
 */
export function dbValidationToValidation(dbValidation: DbValidation): Validation {
  return {
    projectId: dbValidation.project_id,
    accountId: dbValidation.account_id,
    startDate: dbValidation.start_date,
    pddDocument: dbValidation.pdd_document,
    validationReport: dbValidation.validation_report,
    acvaId: dbValidation.acva_id,
    status: dbValidation.status,
    submissionDate: dbValidation.submission_date
  };
}

/**
 * Convert application validation to database validation
 */
export function validationToDbValidation(
  validation: Validation, 
  userId: string
): Omit<DbValidation, 'id' | 'created_at' | 'updated_at'> {
  return {
    project_id: validation.projectId,
    account_id: validation.accountId,
    user_id: userId,
    acva_id: validation.acvaId,
    start_date: validation.startDate,
    submission_date: validation.submissionDate,
    pdd_document: validation.pddDocument,
    validation_report: validation.validationReport,
    status: validation.status
  };
}

/**
 * Convert database verification to application verification
 */
export function dbVerificationToVerification(dbVerification: DbVerification): Verification {
  return {
    projectId: dbVerification.project_id,
    accountId: dbVerification.account_id,
    cyclesDone: dbVerification.cycles_done,
    currentCycle: dbVerification.current_cycle,
    acvaId: dbVerification.acva_id,
    verificationReport: dbVerification.verification_report,
    creditsRecommended: dbVerification.credits_recommended,
    bufferCreditsDeducted: dbVerification.buffer_credits_deducted,
    status: dbVerification.status,
    verificationDate: dbVerification.verification_date
  };
}

/**
 * Convert application verification to database verification
 */
export function verificationToDbVerification(
  verification: Verification, 
  userId: string
): Omit<DbVerification, 'id' | 'created_at' | 'updated_at'> {
  return {
    project_id: verification.projectId,
    account_id: verification.accountId,
    user_id: userId,
    acva_id: verification.acvaId,
    cycles_done: verification.cyclesDone,
    current_cycle: verification.currentCycle,
    verification_date: verification.verificationDate,
    verification_report: verification.verificationReport,
    credits_recommended: verification.creditsRecommended,
    buffer_credits_deducted: verification.bufferCreditsDeducted,
    status: verification.status
  };
}

/**
 * Convert database stats to application stats
 */
export function dbStatsToStats(dbStats: DbDashboardStats): DashboardStats {
  return {
    totalProjects: dbStats.total_projects,
    totalCarbonRemoved: dbStats.total_carbon_removed,
    totalCreditsIssued: dbStats.total_credits_issued,
    totalBufferCredits: dbStats.total_buffer_credits
  };
}

/**
 * Convert database notification to application notification
 */
export function dbNotificationToNotification(dbNotification: DbNotification): Notification {
  return {
    id: dbNotification.id,
    type: dbNotification.type,
    message: dbNotification.message,
    count: dbNotification.count,
    timestamp: dbNotification.created_at
  };
}

/**
 * Convert application notification to database notification
 */
export function notificationToDbNotification(
  notification: Notification, 
  userId: string
): Omit<DbNotification, 'id' | 'created_at' | 'updated_at'> {
  return {
    user_id: userId,
    type: notification.type,
    title: notification.message, // Use message as title for now
    message: notification.message,
    count: notification.count,
    is_read: false,
    priority: 'medium' // Default priority
  };
}

/**
 * Utility to safely convert dates
 */
export function safeDate(date: string | Date | null | undefined): string {
  if (!date) return new Date().toISOString();
  if (typeof date === 'string') return date;
  return date.toISOString();
}

/**
 * Utility to convert snake_case to camelCase
 */
export function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Utility to convert camelCase to snake_case
 */
export function camelToSnake(str: string): string {
  return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
}

/**
 * Generic converter for objects with snake_case to camelCase
 */
export function convertKeysToCamelCase<T>(obj: any): T {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(convertKeysToCamelCase) as T;
  }
  
  const converted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const camelKey = snakeToCamel(key);
    converted[camelKey] = convertKeysToCamelCase(value);
  }
  
  return converted;
}

/**
 * Generic converter for objects with camelCase to snake_case
 */
export function convertKeysToSnakeCase<T>(obj: any): T {
  if (obj === null || typeof obj !== 'object') return obj;
  
  if (Array.isArray(obj)) {
    return obj.map(convertKeysToSnakeCase) as T;
  }
  
  const converted: any = {};
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = camelToSnake(key);
    converted[snakeKey] = convertKeysToSnakeCase(value);
  }
  
  return converted;
}