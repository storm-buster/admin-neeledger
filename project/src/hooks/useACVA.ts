/**
 * React ACVA Hook
 * 
 * This hook provides React integration for ACVA operations
 * including ACVA management, project assignments, and analytics.
 */

import { useState, useEffect, useCallback } from 'react';
import { acvaService } from '../lib/supabase/services';
import type { ACVA } from '../types';

export interface UseACVAReturn {
  acvas: ACVA[];
  loading: boolean;
  error: string | null;
  createACVA: (acva: Omit<ACVA, 'id'>) => Promise<ACVA | null>;
  updateACVA: (id: string, updates: Partial<ACVA>) => Promise<ACVA | null>;
  updateACVAStatus: (id: string, status: ACVA['status']) => Promise<ACVA | null>;
  deleteACVA: (id: string) => Promise<boolean>;
  assignProject: (acvaId: string, projectId: string, type: 'validation' | 'verification') => Promise<boolean>;
  removeProject: (acvaId: string, projectId: string) => Promise<boolean>;
  refreshACVAs: () => Promise<void>;
}

/**
 * Hook for managing ACVAs
 */
export function useACVA(): UseACVAReturn {
  const [acvas, setACVAs] = useState<ACVA[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all ACVAs
  const fetchACVAs = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await acvaService.getAllACVAs();
      setACVAs(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchACVAs();
  }, [fetchACVAs]);

  // Create ACVA
  const createACVA = useCallback(async (acva: Omit<ACVA, 'id'>): Promise<ACVA | null> => {
    try {
      setError(null);
      const newACVA = await acvaService.createACVA(acva);
      setACVAs(prev => [newACVA, ...prev]);
      return newACVA;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update ACVA
  const updateACVA = useCallback(async (id: string, updates: Partial<ACVA>): Promise<ACVA | null> => {
    try {
      setError(null);
      const updatedACVA = await acvaService.updateACVA(id, updates);
      setACVAs(prev => prev.map(a => a.id === id ? updatedACVA : a));
      return updatedACVA;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update ACVA status
  const updateACVAStatus = useCallback(async (id: string, status: ACVA['status']): Promise<ACVA | null> => {
    try {
      setError(null);
      const updatedACVA = await acvaService.updateACVAStatus(id, status);
      setACVAs(prev => prev.map(a => a.id === id ? updatedACVA : a));
      return updatedACVA;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Delete ACVA
  const deleteACVA = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      const success = await acvaService.deleteACVA(id);
      if (success) {
        setACVAs(prev => prev.filter(a => a.id !== id));
      }
      return success;
    } catch (err) {
      setError((err as Error).message);
      return false;
    }
  }, []);

  // Assign project to ACVA
  const assignProject = useCallback(async (
    acvaId: string, 
    projectId: string, 
    type: 'validation' | 'verification'
  ): Promise<boolean> => {
    try {
      setError(null);
      const success = await acvaService.assignProjectToACVA(acvaId, projectId, type);
      if (success) {
        // Refresh ACVAs to get updated project assignments
        await fetchACVAs();
      }
      return success;
    } catch (err) {
      setError((err as Error).message);
      return false;
    }
  }, [fetchACVAs]);

  // Remove project from ACVA
  const removeProject = useCallback(async (acvaId: string, projectId: string): Promise<boolean> => {
    try {
      setError(null);
      const success = await acvaService.removeProjectFromACVA(acvaId, projectId);
      if (success) {
        // Refresh ACVAs to get updated project assignments
        await fetchACVAs();
      }
      return success;
    } catch (err) {
      setError((err as Error).message);
      return false;
    }
  }, [fetchACVAs]);

  // Refresh ACVAs
  const refreshACVAs = useCallback(async () => {
    await fetchACVAs();
  }, [fetchACVAs]);

  return {
    acvas,
    loading,
    error,
    createACVA,
    updateACVA,
    updateACVAStatus,
    deleteACVA,
    assignProject,
    removeProject,
    refreshACVAs
  };
}

/**
 * Hook for available ACVAs (for project assignment)
 */
export function useAvailableACVAs(assignmentType: 'validation' | 'verification', country?: string) {
  const [availableACVAs, setAvailableACVAs] = useState<ACVA[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchAvailableACVAs = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await acvaService.getAvailableACVAs(assignmentType, country);
        if (mounted) {
          setAvailableACVAs(data);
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

    fetchAvailableACVAs();

    return () => {
      mounted = false;
    };
  }, [assignmentType, country]);

  return { availableACVAs, loading, error };
}

/**
 * Hook for ACVA analytics
 */
export function useACVAAnalytics() {
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await acvaService.getACVAAnalytics();
        if (mounted) {
          setAnalytics(data);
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

    fetchAnalytics();

    return () => {
      mounted = false;
    };
  }, []);

  return { analytics, loading, error };
}