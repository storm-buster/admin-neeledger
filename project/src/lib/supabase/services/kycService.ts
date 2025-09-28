/**
 * KYC Service
 * 
 * This service handles all KYC (Know Your Customer) and account-related operations
 * including account management, KYC status updates, and account filtering.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { withRetry } from '../errors';
import { 
  dbAccountToAccount, 
  accountToDbAccount 
} from '../models/converters';
import type { Account } from '../../../types';
import type { DbAccount } from '../models';

export class KYCService extends BaseSupabaseService<DbAccount> {
  private logger = createServiceLogger('KYCService');

  constructor() {
    super('accounts');
  }

  /**
   * Get all accounts for the current user
   * @returns Promise<Account[]>
   */
  async getAllAccounts(): Promise<Account[]> {
    return this.logger.timeOperation('getAllAccounts', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch accounts', error);
      }

      return data.map(dbAccount => {
        const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
        return dbAccountToAccount(dbAccount, projectIds);
      });
    });
  }

  /**
   * Get an account by ID
   * @param id Account ID
   * @returns Promise<Account | null>
   */
  async getAccountById(id: string): Promise<Account | null> {
    return this.logger.timeOperation('getAccountById', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.createSupabaseError('query', 'Failed to fetch account', error);
      }

      const projectIds = data.projects?.map((p: any) => p.id) || [];
      return dbAccountToAccount(data, projectIds);
    });
  }

  /**
   * Create a new account
   * @param account Account data
   * @param userId User ID of the account owner
   * @returns Promise<Account>
   */
  async createAccount(account: Omit<Account, 'id'>, userId: string): Promise<Account> {
    return this.logger.timeOperation('createAccount', async () => {
      return withRetry(async () => {
        const dbAccountData = accountToDbAccount({ ...account, id: '' }, userId);
        
        const { data: newAccount, error } = await this.client
          .from(this.tableName)
          .insert([dbAccountData])
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to create account', error);
        }

        this.logger.info('Account created successfully', { accountId: newAccount.id });
        return dbAccountToAccount(newAccount, []);
      });
    });
  }

  /**
   * Update an existing account
   * @param id Account ID
   * @param updates Account updates
   * @returns Promise<Account>
   */
  async updateAccount(id: string, updates: Partial<Account>): Promise<Account> {
    return this.logger.timeOperation('updateAccount', async () => {
      return withRetry(async () => {
        // Get current user ID from auth
        const { data: { user } } = await this.client.auth.getUser();
        if (!user) {
          throw this.createSupabaseError('auth', 'User not authenticated', null);
        }

        // Prepare update data (exclude projects and id)
        const { projects, id: _, ...accountUpdates } = updates;
        const dbUpdates = accountToDbAccount({ ...accountUpdates, id: '' } as Account, user.id);
        
        // Remove user_id from updates (shouldn't be changed)
        const { user_id, ...safeUpdates } = dbUpdates;

        const { data: updatedAccount, error } = await this.client
          .from(this.tableName)
          .update(safeUpdates)
          .eq('id', id)
          .select(`
            *,
            projects:projects(id)
          `)
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to update account', error);
        }

        const projectIds = updatedAccount.projects?.map((p: any) => p.id) || [];
        const result = dbAccountToAccount(updatedAccount, projectIds);

        this.logger.info('Account updated successfully', { accountId: id });
        return result;
      });
    });
  }

  /**
   * Delete an account
   * @param id Account ID
   * @returns Promise<boolean>
   */
  async deleteAccount(id: string): Promise<boolean> {
    return this.logger.timeOperation('deleteAccount', async () => {
      return withRetry(async () => {
        const { error } = await this.client
          .from(this.tableName)
          .delete()
          .eq('id', id);

        if (error) {
          throw this.createSupabaseError('query', 'Failed to delete account', error);
        }

        this.logger.info('Account deleted successfully', { accountId: id });
        return true;
      });
    });
  }

  /**
   * Update KYC status for an account
   * @param id Account ID
   * @param status New KYC status
   * @param kycDocument Optional KYC document reference
   * @returns Promise<Account>
   */
  async updateKYCStatus(
    id: string, 
    status: Account['kycStatus'], 
    kycDocument?: string
  ): Promise<Account> {
    return this.logger.timeOperation('updateKYCStatus', async () => {
      const updates: any = { kyc_status: status };
      if (kycDocument) {
        updates.kyc_document = kycDocument;
      }

      const { data: updatedAccount, error } = await this.client
        .from(this.tableName)
        .update(updates)
        .eq('id', id)
        .select(`
          *,
          projects:projects(id)
        `)
        .single();

      if (error) {
        throw this.createSupabaseError('query', 'Failed to update KYC status', error);
      }

      const projectIds = updatedAccount.projects?.map((p: any) => p.id) || [];
      const result = dbAccountToAccount(updatedAccount, projectIds);

      this.logger.info('KYC status updated', { 
        accountId: id, 
        newStatus: status,
        hasDocument: !!kycDocument 
      });
      
      return result;
    });
  }

  /**
   * Get accounts by KYC status
   * @param status KYC status to filter by
   * @returns Promise<Account[]>
   */
  async getAccountsByKYCStatus(status: Account['kycStatus']): Promise<Account[]> {
    return this.logger.timeOperation('getAccountsByKYCStatus', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .eq('kyc_status', status)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch accounts by KYC status', error);
      }

      return data.map(dbAccount => {
        const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
        return dbAccountToAccount(dbAccount, projectIds);
      });
    });
  }

  /**
   * Get accounts by account type
   * @param accountType Account type to filter by
   * @returns Promise<Account[]>
   */
  async getAccountsByType(accountType: Account['accountType']): Promise<Account[]> {
    return this.logger.timeOperation('getAccountsByType', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .eq('account_type', accountType)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch accounts by type', error);
      }

      return data.map(dbAccount => {
        const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
        return dbAccountToAccount(dbAccount, projectIds);
      });
    });
  }

  /**
   * Search accounts by company name or email
   * @param searchTerm Search term
   * @returns Promise<Account[]>
   */
  async searchAccounts(searchTerm: string): Promise<Account[]> {
    return this.logger.timeOperation('searchAccounts', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .or(`company_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to search accounts', error);
      }

      return data.map(dbAccount => {
        const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
        return dbAccountToAccount(dbAccount, projectIds);
      });
    });
  }

  /**
   * Get pending KYC accounts (for admin review)
   * @returns Promise<Account[]>
   */
  async getPendingKYCAccounts(): Promise<Account[]> {
    return this.getAccountsByKYCStatus('Pending');
  }

  /**
   * Get accounts requiring KYC review
   * @returns Promise<Account[]>
   */
  async getAccountsRequiringReview(): Promise<Account[]> {
    return this.logger.timeOperation('getAccountsRequiringReview', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          projects:projects(id)
        `)
        .in('kyc_status', ['Pending', 'In Process'])
        .order('created_at', { ascending: true }); // Oldest first for review queue

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch accounts requiring review', error);
      }

      return data.map(dbAccount => {
        const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
        return dbAccountToAccount(dbAccount, projectIds);
      });
    });
  }

  /**
   * Bulk update KYC status for multiple accounts
   * @param accountIds Array of account IDs
   * @param status New KYC status
   * @returns Promise<Account[]>
   */
  async bulkUpdateKYCStatus(
    accountIds: string[], 
    status: Account['kycStatus']
  ): Promise<Account[]> {
    return this.logger.timeOperation('bulkUpdateKYCStatus', async () => {
      return withRetry(async () => {
        const { data: updatedAccounts, error } = await this.client
          .from(this.tableName)
          .update({ kyc_status: status })
          .in('id', accountIds)
          .select(`
            *,
            projects:projects(id)
          `);

        if (error) {
          throw this.createSupabaseError('query', 'Failed to bulk update KYC status', error);
        }

        const results = updatedAccounts.map(dbAccount => {
          const projectIds = dbAccount.projects?.map((p: any) => p.id) || [];
          return dbAccountToAccount(dbAccount, projectIds);
        });

        this.logger.info('Bulk KYC status update completed', { 
          accountCount: accountIds.length, 
          newStatus: status 
        });

        return results;
      });
    });
  }

  /**
   * Get KYC statistics
   * @returns Promise with KYC statistics
   */
  async getKYCStatistics(): Promise<{
    totalAccounts: number;
    accountsByStatus: Record<string, number>;
    accountsByType: Record<string, number>;
    pendingReviews: number;
    completedKYCs: number;
    rejectedKYCs: number;
  }> {
    return this.logger.timeOperation('getKYCStatistics', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('kyc_status, account_type');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch KYC statistics', error);
      }

      const stats = {
        totalAccounts: data.length,
        accountsByStatus: {} as Record<string, number>,
        accountsByType: {} as Record<string, number>,
        pendingReviews: 0,
        completedKYCs: 0,
        rejectedKYCs: 0
      };

      // Count by status
      data.forEach(account => {
        const status = account.kyc_status;
        stats.accountsByStatus[status] = (stats.accountsByStatus[status] || 0) + 1;
        
        if (status === 'Pending' || status === 'In Process') {
          stats.pendingReviews++;
        } else if (status === 'Done') {
          stats.completedKYCs++;
        } else if (status === 'Rejected') {
          stats.rejectedKYCs++;
        }
      });

      // Count by type
      data.forEach(account => {
        const type = account.account_type;
        stats.accountsByType[type] = (stats.accountsByType[type] || 0) + 1;
      });

      return stats;
    });
  }

  /**
   * Get account activity summary
   * @param accountId Account ID
   * @returns Promise with account activity data
   */
  async getAccountActivity(accountId: string): Promise<{
    account: Account;
    projectCount: number;
    totalCreditsIssued: number;
    recentActivity: any[];
  }> {
    return this.logger.timeOperation('getAccountActivity', async () => {
      // Get account with projects
      const account = await this.getAccountById(accountId);
      if (!account) {
        throw this.createSupabaseError('query', 'Account not found', null);
      }

      // Get project statistics
      const { data: projectStats, error: statsError } = await this.client
        .from('projects')
        .select('credits_issued')
        .eq('account_id', accountId);

      if (statsError) {
        throw this.createSupabaseError('query', 'Failed to fetch project statistics', statsError);
      }

      const totalCreditsIssued = projectStats.reduce(
        (sum, project) => sum + (project.credits_issued || 0), 
        0
      );

      // Get recent activity (validations, verifications)
      const { data: recentActivity, error: activityError } = await this.client
        .from('validations')
        .select('project_id, status, submission_date, created_at')
        .eq('account_id', accountId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (activityError) {
        this.logger.warn('Failed to fetch recent activity', activityError);
      }

      return {
        account,
        projectCount: account.projects.length,
        totalCreditsIssued,
        recentActivity: recentActivity || []
      };
    });
  }
}

// Export singleton instance
export const kycService = new KYCService();