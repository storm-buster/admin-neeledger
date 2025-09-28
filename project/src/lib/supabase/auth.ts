/**
 * Supabase Authentication Service
 * 
 * This module provides authentication functionality including signup, signin, signout,
 * session management, and user state tracking.
 */

import { 
  User, 
  Session, 
  AuthError, 
  AuthChangeEvent,
  AuthResponse as SupabaseAuthResponse 
} from '@supabase/supabase-js';
import { getSupabaseClient } from './client';
import { isDevelopment } from './config';
import type { AuthResponse, AuthState } from './types';

export class AuthService {
  private client = getSupabaseClient();

  /**
   * Sign up a new user with email and password
   * @param email User's email address
   * @param password User's password
   * @returns Promise<AuthResponse>
   */
  async signUp(email: string, password: string): Promise<AuthResponse> {
    try {
      if (isDevelopment()) {
        console.log('🔐 Attempting to sign up user:', email);
      }

      const { data, error } = await this.client.auth.signUp({
        email,
        password,
      });

      if (error) {
        console.error('❌ Sign up failed:', error.message);
        return { user: null, session: null, error };
      }

      if (isDevelopment()) {
        console.log('✅ Sign up successful:', data.user?.email);
      }

      return {
        user: data.user,
        session: data.session,
        error: null
      };
    } catch (error) {
      const authError = error as AuthError;
      console.error('❌ Sign up error:', authError);
      return { user: null, session: null, error: authError };
    }
  }

  /**
   * Sign in an existing user with email and password
   * @param email User's email address
   * @param password User's password
   * @returns Promise<AuthResponse>
   */
  async signIn(email: string, password: string): Promise<AuthResponse> {
    try {
      if (isDevelopment()) {
        console.log('🔐 Attempting to sign in user:', email);
      }

      const { data, error } = await this.client.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('❌ Sign in failed:', error.message);
        return { user: null, session: null, error };
      }

      if (isDevelopment()) {
        console.log('✅ Sign in successful:', data.user?.email);
        console.log('🎫 Access token received:', data.session?.access_token ? 'Yes' : 'No');
      }

      return {
        user: data.user,
        session: data.session,
        error: null
      };
    } catch (error) {
      const authError = error as AuthError;
      console.error('❌ Sign in error:', authError);
      return { user: null, session: null, error: authError };
    }
  }

  /**
   * Sign out the current user
   * @returns Promise<void>
   */
  async signOut(): Promise<void> {
    try {
      if (isDevelopment()) {
        console.log('🚪 Signing out user...');
      }

      const { error } = await this.client.auth.signOut();

      if (error) {
        console.error('❌ Sign out failed:', error.message);
        throw error;
      }

      if (isDevelopment()) {
        console.log('✅ Sign out successful');
      }
    } catch (error) {
      console.error('❌ Sign out error:', error);
      throw error;
    }
  }

  /**
   * Get the current authenticated user
   * @returns Promise<User | null>
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      const { data: { user }, error } = await this.client.auth.getUser();

      if (error) {
        console.error('❌ Get current user failed:', error.message);
        return null;
      }

      return user;
    } catch (error) {
      console.error('❌ Get current user error:', error);
      return null;
    }
  }

  /**
   * Get the current session
   * @returns Promise<Session | null>
   */
  async getSession(): Promise<Session | null> {
    try {
      const { data: { session }, error } = await this.client.auth.getSession();

      if (error) {
        console.error('❌ Get session failed:', error.message);
        return null;
      }

      return session;
    } catch (error) {
      console.error('❌ Get session error:', error);
      return null;
    }
  }

  /**
   * Listen to authentication state changes
   * @param callback Function to call when auth state changes
   * @returns Unsubscribe function
   */
  onAuthStateChange(
    callback: (event: AuthChangeEvent, session: Session | null) => void
  ): () => void {
    const { data: { subscription } } = this.client.auth.onAuthStateChange(
      (event, session) => {
        if (isDevelopment()) {
          console.log('🔄 Auth state changed:', event, session?.user?.email || 'No user');
        }
        callback(event, session);
      }
    );

    // Return unsubscribe function
    return () => {
      subscription.unsubscribe();
    };
  }

  /**
   * Check if a user is currently authenticated
   * @returns Promise<boolean>
   */
  async isAuthenticated(): Promise<boolean> {
    const session = await this.getSession();
    return session !== null && session.expires_at ? new Date(session.expires_at * 1000) > new Date() : false;
  }

  /**
   * Get the current user's access token
   * @returns Promise<string | null>
   */
  async getAccessToken(): Promise<string | null> {
    const session = await this.getSession();
    return session?.access_token || null;
  }

  /**
   * Refresh the current session
   * @returns Promise<AuthResponse>
   */
  async refreshSession(): Promise<AuthResponse> {
    try {
      const { data, error } = await this.client.auth.refreshSession();

      if (error) {
        console.error('❌ Session refresh failed:', error.message);
        return { user: null, session: null, error };
      }

      if (isDevelopment()) {
        console.log('✅ Session refreshed successfully');
      }

      return {
        user: data.user,
        session: data.session,
        error: null
      };
    } catch (error) {
      const authError = error as AuthError;
      console.error('❌ Session refresh error:', authError);
      return { user: null, session: null, error: authError };
    }
  }
}

// Export singleton instance
export const authService = new AuthService();