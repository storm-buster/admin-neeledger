/**
 * React Verification Hook
 * 
 * This hook provides React integration for verification operations
 * including verification submissions, credit recommendations, and cycle tracking.
 */

import { useState, useEffect, useCallback } from 'react';
import { verificationService } from '../lib/supabase/services';
import type { Verification } from '../types';

export interface UseVerificationReturn {
  verifications: Verification[];
  loading: boolean;
  error: string | null;
  createVerification: (verification: Omit<Verification, 'id'>) => Promise<Verification | null>;
  updateVerificationStatus: (
    projectId: string,
    cycle: number,
    status: Verification['status'],
    report?: string,
    creditsRecommended?: number,
    comments?: string
  ) => Promise<Verification | null>;
  approveAndIssueCredits: (
    projectId: string,
    cycle: number,
    creditsToIssue: number,
    report: string
  ) => Promise<Verification | null>;
  assignToACVA: (projectId: string, cycle: number, acvaId: string) => Promise<Verification | null>;
  refreshVerifications: () => Promise<void>;
}

/**
 * Hook for managing verifications
 */
export function useVerification(): UseVerificationReturn {
  const [verifications, setVerifications] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all verifications
  const fetchVerifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await verificationService.getAllVerifications();
      setVerifications(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchVerifications();
  }, [fetchVerifications]);

  // Create verification
  const createVerification = useCallback(async (verification: Omit<Verification, 'id'>): Promise<Verification | null> => {
    try {
      setError(null);
      const userId = 'current-user-id'; // TODO: Get from auth context
      const newVerification = await verificationService.createVerification(verification, userId);
      setVerifications(prev => [newVerification, ...prev]);
      return newVerification;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update verification status
  const updateVerificationStatus = useCallback(async (
    projectId: string,
    cycle: number,
    status: Verification['status'],
    report?: string,
    creditsRecommended?: number,
    comments?: string
  ): Promise<Verification | null> => {
    try {
      setError(null);
      const updatedVerification = await verificationService.updateVerificationStatus(
        projectId,
        cycle,
        status,
        report,
        creditsRecommended,
        comments
      );
      setVerifications(prev => prev.map(v => 
        v.projectId === projectId && v.currentCycle === cycle ? updatedVerification : v
      ));
      return updatedVerification;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Approve verification and issue credits
  const approveAndIssueCredits = useCallback(async (
    projectId: string,
    cycle: number,
    creditsToIssue: number,
    report: string
  ): Promise<Verification | null> => {
    try {
      setError(null);
      const updatedVerification = await verificationService.approveVerificationAndIssueCredits(
        projectId,
        cycle,
        creditsToIssue,
        report
      );
      setVerifications(prev => prev.map(v => 
        v.projectId === projectId && v.currentCycle === cycle ? updatedVerification : v
      ));
      return updatedVerification;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Assign verification to ACVA
  const assignToACVA = useCallback(async (
    projectId: string, 
    cycle: number, 
    acvaId: string
  ): Promise<Verification | null> => {
    try {
      setError(null);
      const updatedVerification = await verificationService.assignVerificationToACVA(
        projectId, 
        cycle, 
        acvaId
      );
      setVerifications(prev => prev.map(v => 
        v.projectId === projectId && v.currentCycle === cycle ? updatedVerification : v
      ));
      return updatedVerification;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Refresh verifications
  const refreshVerifications = useCallback(async () => {
    await fetchVerifications();
  }, [fetchVerifications]);

  return {
    verifications,
    loading,
    error,
    createVerification,
    updateVerificationStatus,
    approveAndIssueCredits,
    assignToACVA,
    refreshVerifications
  };
}

/**
 * Hook for pending verifications
 */
export function usePendingVerifications() {
  const [pendingVerifications, setPendingVerifications] = useState<Verification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchPendingVerifications = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await verificationService.getVerificationsRequiringReview();
        if (mounted) {
          setPendingVerifications(data);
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

    fetchPendingVerifications();

    return () => {
      mounted = false;
    };
  }, []);

  return { pendingVerifications, loading, error };
}

/**
 * Hook for verification history of a project
 */
export function useVerificationHistory(projectId: string) {
  const [history, setHistory] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchHistory = async () => {
      if (!projectId) return;

      try {
        setLoading(true);
        setError(null);
        const data = await verificationService.getVerificationHistory(projectId);
        if (mounted) {
          setHistory(data);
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

    fetchHistory();

    return () => {
      mounted = false;
    };
  }, [projectId]);

  return { history, loading, error };
}

/**
 * Hook for verification statistics
 */
export function useVerificationStats() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await verificationService.getVerificationStatistics();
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