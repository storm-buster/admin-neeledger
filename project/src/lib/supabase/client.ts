/**
 * Supabase Client Configuration
 * 
 * This module provides the main Supabase client instance and connection utilities.
 * It handles client initialization, connection testing, and provides a singleton pattern.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig, isDevelopment } from './config';

export interface SupabaseClientWrapper {
  client: SupabaseClient;
  isConnected: boolean;
  testConnection(): Promise<boolean>;
}

/**
 * Singleton Supabase client instance
 */
let supabaseInstance: SupabaseClient | null = null;

/**
 * Creates and configures the Supabase client
 * @returns Configured SupabaseClient instance
 */
function createSupabaseClient(): SupabaseClient {
  try {
    const config = getSupabaseConfig();
    
    const client = createClient(config.url, config.anonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      },
      // Enable real-time subscriptions
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    });
    
    if (isDevelopment()) {
      console.log('✅ Supabase client initialized successfully');
      console.log('🔗 Project URL:', config.url);
    }
    
    return client;
  } catch (error) {
    console.error('❌ Failed to initialize Supabase client:', error);
    throw error;
  }
}

/**
 * Gets the singleton Supabase client instance
 * @returns SupabaseClient instance
 */
export function getSupabaseClient(): SupabaseClient {
  if (!supabaseInstance) {
    supabaseInstance = createSupabaseClient();
  }
  return supabaseInstance;
}

/**
 * Tests the connection to Supabase
 * @returns Promise<boolean> - true if connection is successful
 */
export async function testSupabaseConnection(): Promise<boolean> {
  try {
    const client = getSupabaseClient();
    
    // Test connection by making a simple query to the auth endpoint
    const { data, error } = await client.auth.getSession();
    
    if (error && error.message !== 'Auth session missing!') {
      console.error('❌ Supabase connection test failed:', error);
      return false;
    }
    
    if (isDevelopment()) {
      console.log('✅ Supabase connection test successful');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Supabase connection test failed:', error);
    return false;
  }
}

/**
 * Creates a wrapper object with the client and connection utilities
 * @returns SupabaseClientWrapper
 */
export function createSupabaseWrapper(): SupabaseClientWrapper {
  const client = getSupabaseClient();
  
  return {
    client,
    isConnected: false, // Will be updated after connection test
    testConnection: testSupabaseConnection
  };
}

/**
 * Default export - the main Supabase client instance
 */
export const supabase = getSupabaseClient();