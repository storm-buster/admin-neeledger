/**
 * React Validation Hook
 * 
 * This hook provides React integration for validation operations
 * including validation submissions, status updates, and workflow management.
 */

import { useState, useEffect, useCallback } from 'react';
import { validationService } from '../lib/supabase/services';
import type { Validation } from '../types';

export interface UseValidationReturn {
  validations: Validation[];
  loading: boolean;
  error: string | null;
  createValidation: (validation: Omit<Validation, 'id'>) => Promise<Validation | null>;
  updateValidationStatus: (
    projectId: string, 
    status: Validation['status'], 
    report?: string, 
    comments?: string
  ) => Promise<Validation | null>;
  assignToACVA: (projectId: string, acvaId: string) => Promise<Validation | null>;
  refreshValidations: () => Promise<void>;
}

/**
 * Hook for managing validations
 */
export function useValidation(): UseValidationReturn {
  const [validations, setValidations] = useState<Validation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all validations
  const fetchValidations = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await validationService.getAllValidations();
      setValidations(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchValidations();
  }, [fetchValidations]);

  // Create validation
  const createValidation = useCallback(async (validation: Omit<Validation, 'id'>): Promise<Validation | null> => {
    try {
      setError(null);
      const userId = 'current-user-id'; // TODO: Get from auth context
      const newValidation = await validationService.createValidation(validation, userId);
      setValidations(prev => [newValidation, ...prev]);
      return newValidation;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update validation status
  const updateValidationStatus = useCallback(async (
    projectId: string,
    status: Validation['status'],
    report?: string,
    comments?: string
  ): Promise<Validation | null> => {
    try {
      setError(null);
      const updatedValidation = await validationService.updateValidationStatus(
        projectId, 
        status, 
        report, 
        comments
      );
      setValidations(prev => prev.map(v => 
        v.projectId === projectId ? updatedValidation : v
      ));
      return updatedValidation;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Assign validation to ACVA
  const assignToACVA = useCallback(async (projectId: string, acvaId: string): Promise<Validation | null> => {
    try {
      setError(null);
      const updatedValidation = await validationService.assignValidationToACVA(projectId, acvaId);
      setValidations(prev => prev.map(v => 
        v.projectId === projectId ? updatedValidation : v
      ));
      return updatedValidation;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Refresh validations
  const refreshValidations = useCallback(async () => {
    await fetchValidations();
  }, [fetchValidations]);

  return {
    validations,
    loading,
    error,
    createValidation,
    updateValidationStatus,
    assignToACVA,
    refreshValidations
  };
}

/**
 * Hook for pending validations
 */
export function usePendingValidations() {
  const [pendingValidations, setPendingValidations] = useState<Validation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchPendingValidations = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await validationService.getValidationsRequiringReview();
        if (mounted) {
          setPendingValidations(data);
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

    fetchPendingValidations();

    return () => {
      mounted = false;
    };
  }, []);

  return { pendingValidations, loading, error };
}

/**
 * Hook for validation statistics
 */
export function useValidationStats() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await validationService.getValidationStatistics();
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