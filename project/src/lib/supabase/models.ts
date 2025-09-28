/**
 * Supabase Database Model Interfaces
 * 
 * This module contains TypeScript interfaces that match the Supabase database schema.
 * These interfaces are used for type-safe database operations and include database-specific
 * fields like created_at, updated_at, and user_id for Row Level Security.
 */

/**
 * Base entity interface with common database fields
 */
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string; // For Row Level Security
}

/**
 * User profile interface for Supabase auth.users extension
 */
export interface Profile extends BaseEntity {
  email: string;
  full_name?: string;
  avatar_url?: string;
  company_name?: string;
  role: 'admin' | 'user' | 'viewer';
}

/**
 * Project interface for database operations
 */
export interface DbProject extends BaseEntity {
  account_id: string;
  credits_issued: number;
  start_date: string;
  risk_assessment: 'Low' | 'Medium' | 'High';
  buffer_credits: number;
  country: string;
  status: 'Active' | 'Pending' | 'Completed';
  // Metadata stored as JSONB
  metadata: {
    area: number;
    methodology: string;
    documentation: string[];
    ownership: string;
    coordinates: { lat: number; lng: number };
    summary?: string;
    location?: string;
  };
}

/**
 * Project timeline interface for separate timeline table
 */
export interface DbProjectTimeline extends BaseEntity {
  project_id: string;
  date: string;
  event: string;
  credits_issued?: number;
  acva_id?: string;
  status: 'Completed' | 'Pending';
}

/**
 * Account interface for KYC accounts
 */
export interface DbAccount extends BaseEntity {
  company_name: string;
  kyc_document: string;
  account_type: 'Project Proponent' | 'Trader';
  email: string;
  registration_date: string;
  kyc_status: 'Done' | 'Pending' | 'In Process';
}

/**
 * ACVA (Accredited Carbon Verification Agency) interface
 */
export interface DbACVA extends BaseEntity {
  agency_name: string;
  country: string;
  status: 'Active' | 'Pending' | 'Suspended';
  accreditation_docs: string[];
  contact_info: {
    email: string;
    phone: string;
  };
}

/**
 * Junction table for ACVA-Project assignments
 */
export interface DbProjectACVA extends BaseEntity {
  project_id: string;
  acva_id: string;
  assigned_date: string;
  status: 'Active' | 'Completed' | 'Cancelled';
}

/**
 * Validation interface
 */
export interface DbValidation extends BaseEntity {
  project_id: string;
  account_id: string;
  start_date: string;
  pdd_document: string;
  validation_report?: string;
  acva_id: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  submission_date: string;
}

/**
 * Verification interface
 */
export interface DbVerification extends BaseEntity {
  project_id: string;
  account_id: string;
  cycles_done: number;
  current_cycle: number;
  acva_id: string;
  verification_report?: string;
  credits_recommended: number;
  buffer_credits_deducted: number;
  status: 'Pending' | 'Approved' | 'Rejected';
  verification_date: string;
}

/**
 * Dashboard statistics interface (computed view or aggregated data)
 */
export interface DbDashboardStats {
  total_projects: number;
  total_carbon_removed: number;
  total_credits_issued: number;
  total_buffer_credits: number;
  computed_at: string;
  user_id: string; // For user-specific stats
}

/**
 * Notification interface
 */
export interface DbNotification extends BaseEntity {
  type: 'kyc' | 'validation' | 'verification' | 'credits';
  message: string;
  count?: number;
  read: boolean;
  expires_at?: string;
}

/**
 * XAI Result interface for AI analysis results
 */
export interface DbXAIResult extends BaseEntity {
  project_id: string;
  verification_id?: string;
  claimed: number;
  predicted: number;
  confidence: number;
  feature_importance: {
    canopyDensity: number;
    treeHeights: number;
    satelliteImagery: number;
    other: number;
  };
  tree_count: number;
  canopy_cover: number;
  co2_tonnes: number;
  uncertainty: number;
  liveness: {
    movementScore: number;
    lipSyncScore: number;
    livenessScore: number;
    authenticity: 'Pass' | 'Fail';
  };
  decision_category: 'Auto Pre-approve' | 'ACVA Manual Review' | 'Field Audit';
  analysis_date: string;
}

/**
 * File upload interface for document management
 */
export interface DbFileUpload extends BaseEntity {
  filename: string;
  original_name: string;
  file_size: number;
  mime_type: string;
  storage_path: string;
  related_entity_type: 'project' | 'account' | 'acva' | 'validation' | 'verification';
  related_entity_id: string;
  upload_status: 'pending' | 'completed' | 'failed';
}

/**
 * Audit log interface for tracking changes
 */
export interface DbAuditLog extends BaseEntity {
  table_name: string;
  record_id: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  changed_fields?: string[];
}

/**
 * Type converters for transforming between UI types and database types
 */
