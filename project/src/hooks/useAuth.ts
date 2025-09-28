/**
 * React Authentication Hooks
 * 
 * This module provides React hooks for managing authentication state,
 * including user session, loading states, and authentication actions.
 */

import { useState, useEffect, useCallback } from 'react';
import { User, Session, AuthError, AuthChangeEvent } from '@supabase/supabase-js';
import { authService } from '../lib/supabase/auth';
import type { UseAuthReturn, AuthResponse } from '../lib/supabase/types';

/**
 * Main authentication hook
 * Provides authentication state and methods for signin, signup, signout
 */
export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<AuthError | null>(null);

  // Initialize auth state
  useEffect(() => {
    let mounted = true;

    const initializeAuth = async () => {
      try {
        const currentSession = await authService.getSession();
        if (mounted) {
          setSession(currentSession);
          setUser(currentSession?.user || null);
          setLoading(false);
        }
      } catch (err) {
        if (mounted) {
          setError(err as AuthError);
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
    };
  }, []);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = authService.onAuthStateChange(
      (event: AuthChangeEvent, session: Session | null) => {
        setSession(session);
        setUser(session?.user || null);
        setLoading(false);
        
        // Clear error on successful auth state change
        if (session) {
          setError(null);
        }
      }
    );

    return unsubscribe;
  }, []);

  // Sign in method
  const signIn = useCallback(async (email: string, password: string): Promise<AuthResponse> => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authService.signIn(email, password);
      
      if (response.error) {
        setError(response.error);
      }
      
      return response;
    } catch (err) {
      const authError = err as AuthError;
      setError(authError);
      return { user: null, session: null, error: authError };
    } finally {
      setLoading(false);
    }
  }, []);

  // Sign up method
  const signUp = useCallback(async (email: string, password: string): Promise<AuthResponse> => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await authService.signUp(email, password);
      
      if (response.error) {
        setError(response.error);
      }
      
      return response;
    } catch (err) {
      const authError = err as AuthError;
      setError(authError);
      return { user: null, session: null, error: authError };
    } finally {
      setLoading(false);
    }
  }, []);

  // Sign out method
  const signOut = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    
    try {
      await authService.signOut();
    } catch (err) {
      setError(err as AuthError);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    user,
    session,
    loading,
    error,
    signIn,
    signUp,
    signOut
  };
}

/**
 * Hook to check if user is authenticated
 */
export function useIsAuthenticated(): boolean {
  const { user, session } = useAuth();
  return !!(user && session);
}

/**
 * Hook to get the current user's access token
 */
export function useAccessToken(): string | null {
  const { session } = useAuth();
  return session?.access_token || null;
}

/**
 * Hook for protected routes - returns loading state while checking auth
 */
export function useAuthGuard(): { isAuthenticated: boolean; loading: boolean } {
  const { user, session, loading } = useAuth();
  
  return {
    isAuthenticated: !!(user && session),
    loading
  };
}