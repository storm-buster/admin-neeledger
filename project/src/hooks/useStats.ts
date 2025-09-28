/**
 * React Stats Hook
 * 
 * This hook provides React integration for dashboard statistics
 * including real-time stats, time-series data, and system analytics.
 */

import { useState, useEffect, useCallback } from 'react';
import { statsService } from '../lib/supabase/services';
import type { DashboardStats } from '../types';

export interface UseStatsReturn {
  stats: DashboardStats | null;
  loading: boolean;
  error: string | null;
  refreshStats: () => Promise<void>;
}

/**
 * Hook for dashboard statistics
 */
export function useStats(): UseStatsReturn {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch dashboard stats
  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await statsService.getDashboardStats();
      setStats(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Refresh stats
  const refreshStats = useCallback(async () => {
    await fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refreshStats
  };
}

/**
 * Hook for comprehensive system statistics
 */
export function useSystemStats() {
  const [systemStats, setSystemStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchSystemStats = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await statsService.getSystemStatistics();
        if (mounted) {
          setSystemStats(data);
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

    fetchSystemStats();

    return () => {
      mounted = false;
    };
  }, []);

  return { systemStats, loading, error };
}

/**
 * Hook for time-series data (for charts)
 */
export function useTimeSeriesData(days: number = 30) {
  const [timeSeriesData, setTimeSeriesData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchTimeSeriesData = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await statsService.getTimeSeriesData(days);
        if (mounted) {
          setTimeSeriesData(data);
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

    fetchTimeSeriesData();

    return () => {
      mounted = false;
    };
  }, [days]);

  return { timeSeriesData, loading, error };
}

/**
 * Hook for real-time stats with auto-refresh
 */
export function useRealTimeStats(refreshInterval: number = 30000) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      setError(null);
      const data = await statsService.getDashboardStats();
      setStats(data);
      setLastUpdated(new Date());
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Auto-refresh
  useEffect(() => {
    if (refreshInterval <= 0) return;

    const interval = setInterval(fetchStats, refreshInterval);
    return () => clearInterval(interval);
  }, [fetchStats, refreshInterval]);

  return {
    stats,
    loading,
    error,
    lastUpdated,
    refresh: fetchStats
  };
}

/**
 * Hook for specific stat categories
 */
export function useCategoryStats(category: 'projects' | 'credits' | 'validations' | 'verifications' | 'accounts' | 'acvas') {
  const [categoryStats, setCategoryStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const fetchCategoryStats = async () => {
      try {
        setLoading(true);
        setError(null);
        
        let data;
        switch (category) {
          case 'projects':
            data = await statsService.getProjectStatistics();
            break;
          case 'credits':
            data = await statsService.getCreditStatistics();
            break;
          case 'validations':
            data = await statsService.getValidationStatistics();
            break;
          case 'verifications':
            data = await statsService.getVerificationStatistics();
            break;
          case 'accounts':
            data = await statsService.getAccountStatistics();
            break;
          case 'acvas':
            data = await statsService.getACVAStatistics();
            break;
          default:
            throw new Error(`Unknown category: ${category}`);
        }
        
        if (mounted) {
          setCategoryStats(data);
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

    fetchCategoryStats();

    return () => {
      mounted = false;
    };
  }, [category]);

  return { categoryStats, loading, error };
}