export class TypeConverters {
  /**
   * Convert database project to UI project format
   */
  static dbProjectToProject(dbProject: DbProject, timeline?: DbProjectTimeline[]): import('../../types').Project {
    return {
      id: dbProject.id,
      accountId: dbProject.account_id,
      creditsIssued: dbProject.credits_issued,
      startDate: dbProject.start_date,
      riskAssessment: dbProject.risk_assessment,
      bufferCredits: dbProject.buffer_credits,
      country: dbProject.country,
      status: dbProject.status,
      timeline: timeline?.map(t => ({
        date: t.date,
        event: t.event,
        creditsIssued: t.credits_issued,
        acvaId: t.acva_id,
        status: t.status
      })) || [],
      metadata: dbProject.metadata
    };
  }

  /**
   * Convert UI project to database project format
   */
  static projectToDbProject(project: Partial<import('../../types').Project>, userId: string): Partial<DbProject> {
    return {
      account_id: project.accountId,
      credits_issued: project.creditsIssued,
      start_date: project.startDate,
      risk_assessment: project.riskAssessment,
      buffer_credits: project.bufferCredits,
      country: project.country,
      status: project.status,
      metadata: project.metadata,
      user_id: userId
    };
  }

  /**
   * Convert database account to UI account format
   */
  static dbAccountToAccount(dbAccount: DbAccount, projectIds: string[] = []): import('../../types').Account {
    return {
      id: dbAccount.id,
      companyName: dbAccount.company_name,
      projects: projectIds,
      kycDocument: dbAccount.kyc_document,
      accountType: dbAccount.account_type,
      email: dbAccount.email,
      registrationDate: dbAccount.registration_date,
      kycStatus: dbAccount.kyc_status
    };
  }

  /**
   * Convert UI account to database account format
   */
  static accountToDbAccount(account: Partial<import('../../types').Account>, userId: string): Partial<DbAccount> {
    return {
      company_name: account.companyName,
      kyc_document: account.kycDocument,
      account_type: account.accountType,
      email: account.email,
      registration_date: account.registrationDate,
      kyc_status: account.kycStatus,
      user_id: userId
    };
  }

  /**
   * Convert database ACVA to UI ACVA format
   */
  static dbACVAToACVA(dbACVA: DbACVA, projectIds: string[] = []): import('../../types').ACVA {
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
   * Convert UI ACVA to database ACVA format
   */
  static acvaToDbACVA(acva: Partial<import('../../types').ACVA>, userId: string): Partial<DbACVA> {
    return {
      agency_name: acva.agencyName,
      country: acva.country,
      status: acva.status,
      accreditation_docs: acva.accreditationDocs,
      contact_info: acva.contactInfo,
      user_id: userId
    };
  }

  /**
   * Convert database validation to UI validation format
   */
  static dbValidationToValidation(dbValidation: DbValidation): import('../../types').Validation {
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
   * Convert UI validation to database validation format
   */
  static validationToDbValidation(validation: Partial<import('../../types').Validation>, userId: string): Partial<DbValidation> {
    return {
      project_id: validation.projectId,
      account_id: validation.accountId,
      start_date: validation.startDate,
      pdd_document: validation.pddDocument,
      validation_report: validation.validationReport,
      acva_id: validation.acvaId,
      status: validation.status,
      submission_date: validation.submissionDate,
      user_id: userId
    };
  }

  /**
   * Convert database verification to UI verification format
   */
  static dbVerificationToVerification(dbVerification: DbVerification): import('../../types').Verification {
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
   * Convert UI verification to database verification format
   */
  static verificationToDbVerification(verification: Partial<import('../../types').Verification>, userId: string): Partial<DbVerification> {
    return {
      project_id: verification.projectId,
      account_id: verification.accountId,
      cycles_done: verification.cyclesDone,
      current_cycle: verification.currentCycle,
      acva_id: verification.acvaId,
      verification_report: verification.verificationReport,
      credits_recommended: verification.creditsRecommended,
      buffer_credits_deducted: verification.bufferCreditsDeducted,
      status: verification.status,
      verification_date: verification.verificationDate,
      user_id: userId
    };
  }

  /**
   * Convert database stats to UI stats format
   */
  static dbStatsToStats(dbStats: DbDashboardStats): import('../../types').DashboardStats {
    return {
      totalProjects: dbStats.total_projects,
      totalCarbonRemoved: dbStats.total_carbon_removed,
      totalCreditsIssued: dbStats.total_credits_issued,
      totalBufferCredits: dbStats.total_buffer_credits
    };
  }

  /**
   * Convert database notification to UI notification format
   */
  static dbNotificationToNotification(dbNotification: DbNotification): import('../../types').Notification {
    return {
      id: dbNotification.id,
      type: dbNotification.type,
      message: dbNotification.message,
      count: dbNotification.count,
      timestamp: dbNotification.created_at
    };
  }
}