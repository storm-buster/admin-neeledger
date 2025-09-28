/**
 * React Projects Hook
 * 
 * This hook provides React integration for project operations
 * including CRUD operations, loading states, and error handling.
 */

import { useState, useEffect, useCallback } from 'react';
import { projectService } from '../lib/supabase/services';
import type { Project } from '../types';

export interface UseProjectsReturn {
  projects: Project[];
  loading: boolean;
  error: string | null;
  createProject: (project: Omit<Project, 'id'>) => Promise<Project | null>;
  updateProject: (id: string, updates: Partial<Project>) => Promise<Project | null>;
  deleteProject: (id: string) => Promise<boolean>;
  refreshProjects: () => Promise<void>;
}

/**
 * Hook for managing projects
 */
export function useProjects(): UseProjectsReturn {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all projects
  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await projectService.getAllProjects();
      setProjects(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  // Create project
  const createProject = useCallback(async (project: Omit<Project, 'id'>): Promise<Project | null> => {
    try {
      setError(null);
      // Get current user ID (this would come from auth context)
      const userId = 'current-user-id'; // TODO: Get from auth context
      const newProject = await projectService.createProject(project, userId);
      setProjects(prev => [newProject, ...prev]);
      return newProject;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update project
  const updateProject = useCallback(async (id: string, updates: Partial<Project>): Promise<Project | null> => {
    try {
      setError(null);
      const updatedProject = await projectService.updateProject(id, updates);
      setProjects(prev => prev.map(p => p.id === id ? updatedProject : p));
      return updatedProject;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Delete project
  const deleteProject = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      const success = await projectService.deleteProject(id);
      if (success) {
        setProjects(prev => prev.filter(p => p.id !== id));
      }
      return success;
    } catch (err) {
      setError((err as Error).message);
      return false;
    }
  }, []);

  // Refresh projects
  const refreshProjects = useCallback(async () => {
    await fetchProjects();
  }, [fetchProjects]);

  return {
    projects,
    loading,
    error,
    createProject,
    updateProject,
    deleteProject,
    refreshProjects
  };
}

/**
 * Hook for a single project
 */
export function useProject(projectId: string) {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchProject = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await projectService.getProjectById(projectId);
        if (mounted) {
          setProject(data);
        }
      } catch (err) {
        if (mounted) {
          setError((err as Error).message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    if (projectId) {
      fetchProject();
    }

    return () => {
      mounted = false;
    };
  }, [projectId]);

  return { project, loading, error };
}

/**
 * Hook for project statistics
 */
export function useProjectStats() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await projectService.getProjectStatistics();
        if (mounted) {
          setStats(data);
        }
      } catch (err) {
        if (mounted) {
          setError((err as Error).message);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchStats();

    return () => {
      mounted = false;
    };
  }, []);

  return { stats, loading, error };
}