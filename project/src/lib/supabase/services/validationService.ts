/**
 * Validation Service
 * 
 * This service handles all validation process management including
 * validation submissions, status tracking, and workflow management.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { withRetry } from '../errors';
import { 
  dbValidationToValidation, 
  validationToDbValidation 
} from '../models/converters';
import type { Validation } from '../../../types';
import type { DbValidation } from '../models';

export class ValidationService extends BaseSupabaseService<DbValidation> {
  private logger = createServiceLogger('ValidationService');

  constructor() {
    super('validations');
  }

  /**
   * Get all validations for the current user
   * @returns Promise<Validation[]>
   */
  async getAllValidations(): Promise<Validation[]> {
    return this.logger.timeOperation('getAllValidations', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validations', error);
      }

      return data.map(dbValidationToValidation);
    });
  }

  /**
   * Get a validation by project ID
   * @param projectId Project ID
   * @returns Promise<Validation | null>
   */
  async getValidationByProjectId(projectId: string): Promise<Validation | null> {
    return this.logger.timeOperation('getValidationByProjectId', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('project_id', projectId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.createSupabaseError('query', 'Failed to fetch validation', error);
      }

      return dbValidationToValidation(data);
    });
  }

  /**
   * Create a new validation
   * @param validation Validation data
   * @param userId User ID of the validation submitter
   * @returns Promise<Validation>
   */
  async createValidation(validation: Omit<Validation, 'id'>, userId: string): Promise<Validation> {
    return this.logger.timeOperation('createValidation', async () => {
      return withRetry(async () => {
        const dbValidationData = validationToDbValidation({ ...validation, id: '' }, userId);
        
        const { data: newValidation, error } = await this.client
          .from(this.tableName)
          .insert([dbValidationData])
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to create validation', error);
        }

        this.logger.info('Validation created successfully', { 
          validationId: newValidation.id,
          projectId: validation.projectId 
        });
        
        return dbValidationToValidation(newValidation);
      });
    });
  }

  /**
   * Update validation status
   * @param projectId Project ID
   * @param status New validation status
   * @param validationReport Optional validation report
   * @param comments Optional reviewer comments
   * @returns Promise<Validation>
   */
  async updateValidationStatus(
    projectId: string,
    status: Validation['status'],
    validationReport?: string,
    comments?: string
  ): Promise<Validation> {
    return this.logger.timeOperation('updateValidationStatus', async () => {
      return withRetry(async () => {
        const updates: any = { 
          status,
          completion_date: ['Approved', 'Rejected'].includes(status) ? new Date().toISOString() : null
        };
        
        if (validationReport) {
          updates.validation_report = validationReport;
        }
        
        if (comments) {
          updates.reviewer_notes = comments;
        }

        const { data: updatedValidation, error } = await this.client
          .from(this.tableName)
          .update(updates)
          .eq('project_id', projectId)
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to update validation status', error);
        }

        this.logger.info('Validation status updated', { 
          projectId, 
          newStatus: status,
          hasReport: !!validationReport 
        });
        
        return dbValidationToValidation(updatedValidation);
      });
    });
  }

  /**
   * Get validations by status
   * @param status Validation status
   * @returns Promise<Validation[]>
   */
  async getValidationsByStatus(status: Validation['status']): Promise<Validation[]> {
    return this.logger.timeOperation('getValidationsByStatus', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validations by status', error);
      }

      return data.map(dbValidationToValidation);
    });
  }

  /**
   * Get validations by ACVA
   * @param acvaId ACVA ID
   * @returns Promise<Validation[]>
   */
  async getValidationsByACVA(acvaId: string): Promise<Validation[]> {
    return this.logger.timeOperation('getValidationsByACVA', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('acva_id', acvaId)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validations by ACVA', error);
      }

      return data.map(dbValidationToValidation);
    });
  }

  /**
   * Get validations by account
   * @param accountId Account ID
   * @returns Promise<Validation[]>
   */
  async getValidationsByAccount(accountId: string): Promise<Validation[]> {
    return this.logger.timeOperation('getValidationsByAccount', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('account_id', accountId)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validations by account', error);
      }

      return data.map(dbValidationToValidation);
    });
  }

  /**
   * Get pending validations (for review queue)
   * @returns Promise<Validation[]>
   */
  async getPendingValidations(): Promise<Validation[]> {
    return this.getValidationsByStatus('Pending');
  }

  /**
   * Get validations requiring review
   * @returns Promise<Validation[]>
   */
  async getValidationsRequiringReview(): Promise<Validation[]> {
    return this.logger.timeOperation('getValidationsRequiringReview', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .in('status', ['Pending', 'In Review'])
        .order('submission_date', { ascending: true }); // Oldest first for review queue

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validations requiring review', error);
      }

      return data.map(dbValidationToValidation);
    });
  }

  /**
   * Assign validation to ACVA
   * @param projectId Project ID
   * @param acvaId ACVA ID
   * @returns Promise<Validation>
   */
  async assignValidationToACVA(projectId: string, acvaId: string): Promise<Validation> {
    return this.logger.timeOperation('assignValidationToACVA', async () => {
      const { data: updatedValidation, error } = await this.client
        .from(this.tableName)
        .update({ 
          acva_id: acvaId,
          status: 'In Review'
        })
        .eq('project_id', projectId)
        .select()
        .single();

      if (error) {
        throw this.createSupabaseError('query', 'Failed to assign validation to ACVA', error);
      }

      this.logger.info('Validation assigned to ACVA', { projectId, acvaId });
      return dbValidationToValidation(updatedValidation);
    });
  }

  /**
   * Get validation statistics
   * @returns Promise with validation statistics
   */
  async getValidationStatistics(): Promise<{
    totalValidations: number;
    validationsByStatus: Record<string, number>;
    pendingReviews: number;
    completedValidations: number;
    averageProcessingTime: number; // in days
  }> {
    return this.logger.timeOperation('getValidationStatistics', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('status, submission_date, completion_date');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validation statistics', error);
      }

      const stats = {
        totalValidations: data.length,
        validationsByStatus: {} as Record<string, number>,
        pendingReviews: 0,
        completedValidations: 0,
        averageProcessingTime: 0
      };

      let totalProcessingTime = 0;
      let completedCount = 0;

      data.forEach(validation => {
        const status = validation.status;
        stats.validationsByStatus[status] = (stats.validationsByStatus[status] || 0) + 1;
        
        if (status === 'Pending' || status === 'In Review') {
          stats.pendingReviews++;
        } else if (status === 'Approved') {
          stats.completedValidations++;
        }

        // Calculate processing time for completed validations
        if (validation.completion_date && validation.submission_date) {
          const submissionDate = new Date(validation.submission_date);
          const completionDate = new Date(validation.completion_date);
          const processingTime = (completionDate.getTime() - submissionDate.getTime()) / (1000 * 60 * 60 * 24);
          totalProcessingTime += processingTime;
          completedCount++;
        }
      });

      if (completedCount > 0) {
        stats.averageProcessingTime = totalProcessingTime / completedCount;
      }

      return stats;
    });
  }
}

// Export singleton instance
export const validationService = new ValidationService();