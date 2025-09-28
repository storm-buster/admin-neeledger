/**
 * Stats Service
 * 
 * This service handles dashboard statistics calculation and aggregation
 * from various data sources including projects, validations, verifications, and accounts.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { dbStatsToStats } from '../models/converters';
import type { DashboardStats } from '../../../types';
import type { DbDashboardStats } from '../models';

export class StatsService extends BaseSupabaseService<any> {
  private logger = createServiceLogger('StatsService');

  constructor() {
    super('dashboard_stats'); // This could be a materialized view
  }

  /**
   * Get real-time dashboard statistics
   * @returns Promise<DashboardStats>
   */
  async getDashboardStats(): Promise<DashboardStats> {
    return this.logger.timeOperation('getDashboardStats', async () => {
      // Calculate stats from multiple tables in parallel
      const [
        projectStats,
        creditStats,
        validationStats,
        verificationStats
      ] = await Promise.all([
        this.getProjectStatistics(),
        this.getCreditStatistics(),
        this.getValidationStatistics(),
        this.getVerificationStatistics()
      ]);

      const dashboardStats: DashboardStats = {
        totalProjects: projectStats.totalProjects,
        totalCarbonRemoved: creditStats.totalCarbonRemoved,
        totalCreditsIssued: creditStats.totalCreditsIssued,
        totalBufferCredits: creditStats.totalBufferCredits
      };

      this.logger.info('Dashboard stats calculated', dashboardStats);
      return dashboardStats;
    });
  }

  /**
   * Get project statistics
   * @returns Promise with project statistics
   */
  async getProjectStatistics(): Promise<{
    totalProjects: number;
    activeProjects: number;
    pendingProjects: number;
    completedProjects: number;
    projectsByStatus: Record<string, number>;
    projectsByCountry: Record<string, number>;
    projectsByRisk: Record<string, number>;
  }> {
    return this.logger.timeOperation('getProjectStatistics', async () => {
      const { data, error } = await this.client
        .from('projects')
        .select('status, country, risk_assessment');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch project statistics', error);
      }

      const stats = {
        totalProjects: data.length,
        activeProjects: 0,
        pendingProjects: 0,
        completedProjects: 0,
        projectsByStatus: {} as Record<string, number>,
        projectsByCountry: {} as Record<string, number>,
        projectsByRisk: {} as Record<string, number>
      };

      data.forEach(project => {
        // Count by status
        const status = project.status;
        stats.projectsByStatus[status] = (stats.projectsByStatus[status] || 0) + 1;
        
        if (status === 'Active') stats.activeProjects++;
        else if (status === 'Pending') stats.pendingProjects++;
        else if (status === 'Completed') stats.completedProjects++;

        // Count by country
        const country = project.country;
        stats.projectsByCountry[country] = (stats.projectsByCountry[country] || 0) + 1;

        // Count by risk assessment
        const risk = project.risk_assessment;
        stats.projectsByRisk[risk] = (stats.projectsByRisk[risk] || 0) + 1;
      });

      return stats;
    });
  }

  /**
   * Get credit statistics
   * @returns Promise with credit statistics
   */
  async getCreditStatistics(): Promise<{
    totalCreditsIssued: number;
    totalBufferCredits: number;
    totalCarbonRemoved: number;
    creditsByProject: Array<{ projectId: string; credits: number; bufferCredits: number }>;
    averageCreditsPerProject: number;
  }> {
    return this.logger.timeOperation('getCreditStatistics', async () => {
      const { data, error } = await this.client
        .from('projects')
        .select('id, credits_issued, buffer_credits');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch credit statistics', error);
      }

      const totalCreditsIssued = data.reduce((sum, p) => sum + (p.credits_issued || 0), 0);
      const totalBufferCredits = data.reduce((sum, p) => sum + (p.buffer_credits || 0), 0);
      
      // Assuming 1 credit = 1 tonne CO2 equivalent
      const totalCarbonRemoved = totalCreditsIssued;

      const creditsByProject = data.map(project => ({
        projectId: project.id,
        credits: project.credits_issued || 0,
        bufferCredits: project.buffer_credits || 0
      }));

      const averageCreditsPerProject = data.length > 0 ? totalCreditsIssued / data.length : 0;

      return {
        totalCreditsIssued,
        totalBufferCredits,
        totalCarbonRemoved,
        creditsByProject,
        averageCreditsPerProject
      };
    });
  }

  /**
   * Get validation statistics
   * @returns Promise with validation statistics
   */
  async getValidationStatistics(): Promise<{
    totalValidations: number;
    pendingValidations: number;
    approvedValidations: number;
    rejectedValidations: number;
    validationsByStatus: Record<string, number>;
    averageValidationTime: number; // in days
  }> {
    return this.logger.timeOperation('getValidationStatistics', async () => {
      const { data, error } = await this.client
        .from('validations')
        .select('status, submission_date, completion_date');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch validation statistics', error);
      }

      const stats = {
        totalValidations: data.length,
        pendingValidations: 0,
        approvedValidations: 0,
        rejectedValidations: 0,
        validationsByStatus: {} as Record<string, number>,
        averageValidationTime: 0
      };

      let totalValidationTime = 0;
      let completedValidations = 0;

      data.forEach(validation => {
        const status = validation.status;
        stats.validationsByStatus[status] = (stats.validationsByStatus[status] || 0) + 1;
        
        if (status === 'Pending' || status === 'In Review') {
          stats.pendingValidations++;
        } else if (status === 'Approved') {
          stats.approvedValidations++;
        } else if (status === 'Rejected') {
          stats.rejectedValidations++;
        }

        // Calculate validation time for completed validations
        if (validation.completion_date && validation.submission_date) {
          const submissionDate = new Date(validation.submission_date);
          const completionDate = new Date(validation.completion_date);
          const validationTime = (completionDate.getTime() - submissionDate.getTime()) / (1000 * 60 * 60 * 24);
          totalValidationTime += validationTime;
          completedValidations++;
        }
      });

      if (completedValidations > 0) {
        stats.averageValidationTime = totalValidationTime / completedValidations;
      }

      return stats;
    });
  }

  /**
   * Get verification statistics
   * @returns Promise with verification statistics
   */
  async getVerificationStatistics(): Promise<{
    totalVerifications: number;
    pendingVerifications: number;
    approvedVerifications: number;
    rejectedVerifications: number;
    verificationsByStatus: Record<string, number>;
    totalCreditsFromVerifications: number;
    averageVerificationTime: number; // in days
  }> {
    return this.logger.timeOperation('getVerificationStatistics', async () => {
      const { data, error } = await this.client
        .from('verifications')
        .select('status, credits_recommended, verification_date, completion_date');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch verification statistics', error);
      }

      const stats = {
        totalVerifications: data.length,
        pendingVerifications: 0,
        approvedVerifications: 0,
        rejectedVerifications: 0,
        verificationsByStatus: {} as Record<string, number>,
        totalCreditsFromVerifications: 0,
        averageVerificationTime: 0
      };

      let totalVerificationTime = 0;
      let completedVerifications = 0;

      data.forEach(verification => {
        const status = verification.status;
        stats.verificationsByStatus[status] = (stats.verificationsByStatus[status] || 0) + 1;
        
        if (status === 'Pending' || status === 'In Review') {
          stats.pendingVerifications++;
        } else if (status === 'Approved') {
          stats.approvedVerifications++;
          stats.totalCreditsFromVerifications += verification.credits_recommended || 0;
        } else if (status === 'Rejected') {
          stats.rejectedVerifications++;
        }

        // Calculate verification time for completed verifications
        if (verification.completion_date && verification.verification_date) {
          const verificationDate = new Date(verification.verification_date);
          const completionDate = new Date(verification.completion_date);
          const verificationTime = (completionDate.getTime() - verificationDate.getTime()) / (1000 * 60 * 60 * 24);
          totalVerificationTime += verificationTime;
          completedVerifications++;
        }
      });

      if (completedVerifications > 0) {
        stats.averageVerificationTime = totalVerificationTime / completedVerifications;
      }

      return stats;
    });
  }

  /**
   * Get account statistics
   * @returns Promise with account statistics
   */
  async getAccountStatistics(): Promise<{
    totalAccounts: number;
    accountsByType: Record<string, number>;
    accountsByKYCStatus: Record<string, number>;
    pendingKYCs: number;
    completedKYCs: number;
  }> {
    return this.logger.timeOperation('getAccountStatistics', async () => {
      const { data, error } = await this.client
        .from('accounts')
        .select('account_type, kyc_status');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch account statistics', error);
      }

      const stats = {
        totalAccounts: data.length,
        accountsByType: {} as Record<string, number>,
        accountsByKYCStatus: {} as Record<string, number>,
        pendingKYCs: 0,
        completedKYCs: 0
      };

      data.forEach(account => {
        // Count by account type
        const type = account.account_type;
        stats.accountsByType[type] = (stats.accountsByType[type] || 0) + 1;

        // Count by KYC status
        const kycStatus = account.kyc_status;
        stats.accountsByKYCStatus[kycStatus] = (stats.accountsByKYCStatus[kycStatus] || 0) + 1;
        
        if (kycStatus === 'Pending' || kycStatus === 'In Process') {
          stats.pendingKYCs++;
        } else if (kycStatus === 'Done') {
          stats.completedKYCs++;
        }
      });

      return stats;
    });
  }

  /**
   * Get ACVA statistics
   * @returns Promise with ACVA statistics
   */
  async getACVAStatistics(): Promise<{
    totalACVAs: number;
    activeACVAs: number;
    acvasByStatus: Record<string, number>;
    acvasByCountry: Record<string, number>;
    totalAssignments: number;
    averageProjectsPerACVA: number;
  }> {
    return this.logger.timeOperation('getACVAStatistics', async () => {
      // Get ACVA data
      const { data: acvaData, error: acvaError } = await this.client
        .from('acvas')
        .select('status, country');

      if (acvaError) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVA statistics', acvaError);
      }

      // Get assignment data
      const { data: assignmentData, error: assignmentError } = await this.client
        .from('project_acva')
        .select('acva_id');

      if (assignmentError) {
        throw this.createSupabaseError('query', 'Failed to fetch assignment statistics', assignmentError);
      }

      const stats = {
        totalACVAs: acvaData.length,
        activeACVAs: acvaData.filter(acva => acva.status === 'Active').length,
        acvasByStatus: {} as Record<string, number>,
        acvasByCountry: {} as Record<string, number>,
        totalAssignments: assignmentData.length,
        averageProjectsPerACVA: 0
      };

      // Count by status
      acvaData.forEach(acva => {
        stats.acvasByStatus[acva.status] = (stats.acvasByStatus[acva.status] || 0) + 1;
      });

      // Count by country
      acvaData.forEach(acva => {
        stats.acvasByCountry[acva.country] = (stats.acvasByCountry[acva.country] || 0) + 1;
      });

      // Calculate average projects per ACVA
      if (stats.totalACVAs > 0) {
        stats.averageProjectsPerACVA = stats.totalAssignments / stats.totalACVAs;
      }

      return stats;
    });
  }

  /**
   * Get comprehensive system statistics
   * @returns Promise with all system statistics
   */
  async getSystemStatistics(): Promise<{
    dashboard: DashboardStats;
    projects: any;
    credits: any;
    validations: any;
    verifications: any;
    accounts: any;
    acvas: any;
    lastUpdated: string;
  }> {
    return this.logger.timeOperation('getSystemStatistics', async () => {
      const [
        dashboard,
        projects,
        credits,
        validations,
        verifications,
        accounts,
        acvas
      ] = await Promise.all([
        this.getDashboardStats(),
        this.getProjectStatistics(),
        this.getCreditStatistics(),
        this.getValidationStatistics(),
        this.getVerificationStatistics(),
        this.getAccountStatistics(),
        this.getACVAStatistics()
      ]);

      return {
        dashboard,
        projects,
        credits,
        validations,
        verifications,
        accounts,
        acvas,
        lastUpdated: new Date().toISOString()
      };
    });
  }

  /**
   * Get time-series data for charts
   * @param days Number of days to look back
   * @returns Promise with time-series data
   */
  async getTimeSeriesData(days: number = 30): Promise<{
    projectsOverTime: Array<{ date: string; count: number }>;
    creditsOverTime: Array<{ date: string; credits: number }>;
    validationsOverTime: Array<{ date: string; count: number }>;
    verificationsOverTime: Array<{ date: string; count: number }>;
  }> {
    return this.logger.timeOperation('getTimeSeriesData', async () => {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);
      const startDateStr = startDate.toISOString().split('T')[0];

      // Get projects created over time
      const { data: projectsData, error: projectsError } = await this.client
        .from('projects')
        .select('created_at')
        .gte('created_at', startDateStr)
        .order('created_at');

      if (projectsError) {
        throw this.createSupabaseError('query', 'Failed to fetch projects time series', projectsError);
      }

      // Get validations submitted over time
      const { data: validationsData, error: validationsError } = await this.client
        .from('validations')
        .select('submission_date')
        .gte('submission_date', startDateStr)
        .order('submission_date');

      if (validationsError) {
        throw this.createSupabaseError('query', 'Failed to fetch validations time series', validationsError);
      }

      // Get verifications over time
      const { data: verificationsData, error: verificationsError } = await this.client
        .from('verifications')
        .select('verification_date, credits_recommended')
        .gte('verification_date', startDateStr)
        .order('verification_date');

      if (verificationsError) {
        throw this.createSupabaseError('query', 'Failed to fetch verifications time series', verificationsError);
      }

      // Process data into daily counts
      const projectsOverTime = this.aggregateByDate(projectsData, 'created_at', days);
      const creditsOverTime = this.aggregateCreditsByDate(verificationsData, 'verification_date', days);
      const validationsOverTime = this.aggregateByDate(validationsData, 'submission_date', days);
      const verificationsOverTime = this.aggregateByDate(verificationsData, 'verification_date', days);

      return {
        projectsOverTime,
        creditsOverTime,
        validationsOverTime,
        verificationsOverTime
      };
    });
  }

  /**
   * Helper method to aggregate data by date
   */
  private aggregateByDate(data: any[], dateField: string, days: number): Array<{ date: string; count: number }> {
    const result: Array<{ date: string; count: number }> = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    for (let i = 0; i < days; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const count = data.filter(item => {
        const itemDate = new Date(item[dateField]).toISOString().split('T')[0];
        return itemDate === dateStr;
      }).length;

      result.push({ date: dateStr, count });
    }

    return result;
  }

  /**
   * Helper method to aggregate credits by date
   */
  private aggregateCreditsByDate(data: any[], dateField: string, days: number): Array<{ date: string; credits: number }> {
    const result: Array<{ date: string; credits: number }> = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    for (let i = 0; i < days; i++) {
      const currentDate = new Date(startDate);
      currentDate.setDate(startDate.getDate() + i);
      const dateStr = currentDate.toISOString().split('T')[0];
      
      const credits = data
        .filter(item => {
          const itemDate = new Date(item[dateField]).toISOString().split('T')[0];
          return itemDate === dateStr;
        })
        .reduce((sum, item) => sum + (item.credits_recommended || 0), 0);

      result.push({ date: dateStr, credits });
    }

    return result;
  }
}

// Export singleton instance
export const statsService = new StatsService();