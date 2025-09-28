/**
 * React Supabase Client Hook
 * 
 * This module provides React hooks for accessing the Supabase client
 * and managing connection state.
 */

import { useState, useEffect } from 'react';
import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient, testSupabaseConnection } from '../lib/supabase/client';
import type { UseSupabaseReturn } from '../lib/supabase/types';

/**
 * Hook to access the Supabase client with connection state
 */
export function useSupabase(): UseSupabaseReturn {
  const [client] = useState<SupabaseClient>(() => getSupabaseClient());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    let mounted = true;

    const checkConnection = async () => {
      try {
        const connected = await testSupabaseConnection();
        
        if (mounted) {
          setIsConnected(connected);
          setIsLoading(false);
          
          if (!connected) {
            setError(new Error('Failed to connect to Supabase'));
          } else {
            setError(null);
          }
        }
      } catch (err) {
        if (mounted) {
          setError(err as Error);
          setIsConnected(false);
          setIsLoading(false);
        }
      }
    };

    checkConnection();

    return () => {
      mounted = false;
    };
  }, []);

  return {
    client,
    isLoading,
    error,
    isConnected
  };
}

/**
 * Hook to get just the Supabase client (without connection state)
 * Use this when you just need the client and don't care about connection status
 */
export function useSupabaseClient(): SupabaseClient {
  return getSupabaseClient();
}