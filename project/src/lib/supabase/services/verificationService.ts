/**
 * Verification Service
 * 
 * This service handles all verification process management including
 * verification submissions, cycle tracking, and credit recommendations.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { withRetry } from '../errors';
import { 
  dbVerificationToVerification, 
  verificationToDbVerification 
} from '../models/converters';
import type { Verification } from '../../../types';
import type { DbVerification } from '../models';

export class VerificationService extends BaseSupabaseService<DbVerification> {
  private logger = createServiceLogger('VerificationService');

  constructor() {
    super('verifications');
  }

  /**
   * Get all verifications for the current user
   * @returns Promise<Verification[]>
   */
  async getAllVerifications(): Promise<Verification[]> {
    return this.logger.timeOperation('getAllVerifications', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Get verifications by project ID
   * @param projectId Project ID
   * @returns Promise<Verification[]>
   */
  async getVerificationsByProjectId(projectId: string): Promise<Verification[]> {
    return this.logger.timeOperation('getVerificationsByProjectId', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('project_id', projectId)
        .order('current_cycle', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Get current verification for a project
   * @param projectId Project ID
   * @returns Promise<Verification | null>
   */
  async getCurrentVerification(projectId: string): Promise<Verification | null> {
    return this.logger.timeOperation('getCurrentVerification', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('project_id', projectId)
        .order('current_cycle', { ascending: false })
        .limit(1)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.createSupabaseError('query', 'Failed to fetch current verification', error);
      }

      return dbVerificationToVerification(data);
    });
  }

  /**
   * Create a new verification
   * @param verification Verification data
   * @param userId User ID of the verification submitter
   * @returns Promise<Verification>
   */
  async createVerification(verification: Omit<Verification, 'id'>, userId: string): Promise<Verification> {
    return this.logger.timeOperation('createVerification', async () => {
      return withRetry(async () => {
        const dbVerificationData = verificationToDbVerification({ ...verification, id: '' }, userId);
        
        const { data: newVerification, error } = await this.client
          .from(this.tableName)
          .insert([dbVerificationData])
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to create verification', error);
        }

        this.logger.info('Verification created successfully', { 
          verificationId: newVerification.id,
          projectId: verification.projectId,
          cycle: verification.currentCycle
        });
        
        return dbVerificationToVerification(newVerification);
      });
    });
  }

  /**
   * Update verification status
   * @param projectId Project ID
   * @param cycle Verification cycle
   * @param status New verification status
   * @param verificationReport Optional verification report
   * @param creditsRecommended Optional credits recommendation
   * @param comments Optional reviewer comments
   * @returns Promise<Verification>
   */
  async updateVerificationStatus(
    projectId: string,
    cycle: number,
    status: Verification['status'],
    verificationReport?: string,
    creditsRecommended?: number,
    comments?: string
  ): Promise<Verification> {
    return this.logger.timeOperation('updateVerificationStatus', async () => {
      return withRetry(async () => {
        const updates: any = { 
          status,
          completion_date: ['Approved', 'Rejected'].includes(status) ? new Date().toISOString() : null
        };
        
        if (verificationReport) {
          updates.verification_report = verificationReport;
        }
        
        if (creditsRecommended !== undefined) {
          updates.credits_recommended = creditsRecommended;
        }
        
        if (comments) {
          updates.reviewer_notes = comments;
        }

        const { data: updatedVerification, error } = await this.client
          .from(this.tableName)
          .update(updates)
          .eq('project_id', projectId)
          .eq('current_cycle', cycle)
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to update verification status', error);
        }

        this.logger.info('Verification status updated', { 
          projectId, 
          cycle,
          newStatus: status,
          creditsRecommended: creditsRecommended || 0
        });
        
        return dbVerificationToVerification(updatedVerification);
      });
    });
  }

  /**
   * Approve verification and issue credits
   * @param projectId Project ID
   * @param cycle Verification cycle
   * @param creditsToIssue Number of credits to issue
   * @param verificationReport Verification report
   * @returns Promise<Verification>
   */
  async approveVerificationAndIssueCredits(
    projectId: string,
    cycle: number,
    creditsToIssue: number,
    verificationReport: string
  ): Promise<Verification> {
    return this.logger.timeOperation('approveVerificationAndIssueCredits', async () => {
      return withRetry(async () => {
        // Update verification status
        const verification = await this.updateVerificationStatus(
          projectId,
          cycle,
          'Approved',
          verificationReport,
          creditsToIssue,
          'Credits approved and issued'
        );

        // Update project credits (this would typically be done in a transaction)
        const { error: projectError } = await this.client
          .from('projects')
          .update({ 
            credits_issued: creditsToIssue,
            status: 'Active'
          })
          .eq('id', projectId);

        if (projectError) {
          this.logger.warn('Failed to update project credits', projectError);
          // Don't fail the verification approval for this
        }

        this.logger.info('Verification approved and credits issued', { 
          projectId, 
          cycle,
          creditsIssued: creditsToIssue
        });

        return verification;
      });
    });
  }

  /**
   * Get verifications by status
   * @param status Verification status
   * @returns Promise<Verification[]>
   */
  async getVerificationsByStatus(status: Verification['status']): Promise<Verification[]> {
    return this.logger.timeOperation('getVerificationsByStatus', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications by status', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Get verifications by ACVA
   * @param acvaId ACVA ID
   * @returns Promise<Verification[]>
   */
  async getVerificationsByACVA(acvaId: string): Promise<Verification[]> {
    return this.logger.timeOperation('getVerificationsByACVA', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('acva_id', acvaId)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications by ACVA', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Get verifications by account
   * @param accountId Account ID
   * @returns Promise<Verification[]>
   */
  async getVerificationsByAccount(accountId: string): Promise<Verification[]> {
    return this.logger.timeOperation('getVerificationsByAccount', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('account_id', accountId)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications by account', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Get pending verifications (for review queue)
   * @returns Promise<Verification[]>
   */
  async getPendingVerifications(): Promise<Verification[]> {
    return this.getVerificationsByStatus('Pending');
  }

  /**
   * Get verifications requiring review
   * @returns Promise<Verification[]>
   */
  async getVerificationsRequiringReview(): Promise<Verification[]> {
    return this.logger.timeOperation('getVerificationsRequiringReview', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .in('status', ['Pending', 'In Review'])
        .order('verification_date', { ascending: true }); // Oldest first for review queue

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications requiring review', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }

  /**
   * Assign verification to ACVA
   * @param projectId Project ID
   * @param cycle Verification cycle
   * @param acvaId ACVA ID
   * @returns Promise<Verification>
   */
  async assignVerificationToACVA(projectId: string, cycle: number, acvaId: string): Promise<Verification> {
    return this.logger.timeOperation('assignVerificationToACVA', async () => {
      const { data: updatedVerification, error } = await this.client
        .from(this.tableName)
        .update({ 
          acva_id: acvaId,
          status: 'In Review'
        })
        .eq('project_id', projectId)
        .eq('current_cycle', cycle)
        .select()
        .single();

      if (error) {
        throw this.createSupabaseError('query', 'Failed to assign verification to ACVA', error);
      }

      this.logger.info('Verification assigned to ACVA', { projectId, cycle, acvaId });
      return dbVerificationToVerification(updatedVerification);
    });
  }

  /**
   * Get verification cycle history for a project
   * @param projectId Project ID
   * @returns Promise with verification history
   */
  async getVerificationHistory(projectId: string): Promise<{
    projectId: string;
    totalCycles: number;
    completedCycles: number;
    totalCreditsIssued: number;
    verifications: Verification[];
  }> {
    return this.logger.timeOperation('getVerificationHistory', async () => {
      const verifications = await this.getVerificationsByProjectId(projectId);
      
      const completedVerifications = verifications.filter(v => v.status === 'Approved');
      const totalCreditsIssued = completedVerifications.reduce(
        (sum, v) => sum + v.creditsRecommended, 
        0
      );

      return {
        projectId,
        totalCycles: verifications.length,
        completedCycles: completedVerifications.length,
        totalCreditsIssued,
        verifications
      };
    });
  }

  /**
   * Get verification statistics
   * @returns Promise with verification statistics
   */
  async getVerificationStatistics(): Promise<{
    totalVerifications: number;
    verificationsByStatus: Record<string, number>;
    pendingReviews: number;
    completedVerifications: number;
    totalCreditsRecommended: number;
    averageCreditsPerVerification: number;
    averageProcessingTime: number; // in days
  }> {
    return this.logger.timeOperation('getVerificationStatistics', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('status, credits_recommended, verification_date, completion_date');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verification statistics', error);
      }

      const stats = {
        totalVerifications: data.length,
        verificationsByStatus: {} as Record<string, number>,
        pendingReviews: 0,
        completedVerifications: 0,
        totalCreditsRecommended: 0,
        averageCreditsPerVerification: 0,
        averageProcessingTime: 0
      };

      let totalProcessingTime = 0;
      let completedCount = 0;

      data.forEach(verification => {
        const status = verification.status;
        stats.verificationsByStatus[status] = (stats.verificationsByStatus[status] || 0) + 1;
        
        if (status === 'Pending' || status === 'In Review') {
          stats.pendingReviews++;
        } else if (status === 'Approved') {
          stats.completedVerifications++;
          stats.totalCreditsRecommended += verification.credits_recommended || 0;
        }

        // Calculate processing time for completed verifications
        if (verification.completion_date && verification.verification_date) {
          const verificationDate = new Date(verification.verification_date);
          const completionDate = new Date(verification.completion_date);
          const processingTime = (completionDate.getTime() - verificationDate.getTime()) / (1000 * 60 * 60 * 24);
          totalProcessingTime += processingTime;
          completedCount++;
        }
      });

      if (stats.completedVerifications > 0) {
        stats.averageCreditsPerVerification = stats.totalCreditsRecommended / stats.completedVerifications;
      }

      if (completedCount > 0) {
        stats.averageProcessingTime = totalProcessingTime / completedCount;
      }

      return stats;
    });
  }

  /**
   * Get upcoming verification deadlines
   * @param daysAhead Number of days to look ahead
   * @returns Promise<Verification[]>
   */
  async getUpcomingVerificationDeadlines(daysAhead: number = 30): Promise<Verification[]> {
    return this.logger.timeOperation('getUpcomingVerificationDeadlines', async () => {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + daysAhead);

      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('status', 'Pending')
        .lte('verification_date', futureDate.toISOString())
        .order('verification_date', { ascending: true });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch upcoming verification deadlines', error);
      }

      return data.map(dbVerificationToVerification);
    });
  }
}

// Export singleton instance
export const verificationService = new VerificationService();