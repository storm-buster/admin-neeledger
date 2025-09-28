/**
 * ACVA Service
 * 
 * This service handles all ACVA (Accredited Carbon Verification Agency) operations
 * including ACVA management, project assignments, status tracking, and analytics.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { withRetry } from '../errors';
import { 
  dbACVAToACVA, 
  acvaToDbACVA 
} from '../models/converters';
import type { ACVA } from '../../../types';
import type { DbACVA, DbProjectACVA } from '../models';

export class ACVAService extends BaseSupabaseService<DbACVA> {
  private logger = createServiceLogger('ACVAService');

  constructor() {
    super('acvas');
  }

  /**
   * Get all ACVAs
   * @returns Promise<ACVA[]>
   */
  async getAllACVAs(): Promise<ACVA[]> {
    return this.logger.timeOperation('getAllACVAs', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVAs', error);
      }

      return data.map(dbACVA => {
        const projectIds = dbACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
        return dbACVAToACVA(dbACVA, projectIds);
      });
    });
  }

  /**
   * Get an ACVA by ID
   * @param id ACVA ID
   * @returns Promise<ACVA | null>
   */
  async getACVAById(id: string): Promise<ACVA | null> {
    return this.logger.timeOperation('getACVAById', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.createSupabaseError('query', 'Failed to fetch ACVA', error);
      }

      const projectIds = data.project_assignments?.map((pa: any) => pa.project_id) || [];
      return dbACVAToACVA(data, projectIds);
    });
  }

  /**
   * Create a new ACVA
   * @param acva ACVA data
   * @param userId Optional user ID if ACVA has a user account
   * @returns Promise<ACVA>
   */
  async createACVA(acva: Omit<ACVA, 'id'>, userId?: string): Promise<ACVA> {
    return this.logger.timeOperation('createACVA', async () => {
      return withRetry(async () => {
        const dbACVAData = acvaToDbACVA({ ...acva, id: '' }, userId);
        
        const { data: newACVA, error } = await this.client
          .from(this.tableName)
          .insert([dbACVAData])
          .select()
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to create ACVA', error);
        }

        this.logger.info('ACVA created successfully', { acvaId: newACVA.id });
        return dbACVAToACVA(newACVA, []);
      });
    });
  }

  /**
   * Update an existing ACVA
   * @param id ACVA ID
   * @param updates ACVA updates
   * @returns Promise<ACVA>
   */
  async updateACVA(id: string, updates: Partial<ACVA>): Promise<ACVA> {
    return this.logger.timeOperation('updateACVA', async () => {
      return withRetry(async () => {
        // Prepare update data (exclude projectsAssigned and id)
        const { projectsAssigned, id: _, ...acvaUpdates } = updates;
        const dbUpdates = acvaToDbACVA({ ...acvaUpdates, id: '' } as ACVA);
        
        // Remove user_id from updates if not provided
        const { user_id, ...safeUpdates } = dbUpdates;
        const finalUpdates = user_id ? dbUpdates : safeUpdates;

        const { data: updatedACVA, error } = await this.client
          .from(this.tableName)
          .update(finalUpdates)
          .eq('id', id)
          .select(`
            *,
            project_assignments:project_acva(project_id)
          `)
          .single();

        if (error) {
          throw this.createSupabaseError('query', 'Failed to update ACVA', error);
        }

        const projectIds = updatedACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
        const result = dbACVAToACVA(updatedACVA, projectIds);

        this.logger.info('ACVA updated successfully', { acvaId: id });
        return result;
      });
    });
  }

  /**
   * Delete an ACVA
   * @param id ACVA ID
   * @returns Promise<boolean>
   */
  async deleteACVA(id: string): Promise<boolean> {
    return this.logger.timeOperation('deleteACVA', async () => {
      return withRetry(async () => {
        // First remove all project assignments
        const { error: assignmentError } = await this.client
          .from('project_acva')
          .delete()
          .eq('acva_id', id);

        if (assignmentError) {
          this.logger.warn('Failed to delete ACVA project assignments', assignmentError);
        }

        // Delete the ACVA
        const { error } = await this.client
          .from(this.tableName)
          .delete()
          .eq('id', id);

        if (error) {
          throw this.createSupabaseError('query', 'Failed to delete ACVA', error);
        }

        this.logger.info('ACVA deleted successfully', { acvaId: id });
        return true;
      });
    });
  }

  /**
   * Get ACVAs by status
   * @param status ACVA status
   * @returns Promise<ACVA[]>
   */
  async getACVAsByStatus(status: ACVA['status']): Promise<ACVA[]> {
    return this.logger.timeOperation('getACVAsByStatus', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVAs by status', error);
      }

      return data.map(dbACVA => {
        const projectIds = dbACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
        return dbACVAToACVA(dbACVA, projectIds);
      });
    });
  }

  /**
   * Get ACVAs by country
   * @param country Country name
   * @returns Promise<ACVA[]>
   */
  async getACVAsByCountry(country: string): Promise<ACVA[]> {
    return this.logger.timeOperation('getACVAsByCountry', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .eq('country', country)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVAs by country', error);
      }

      return data.map(dbACVA => {
        const projectIds = dbACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
        return dbACVAToACVA(dbACVA, projectIds);
      });
    });
  }

  /**
   * Search ACVAs by agency name
   * @param searchTerm Search term
   * @returns Promise<ACVA[]>
   */
  async searchACVAs(searchTerm: string): Promise<ACVA[]> {
    return this.logger.timeOperation('searchACVAs', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .ilike('agency_name', `%${searchTerm}%`)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to search ACVAs', error);
      }

      return data.map(dbACVA => {
        const projectIds = dbACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
        return dbACVAToACVA(dbACVA, projectIds);
      });
    });
  }

  /**
   * Assign a project to an ACVA
   * @param acvaId ACVA ID
   * @param projectId Project ID
   * @param assignmentType Type of assignment (validation or verification)
   * @returns Promise<boolean>
   */
  async assignProjectToACVA(
    acvaId: string, 
    projectId: string, 
    assignmentType: 'validation' | 'verification'
  ): Promise<boolean> {
    return this.logger.timeOperation('assignProjectToACVA', async () => {
      return withRetry(async () => {
        const assignmentData = {
          acva_id: acvaId,
          project_id: projectId,
          assigned_date: new Date().toISOString(),
          assignment_type: assignmentType,
          status: 'Active' as const
        };

        const { error } = await this.client
          .from('project_acva')
          .insert([assignmentData]);

        if (error) {
          throw this.createSupabaseError('query', 'Failed to assign project to ACVA', error);
        }

        this.logger.info('Project assigned to ACVA', { 
          acvaId, 
          projectId, 
          assignmentType 
        });
        
        return true;
      });
    });
  }

  /**
   * Remove a project assignment from an ACVA
   * @param acvaId ACVA ID
   * @param projectId Project ID
   * @returns Promise<boolean>
   */
  async removeProjectFromACVA(acvaId: string, projectId: string): Promise<boolean> {
    return this.logger.timeOperation('removeProjectFromACVA', async () => {
      const { error } = await this.client
        .from('project_acva')
        .delete()
        .eq('acva_id', acvaId)
        .eq('project_id', projectId);

      if (error) {
        throw this.createSupabaseError('query', 'Failed to remove project from ACVA', error);
      }

      this.logger.info('Project removed from ACVA', { acvaId, projectId });
      return true;
    });
  }

  /**
   * Get project assignments for an ACVA
   * @param acvaId ACVA ID
   * @returns Promise with assignment details
   */
  async getACVAAssignments(acvaId: string): Promise<{
    acva: ACVA;
    assignments: Array<{
      projectId: string;
      assignmentType: 'validation' | 'verification';
      assignedDate: string;
      status: string;
    }>;
  }> {
    return this.logger.timeOperation('getACVAAssignments', async () => {
      // Get ACVA details
      const acva = await this.getACVAById(acvaId);
      if (!acva) {
        throw this.createSupabaseError('query', 'ACVA not found', null);
      }

      // Get detailed assignments
      const { data: assignments, error } = await this.client
        .from('project_acva')
        .select('project_id, assignment_type, assigned_date, status')
        .eq('acva_id', acvaId)
        .order('assigned_date', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVA assignments', error);
      }

      return {
        acva,
        assignments: assignments.map(assignment => ({
          projectId: assignment.project_id,
          assignmentType: assignment.assignment_type,
          assignedDate: assignment.assigned_date,
          status: assignment.status
        }))
      };
    });
  }

  /**
   * Update ACVA status
   * @param id ACVA ID
   * @param status New status
   * @returns Promise<ACVA>
   */
  async updateACVAStatus(id: string, status: ACVA['status']): Promise<ACVA> {
    return this.logger.timeOperation('updateACVAStatus', async () => {
      const { data: updatedACVA, error } = await this.client
        .from(this.tableName)
        .update({ status })
        .eq('id', id)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .single();

      if (error) {
        throw this.createSupabaseError('query', 'Failed to update ACVA status', error);
      }

      const projectIds = updatedACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
      const result = dbACVAToACVA(updatedACVA, projectIds);

      this.logger.info('ACVA status updated', { acvaId: id, newStatus: status });
      return result;
    });
  }

  /**
   * Get ACVA analytics and statistics
   * @returns Promise with ACVA analytics
   */
  async getACVAAnalytics(): Promise<{
    totalACVAs: number;
    activeACVAs: number;
    acvasByStatus: Record<string, number>;
    acvasByCountry: Record<string, number>;
    totalAssignments: number;
    assignmentsByType: Record<string, number>;
    averageProjectsPerACVA: number;
  }> {
    return this.logger.timeOperation('getACVAAnalytics', async () => {
      // Get ACVA data
      const { data: acvaData, error: acvaError } = await this.client
        .from(this.tableName)
        .select('status, country');

      if (acvaError) {
        throw this.createSupabaseError('query', 'Failed to fetch ACVA data for analytics', acvaError);
      }

      // Get assignment data
      const { data: assignmentData, error: assignmentError } = await this.client
        .from('project_acva')
        .select('assignment_type, acva_id');

      if (assignmentError) {
        throw this.createSupabaseError('query', 'Failed to fetch assignment data for analytics', assignmentError);
      }

      const analytics = {
        totalACVAs: acvaData.length,
        activeACVAs: acvaData.filter(acva => acva.status === 'Active').length,
        acvasByStatus: {} as Record<string, number>,
        acvasByCountry: {} as Record<string, number>,
        totalAssignments: assignmentData.length,
        assignmentsByType: {} as Record<string, number>,
        averageProjectsPerACVA: 0
      };

      // Count by status
      acvaData.forEach(acva => {
        analytics.acvasByStatus[acva.status] = (analytics.acvasByStatus[acva.status] || 0) + 1;
      });

      // Count by country
      acvaData.forEach(acva => {
        analytics.acvasByCountry[acva.country] = (analytics.acvasByCountry[acva.country] || 0) + 1;
      });

      // Count assignments by type
      assignmentData.forEach(assignment => {
        const type = assignment.assignment_type;
        analytics.assignmentsByType[type] = (analytics.assignmentsByType[type] || 0) + 1;
      });

      // Calculate average projects per ACVA
      if (analytics.totalACVAs > 0) {
        analytics.averageProjectsPerACVA = analytics.totalAssignments / analytics.totalACVAs;
      }

      return analytics;
    });
  }

  /**
   * Get available ACVAs for project assignment
   * @param assignmentType Type of assignment needed
   * @param country Optional country preference
   * @returns Promise<ACVA[]>
   */
  async getAvailableACVAs(
    assignmentType: 'validation' | 'verification',
    country?: string
  ): Promise<ACVA[]> {
    return this.logger.timeOperation('getAvailableACVAs', async () => {
      let query = this.client
        .from(this.tableName)
        .select(`
          *,
          project_assignments:project_acva(project_id)
        `)
        .eq('status', 'Active');

      if (country) {
        query = query.eq('country', country);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch available ACVAs', error);
      }

      // Filter ACVAs based on workload (could be enhanced with more sophisticated logic)
      return data
        .map(dbACVA => {
          const projectIds = dbACVA.project_assignments?.map((pa: any) => pa.project_id) || [];
          return dbACVAToACVA(dbACVA, projectIds);
        })
        .filter(acva => acva.projectsAssigned.length < 10); // Simple workload limit
    });
  }
}

// Export singleton instance
export const acvaService = new ACVAService();