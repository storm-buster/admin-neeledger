/**
 * React KYC Hook
 * 
 * This hook provides React integration for KYC/account operations
 * including account management, KYC status updates, and filtering.
 */

import { useState, useEffect, useCallback } from 'react';
import { kycService } from '../lib/supabase/services';
import type { Account } from '../types';

export interface UseKYCReturn {
  accounts: Account[];
  loading: boolean;
  error: string | null;
  createAccount: (account: Omit<Account, 'id'>) => Promise<Account | null>;
  updateAccount: (id: string, updates: Partial<Account>) => Promise<Account | null>;
  updateKYCStatus: (id: string, status: Account['kycStatus'], document?: string) => Promise<Account | null>;
  deleteAccount: (id: string) => Promise<boolean>;
  refreshAccounts: () => Promise<void>;
}

/**
 * Hook for managing KYC accounts
 */
export function useKYC(): UseKYCReturn {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch all accounts
  const fetchAccounts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await kycService.getAllAccounts();
      setAccounts(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  // Create account
  const createAccount = useCallback(async (account: Omit<Account, 'id'>): Promise<Account | null> => {
    try {
      setError(null);
      const userId = 'current-user-id'; // TODO: Get from auth context
      const newAccount = await kycService.createAccount(account, userId);
      setAccounts(prev => [newAccount, ...prev]);
      return newAccount;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update account
  const updateAccount = useCallback(async (id: string, updates: Partial<Account>): Promise<Account | null> => {
    try {
      setError(null);
      const updatedAccount = await kycService.updateAccount(id, updates);
      setAccounts(prev => prev.map(a => a.id === id ? updatedAccount : a));
      return updatedAccount;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Update KYC status
  const updateKYCStatus = useCallback(async (
    id: string, 
    status: Account['kycStatus'], 
    document?: string
  ): Promise<Account | null> => {
    try {
      setError(null);
      const updatedAccount = await kycService.updateKYCStatus(id, status, document);
      setAccounts(prev => prev.map(a => a.id === id ? updatedAccount : a));
      return updatedAccount;
    } catch (err) {
      setError((err as Error).message);
      return null;
    }
  }, []);

  // Delete account
  const deleteAccount = useCallback(async (id: string): Promise<boolean> => {
    try {
      setError(null);
      const success = await kycService.deleteAccount(id);
      if (success) {
        setAccounts(prev => prev.filter(a => a.id !== id));
      }
      return success;
    } catch (err) {
      setError((err as Error).message);
      return false;
    }
  }, []);

  // Refresh accounts
  const refreshAccounts = useCallback(async () => {
    await fetchAccounts();
  }, [fetchAccounts]);

  return {
    accounts,
    loading,
    error,
    createAccount,
    updateAccount,
    updateKYCStatus,
    deleteAccount,
    refreshAccounts
  };
}

/**
 * Hook for pending KYC accounts
 */
export function usePendingKYC() {
  const [pendingAccounts, setPendingAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchPendingAccounts = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await kycService.getPendingKYCAccounts();
        if (mounted) {
          setPendingAccounts(data);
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

    fetchPendingAccounts();

    return () => {
      mounted = false;
    };
  }, []);

  return { pendingAccounts, loading, error };
}

/**
 * Hook for KYC statistics
 */
export function useKYCStats() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await kycService.getKYCStatistics();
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