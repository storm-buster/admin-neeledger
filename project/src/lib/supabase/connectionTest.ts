/**
 * Supabase Connection Test Utility
 * 
 * This module provides utilities to test and validate the Supabase connection
 * during application startup and development.
 */

import { testSupabaseConnection, getSupabaseConfig } from './client';
import { isDevelopment } from './config';

/**
 * Performs a comprehensive connection test
 * @returns Promise<boolean> - true if all tests pass
 */
export async function performConnectionTest(): Promise<boolean> {
  if (isDevelopment()) {
    console.log('🔍 Starting Supabase connection tests...');
  }
  
  try {
    // Test 1: Configuration validation
    const config = getSupabaseConfig();
    if (isDevelopment()) {
      console.log('✅ Configuration validation passed');
      console.log('📍 Project URL:', config.url);
    }
    
    // Test 2: Client connection
    const isConnected = await testSupabaseConnection();
    if (!isConnected) {
      throw new Error('Connection test failed');
    }
    
    if (isDevelopment()) {
      console.log('✅ All Supabase connection tests passed');
    }
    
    return true;
  } catch (error) {
    console.error('❌ Supabase connection test failed:', error);
    
    if (isDevelopment()) {
      console.log('\n🔧 Troubleshooting tips:');
      console.log('1. Check your .env file exists and contains valid Supabase credentials');
      console.log('2. Verify VITE_SUPABASE_URL format: https://your-project.supabase.co');
      console.log('3. Ensure VITE_SUPABASE_ANON_KEY is the anonymous key (not service_role)');
      console.log('4. Check your internet connection');
      console.log('5. Verify your Supabase project is active and accessible');
    }
    
    return false;
  }
}

/**
 * Initializes Supabase connection with error handling
 * Call this during application startup
 */
export async function initializeSupabase(): Promise<void> {
  try {
    const success = await performConnectionTest();
    if (!success) {
      throw new Error('Failed to initialize Supabase connection');
    }
  } catch (error) {
    console.error('❌ Supabase initialization failed:', error);
    
    // In development, we might want to continue without Supabase
    // In production, this might be a critical error
    if (!isDevelopment()) {
      throw error;
    }
  }
}