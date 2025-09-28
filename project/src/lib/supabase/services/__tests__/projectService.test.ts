/**
 * ProjectService Unit Tests
 * 
 * These tests verify the ProjectService functionality using mocked Supabase client.
 * For integration tests with real database, use the RLS testing framework.
 */

import { describe, it, expect, beforeEach, vi, Mock } from 'vitest';
import { ProjectService } from '../projectService';
import type { Project } from '../../../../types';

// Mock the Supabase client
const mockSupabaseClient = {
  from: vi.fn(),
  auth: {
    getUser: vi.fn()
  }
};

// Mock the base service
vi.mock('../base', () => ({
  BaseSupabaseService: class {
    protected client = mockSupabaseClient;
    protected tableName: string;
    
    constructor(tableName: string) {
      this.tableName = tableName;
    }
    
    protected createSupabaseError(type: string, message: string, details: any) {
      return new Error(`${type}: ${message}`);
    }
    
    protected logError(error: Error) {
      console.error(error);
    }
  }
}));

// Mock the logger
vi.mock('../../logger', () => ({
  createServiceLogger: () => ({
    timeOperation: async (name: string, fn: () => any) => fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn()
  })
}));

// Mock the retry utility
vi.mock('../../errors', () => ({
  withRetry: async (fn: () => any) => fn()
}));

// Mock converters
vi.mock('../../models/converters', () => ({
  dbProjectToProject: (dbProject: any, timeline: any[] = []) => ({
    id: dbProject.id,
    accountId: dbProject.account_id,
    creditsIssued: dbProject.credits_issued,
    startDate: dbProject.start_date,
    riskAssessment: dbProject.risk_assessment,
    bufferCredits: dbProject.buffer_credits,
    country: dbProject.country,
    status: dbProject.status,
    timeline,
    metadata: dbProject.metadata
  }),
  projectToDbProject: (project: Project, userId: string) => ({
    account_id: project.accountId,
    user_id: userId,
    credits_issued: project.creditsIssued,
    start_date: project.startDate,
    risk_assessment: project.riskAssessment,
    buffer_credits: project.bufferCredits,
    country: project.country,
    status: project.status,
    metadata: project.metadata
  }),
  dbTimelineToTimeline: (dbTimeline: any) => ({
    date: dbTimeline.date,
    event: dbTimeline.event,
    creditsIssued: dbTimeline.credits_issued,
    acvaId: dbTimeline.acva_id,
    status: dbTimeline.status
  }),
  timelineToDbTimeline: (timeline: any, projectId: string) => ({
    project_id: projectId,
    date: timeline.date,
    event: timeline.event,
    credits_issued: timeline.creditsIssued,
    acva_id: timeline.acvaId,
    status: timeline.status
  })
}));

