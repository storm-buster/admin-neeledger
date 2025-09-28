/**
 * Supabase Data Model Interfaces
 * 
 * This module contains TypeScript interfaces that match the Supabase database schema.
 * These interfaces extend the existing application types with database-specific fields.
 */

// Base interface for all database entities
export interface BaseEntity {
  id: string;
  created_at: string;
  updated_at: string;
}

// User profile interface (extends Supabase auth.users)
export interface Profile extends BaseEntity {
  user_id: string; // References auth.users.id
  email: string;
  full_name?: string;
  avatar_url?: string;
  role: 'admin' | 'user' | 'viewer';
  company_id?: string;
}

// Project interface for database
export interface DbProject extends BaseEntity {
  account_id: string;
  user_id: string; // Owner of the project
  credits_issued: number;
  start_date: string;
  risk_assessment: 'Low' | 'Medium' | 'High';
  buffer_credits: number;
  country: string;
  status: 'Active' | 'Pending' | 'Completed' | 'Suspended';
  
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

// Project timeline interface (separate table)
export interface DbProjectTimeline extends BaseEntity {
  project_id: string;
  date: string;
  event: string;
  credits_issued?: number;
  acva_id?: string;
  status: 'Completed' | 'Pending';
}

// Account/Company interface for database
export interface DbAccount extends BaseEntity {
  user_id: string; // Owner of the account
  company_name: string;
  kyc_document?: string;
  account_type: 'Project Proponent' | 'Trader';
  email: string;
  registration_date: string;
  kyc_status: 'Done' | 'Pending' | 'In Process' | 'Rejected';
  
  // Additional fields for database
  phone?: string;
  address?: string;
  website?: string;
  description?: string;
}

// ACVA (Accredited Carbon Verification Agency) interface
export interface DbACVA extends BaseEntity {
  user_id?: string; // Optional - if ACVA has a user account
  agency_name: string;
  country: string;
  status: 'Active' | 'Pending' | 'Suspended' | 'Revoked';
  accreditation_docs: string[];
  
  // Contact information stored as JSONB
  contact_info: {
    email: string;
    phone: string;
    address?: string;
    website?: string;
  };
  
  // Additional fields
  accreditation_number?: string;
  accreditation_expiry?: string;
  specializations?: string[];
}

// Project-ACVA assignment table (many-to-many relationship)
export interface DbProjectACVA extends BaseEntity {
  project_id: string;
  acva_id: string;
  assigned_date: string;
  assignment_type: 'validation' | 'verification';
  status: 'Active' | 'Completed' | 'Cancelled';
}

// Validation interface for database
export interface DbValidation extends BaseEntity {
  project_id: string;
  account_id: string;
  user_id: string; // User who submitted the validation
  acva_id: string;
  start_date: string;
  submission_date: string;
  pdd_document: string;
  validation_report?: string;
  status: 'Pending' | 'In Review' | 'Approved' | 'Rejected' | 'Revision Required';
  
  // Additional fields
  comments?: string;
  reviewer_notes?: string;
  completion_date?: string;
}

// Verification interface for database
export interface DbVerification extends BaseEntity {
  project_id: string;
  account_id: string;
  user_id: string; // User who submitted the verification
  acva_id: string;
  cycles_done: number;
  current_cycle: number;
  verification_date: string;
  verification_report?: string;
  credits_recommended: number;
  buffer_credits_deducted: number;
  status: 'Pending' | 'In Review' | 'Approved' | 'Rejected' | 'Revision Required';
  
  // Additional fields
  monitoring_period_start?: string;
  monitoring_period_end?: string;
  comments?: string;
  reviewer_notes?: string;
  completion_date?: string;
}

// Dashboard statistics (computed view or materialized view)
export interface DbDashboardStats {
  total_projects: number;
  total_carbon_removed: number;
  total_credits_issued: number;
  total_buffer_credits: number;
  active_projects: number;
  pending_validations: number;
  pending_verifications: number;
  last_updated: string;
}

// Notification interface for database
export interface DbNotification extends BaseEntity {
  user_id: string;
  type: 'kyc' | 'validation' | 'verification' | 'credits' | 'system';
  title: string;
  message: string;
  count?: number;
  is_read: boolean;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  
  // Optional metadata
  related_entity_type?: 'project' | 'account' | 'validation' | 'verification';
  related_entity_id?: string;
  action_url?: string;
}

// XAI (Explainable AI) results interface
export interface DbXAIResult extends BaseEntity {
  project_id: string;
  verification_id?: string;
  user_id: string;
  
  // AI analysis results stored as JSONB
  analysis_results: {
    claimed: number;
    predicted: number;
    confidence: number;
    feature_importance: {
      canopy_density: number;
      tree_heights: number;
      satellite_imagery: number;
      other: number;
    };
  };
  
  // Liveness detection results
  liveness_results?: {
    movement_score: number;
    lip_sync_score: number;
    liveness_score: number;
    authenticity: 'Pass' | 'Fail';
  };
  
  // Decision and recommendations
  decision_category: 'Auto Pre-approve' | 'ACVA Manual Review' | 'Field Audit';
  tree_count: number;
  canopy_cover: number;
  co2_tonnes: number;
  uncertainty: number;
  
  // Processing metadata
  processing_status: 'Pending' | 'Processing' | 'Completed' | 'Failed';
  processing_started_at?: string;
  processing_completed_at?: string;
  error_message?: string;
}

// File upload interface for document management
export interface DbFileUpload extends BaseEntity {
  user_id: string;
  original_filename: string;
  stored_filename: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  file_type: 'document' | 'image' | 'video' | 'other';
  
  // Related entity information
  related_entity_type?: 'project' | 'account' | 'validation' | 'verification' | 'acva';
  related_entity_id?: string;
  
  // File metadata
  description?: string;
  is_public: boolean;
  download_count: number;
}

// Audit log interface for tracking changes
export interface DbAuditLog extends BaseEntity {
  user_id: string;
  entity_type: string;
  entity_id: string;
  action: 'create' | 'update' | 'delete' | 'view';
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
}