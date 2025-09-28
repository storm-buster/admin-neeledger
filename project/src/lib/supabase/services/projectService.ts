/**
 * Project Service
 * 
 * This service handles all project-related database operations including
 * CRUD operations, project timeline management, and project-specific queries.
 */

import { BaseSupabaseService } from './base';
import { createServiceLogger } from '../logger';
import { withRetry } from '../errors';
import { 
  dbProjectToProject, 
  projectToDbProject, 
  dbTimelineToTimeline, 
  timelineToDbTimeline 
} from '../models/converters';
import type { 
  Project, 
  ProjectTimeline 
} from '../../../types';
import type { 
  DbProject, 
  DbProjectTimeline 
} from '../models';

export class ProjectService extends BaseSupabaseService<DbProject> {
  private logger = createServiceLogger('ProjectService');

  constructor() {
    super('projects');
  }

  /**
   * Get all projects for the current user
   * @returns Promise<Project[]>
   */
  async getAllProjects(): Promise<Project[]> {
    return this.logger.timeOperation('getAllProjects', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch projects', error);
      }

      return data.map(dbProject => {
        const timeline = dbProject.project_timeline || [];
        return dbProjectToProject(dbProject, timeline.map(dbTimelineToTimeline));
      });
    });
  }

  /**
   * Get a project by ID with timeline
   * @param id Project ID
   * @returns Promise<Project | null>
   */
  async getProjectById(id: string): Promise<Project | null> {
    return this.logger.timeOperation('getProjectById', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null;
        }
        throw this.createSupabaseError('query', 'Failed to fetch project', error);
      }

      const timeline = data.project_timeline || [];
      return dbProjectToProject(data, timeline.map(dbTimelineToTimeline));
    });
  }

  /**
   * Create a new project
   * @param project Project data
   * @param userId User ID of the project owner
   * @returns Promise<Project>
   */
  async createProject(project: Omit<Project, 'id'>, userId: string): Promise<Project> {
    return this.logger.timeOperation('createProject', async () => {
      return withRetry(async () => {
        // Create the project
        const dbProjectData = projectToDbProject({ ...project, id: '' }, userId);
        
        const { data: newProject, error: projectError } = await this.client
          .from(this.tableName)
          .insert([dbProjectData])
          .select()
          .single();

        if (projectError) {
          throw this.createSupabaseError('query', 'Failed to create project', projectError);
        }

        // Create timeline entries if provided
        if (project.timeline && project.timeline.length > 0) {
          const timelineData = project.timeline.map(timeline => 
            timelineToDbTimeline(timeline, newProject.id)
          );

          const { error: timelineError } = await this.client
            .from('project_timeline')
            .insert(timelineData);

          if (timelineError) {
            this.logger.warn('Failed to create timeline entries', timelineError);
            // Don't fail the entire operation for timeline errors
          }
        }

        // Fetch the complete project with timeline
        const completeProject = await this.getProjectById(newProject.id);
        if (!completeProject) {
          throw this.createSupabaseError('query', 'Failed to fetch created project', null);
        }

        this.logger.info('Project created successfully', { projectId: newProject.id });
        return completeProject;
      });
    });
  }

  /**
   * Update an existing project
   * @param id Project ID
   * @param updates Project updates
   * @returns Promise<Project>
   */
  async updateProject(id: string, updates: Partial<Project>): Promise<Project> {
    return this.logger.timeOperation('updateProject', async () => {
      return withRetry(async () => {
        // Get current user ID from auth
        const { data: { user } } = await this.client.auth.getUser();
        if (!user) {
          throw this.createSupabaseError('auth', 'User not authenticated', null);
        }

        // Prepare update data (exclude timeline and id)
        const { timeline, id: _, ...projectUpdates } = updates;
        const dbUpdates = projectToDbProject({ ...projectUpdates, id: '' } as Project, user.id);
        
        // Remove user_id from updates (shouldn't be changed)
        const { user_id, ...safeUpdates } = dbUpdates;

        const { data: updatedProject, error: projectError } = await this.client
          .from(this.tableName)
          .update(safeUpdates)
          .eq('id', id)
          .select()
          .single();

        if (projectError) {
          throw this.createSupabaseError('query', 'Failed to update project', projectError);
        }

        // Update timeline if provided
        if (timeline) {
          await this.updateProjectTimeline(id, timeline);
        }

        // Fetch the complete updated project
        const completeProject = await this.getProjectById(id);
        if (!completeProject) {
          throw this.createSupabaseError('query', 'Failed to fetch updated project', null);
        }

        this.logger.info('Project updated successfully', { projectId: id });
        return completeProject;
      });
    });
  }

  /**
   * Delete a project and its timeline
   * @param id Project ID
   * @returns Promise<boolean>
   */
  async deleteProject(id: string): Promise<boolean> {
    return this.logger.timeOperation('deleteProject', async () => {
      return withRetry(async () => {
        // Delete timeline entries first (foreign key constraint)
        const { error: timelineError } = await this.client
          .from('project_timeline')
          .delete()
          .eq('project_id', id);

        if (timelineError) {
          this.logger.warn('Failed to delete timeline entries', timelineError);
          // Continue with project deletion
        }

        // Delete the project
        const { error: projectError } = await this.client
          .from(this.tableName)
          .delete()
          .eq('id', id);

        if (projectError) {
          throw this.createSupabaseError('query', 'Failed to delete project', projectError);
        }

        this.logger.info('Project deleted successfully', { projectId: id });
        return true;
      });
    });
  }

  /**
   * Get projects by account ID
   * @param accountId Account ID
   * @returns Promise<Project[]>
   */
  async getProjectsByAccount(accountId: string): Promise<Project[]> {
    return this.logger.timeOperation('getProjectsByAccount', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .eq('account_id', accountId)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch projects by account', error);
      }

      return data.map(dbProject => {
        const timeline = dbProject.project_timeline || [];
        return dbProjectToProject(dbProject, timeline.map(dbTimelineToTimeline));
      });
    });
  }

  /**
   * Get projects by status
   * @param status Project status
   * @returns Promise<Project[]>
   */
  async getProjectsByStatus(status: Project['status']): Promise<Project[]> {
    return this.logger.timeOperation('getProjectsByStatus', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .eq('status', status)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch projects by status', error);
      }

      return data.map(dbProject => {
        const timeline = dbProject.project_timeline || [];
        return dbProjectToProject(dbProject, timeline.map(dbTimelineToTimeline));
      });
    });
  }

  /**
   * Get projects by country
   * @param country Country name
   * @returns Promise<Project[]>
   */
  async getProjectsByCountry(country: string): Promise<Project[]> {
    return this.logger.timeOperation('getProjectsByCountry', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .eq('country', country)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch projects by country', error);
      }

      return data.map(dbProject => {
        const timeline = dbProject.project_timeline || [];
        return dbProjectToProject(dbProject, timeline.map(dbTimelineToTimeline));
      });
    });
  }

  /**
   * Search projects by text
   * @param searchTerm Search term
   * @returns Promise<Project[]>
   */
  async searchProjects(searchTerm: string): Promise<Project[]> {
    return this.logger.timeOperation('searchProjects', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select(`
          *,
          project_timeline (*)
        `)
        .or(`country.ilike.%${searchTerm}%,metadata->>ownership.ilike.%${searchTerm}%`)
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', 'Failed to search projects', error);
      }

      return data.map(dbProject => {
        const timeline = dbProject.project_timeline || [];
        return dbProjectToProject(dbProject, timeline.map(dbTimelineToTimeline));
      });
    });
  }

  /**
   * Update project timeline
   * @param projectId Project ID
   * @param timeline New timeline entries
   * @returns Promise<void>
   */
  async updateProjectTimeline(projectId: string, timeline: ProjectTimeline[]): Promise<void> {
    return this.logger.timeOperation('updateProjectTimeline', async () => {
      // Delete existing timeline entries
      const { error: deleteError } = await this.client
        .from('project_timeline')
        .delete()
        .eq('project_id', projectId);

      if (deleteError) {
        throw this.createSupabaseError('query', 'Failed to delete existing timeline', deleteError);
      }

      // Insert new timeline entries
      if (timeline.length > 0) {
        const timelineData = timeline.map(entry => 
          timelineToDbTimeline(entry, projectId)
        );

        const { error: insertError } = await this.client
          .from('project_timeline')
          .insert(timelineData);

        if (insertError) {
          throw this.createSupabaseError('query', 'Failed to insert new timeline', insertError);
        }
      }

      this.logger.info('Project timeline updated', { projectId, timelineCount: timeline.length });
    });
  }

  /**
   * Get project statistics
   * @returns Promise with project statistics
   */
  async getProjectStatistics(): Promise<{
    totalProjects: number;
    activeProjects: number;
    totalCreditsIssued: number;
    totalBufferCredits: number;
    projectsByStatus: Record<string, number>;
    projectsByCountry: Record<string, number>;
  }> {
    return this.logger.timeOperation('getProjectStatistics', async () => {
      const { data, error } = await this.client
        .from(this.tableName)
        .select('status, country, credits_issued, buffer_credits');

      if (error) {
        throw this.createSupabaseError('query', 'Failed to fetch project statistics', error);
      }

      const stats = {
        totalProjects: data.length,
        activeProjects: data.filter(p => p.status === 'Active').length,
        totalCreditsIssued: data.reduce((sum, p) => sum + (p.credits_issued || 0), 0),
        totalBufferCredits: data.reduce((sum, p) => sum + (p.buffer_credits || 0), 0),
        projectsByStatus: {} as Record<string, number>,
        projectsByCountry: {} as Record<string, number>
      };

      // Count by status
      data.forEach(project => {
        stats.projectsByStatus[project.status] = (stats.projectsByStatus[project.status] || 0) + 1;
      });

      // Count by country
      data.forEach(project => {
        stats.projectsByCountry[project.country] = (stats.projectsByCountry[project.country] || 0) + 1;
      });

      return stats;
    });
  }
}

// Export singleton instance
export const projectService = new ProjectService();