describe('ProjectService', () => {
  let projectService: ProjectService;
  let mockFrom: Mock;
  let mockSelect: Mock;
  let mockInsert: Mock;
  let mockUpdate: Mock;
  let mockDelete: Mock;
  let mockEq: Mock;
  let mockOrder: Mock;
  let mockSingle: Mock;

  beforeEach(() => {
    // Reset all mocks
    vi.clearAllMocks();
    
    // Setup mock chain
    mockSingle = vi.fn();
    mockEq = vi.fn().mockReturnValue({ single: mockSingle });
    mockOrder = vi.fn().mockReturnValue({ eq: mockEq });
    mockSelect = vi.fn().mockReturnValue({ 
      order: mockOrder,
      eq: mockEq,
      single: mockSingle
    });
    mockInsert = vi.fn().mockReturnValue({ 
      select: vi.fn().mockReturnValue({ single: mockSingle })
    });
    mockUpdate = vi.fn().mockReturnValue({
      eq: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({ single: mockSingle })
      })
    });
    mockDelete = vi.fn().mockReturnValue({ eq: mockEq });
    
    mockFrom = vi.fn().mockReturnValue({
      select: mockSelect,
      insert: mockInsert,
      update: mockUpdate,
      delete: mockDelete
    });
    
    mockSupabaseClient.from = mockFrom;
    mockSupabaseClient.auth.getUser = vi.fn().mockResolvedValue({
      data: { user: { id: 'test-user-id' } }
    });
    
    projectService = new ProjectService();
  });

  describe('getAllProjects', () => {
    it('should fetch all projects with timeline', async () => {
      const mockProjects = [
        {
          id: 'project-1',
          account_id: 'account-1',
          credits_issued: 100,
          start_date: '2024-01-01',
          risk_assessment: 'Low',
          buffer_credits: 10,
          country: 'Brazil',
          status: 'Active',
          metadata: { area: 100 },
          project_timeline: [
            {
              date: '2024-01-01',
              event: 'Project Started',
              status: 'Completed'
            }
          ]
        }
      ];

      mockOrder.mockReturnValue({ data: mockProjects, error: null });

      const result = await projectService.getAllProjects();

      expect(mockFrom).toHaveBeenCalledWith('projects');
      expect(mockSelect).toHaveBeenCalledWith(`
          *,
          project_timeline (*)
        `);
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('project-1');
    });

    it('should handle database errors', async () => {
      mockOrder.mockReturnValue({ 
        data: null, 
        error: { message: 'Database error' } 
      });

      await expect(projectService.getAllProjects()).rejects.toThrow('query: Failed to fetch projects');
    });
  });

  describe('getProjectById', () => {
    it('should fetch a project by ID', async () => {
      const mockProject = {
        id: 'project-1',
        account_id: 'account-1',
        credits_issued: 100,
        project_timeline: []
      };

      mockSingle.mockReturnValue({ data: mockProject, error: null });

      const result = await projectService.getProjectById('project-1');

      expect(mockEq).toHaveBeenCalledWith('id', 'project-1');
      expect(result).toBeTruthy();
      expect(result?.id).toBe('project-1');
    });

    it('should return null for non-existent project', async () => {
      mockSingle.mockReturnValue({ 
        data: null, 
        error: { code: 'PGRST116' } 
      });

      const result = await projectService.getProjectById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('createProject', () => {
    it('should create a new project', async () => {
      const newProject: Omit<Project, 'id'> = {
        accountId: 'account-1',
        creditsIssued: 0,
        startDate: '2024-01-01',
        riskAssessment: 'Low',
        bufferCredits: 0,
        country: 'Brazil',
        status: 'Pending',
        timeline: [],
        metadata: { 
          area: 100, 
          methodology: 'VM0007', 
          documentation: [], 
          ownership: 'Test', 
          coordinates: { lat: 0, lng: 0 } 
        }
      };

      const mockCreatedProject = {
        id: 'new-project-id',
        account_id: 'account-1',
        user_id: 'test-user-id'
      };

      mockSingle.mockReturnValueOnce({ data: mockCreatedProject, error: null });
      
      // Mock the getProjectById call
      const mockCompleteProject = { ...newProject, id: 'new-project-id' };
      vi.spyOn(projectService, 'getProjectById').mockResolvedValue(mockCompleteProject);

      const result = await projectService.createProject(newProject, 'test-user-id');

      expect(mockInsert).toHaveBeenCalled();
      expect(result.id).toBe('new-project-id');
    });
  });

  describe('updateProject', () => {
    it('should update an existing project', async () => {
      const updates: Partial<Project> = {
        status: 'Active',
        creditsIssued: 100
      };

      const mockUpdatedProject = {
        id: 'project-1',
        status: 'Active',
        credits_issued: 100
      };

      mockSingle.mockReturnValue({ data: mockUpdatedProject, error: null });
      
      // Mock the getProjectById call
      const mockCompleteProject = { id: 'project-1', status: 'Active' } as Project;
      vi.spyOn(projectService, 'getProjectById').mockResolvedValue(mockCompleteProject);

      const result = await projectService.updateProject('project-1', updates);

      expect(mockUpdate).toHaveBeenCalled();
      expect(result.status).toBe('Active');
    });
  });

  describe('deleteProject', () => {
    it('should delete a project', async () => {
      mockEq.mockReturnValue({ error: null });

      const result = await projectService.deleteProject('project-1');

      expect(mockDelete).toHaveBeenCalled();
      expect(mockEq).toHaveBeenCalledWith('project_id', 'project-1');
      expect(result).toBe(true);
    });
  });

  describe('getProjectsByStatus', () => {
    it('should fetch projects by status', async () => {
      const mockProjects = [
        { id: 'project-1', status: 'Active', project_timeline: [] }
      ];

      mockOrder.mockReturnValue({ data: mockProjects, error: null });

      const result = await projectService.getProjectsByStatus('Active');

      expect(mockEq).toHaveBeenCalledWith('status', 'Active');
      expect(result).toHaveLength(1);
    });
  });

  describe('searchProjects', () => {
    it('should search projects by text', async () => {
      const mockProjects = [
        { id: 'project-1', country: 'Brazil', project_timeline: [] }
      ];

      mockOrder.mockReturnValue({ data: mockProjects, error: null });

      const result = await projectService.searchProjects('Brazil');

      expect(mockSelect).toHaveBeenCalled();
      expect(result).toHaveLength(1);
    });
  });

  describe('getProjectStatistics', () => {
    it('should calculate project statistics', async () => {
      const mockProjects = [
        { status: 'Active', country: 'Brazil', credits_issued: 100, buffer_credits: 10 },
        { status: 'Pending', country: 'Brazil', credits_issued: 50, buffer_credits: 5 },
        { status: 'Active', country: 'Indonesia', credits_issued: 75, buffer_credits: 7 }
      ];

      mockSelect.mockReturnValue({ data: mockProjects, error: null });

      const result = await projectService.getProjectStatistics();

      expect(result.totalProjects).toBe(3);
      expect(result.activeProjects).toBe(2);
      expect(result.totalCreditsIssued).toBe(225);
      expect(result.totalBufferCredits).toBe(22);
      expect(result.projectsByStatus.Active).toBe(2);
      expect(result.projectsByCountry.Brazil).toBe(2);
    });
  });
});