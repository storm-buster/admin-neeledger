/**
 * Supabase Debug Utilities
 * 
 * This module provides debugging utilities to help diagnose Supabase connection
 * and data access issues.
 */

import { getSupabaseClient } from './client';
import { isDevelopment } from './config';

export interface DebugResult {
  test: string;
  success: boolean;
  message: string;
  data?: any;
  error?: any;
}

/**
 * Comprehensive Supabase debugging function
 */
export async function debugSupabaseConnection(): Promise<DebugResult[]> {
  const results: DebugResult[] = [];
  const client = getSupabaseClient();

  console.log('🔍 Starting Supabase debugging...');

  // Test 1: Basic connection
  try {
    const { data, error } = await client.auth.getSession();
    results.push({
      test: 'Basic Connection',
      success: !error || error.message === 'Auth session missing!',
      message: error ? error.message : 'Connection successful',
      data: data ? { hasSession: !!data.session } : null,
      error: error
    });
  } catch (error) {
    results.push({
      test: 'Basic Connection',
      success: false,
      message: 'Connection failed',
      error
    });
  }

  // Test 2: Check if projects table exists
  try {
    const { data, error } = await client
      .from('projects')
      .select('count', { count: 'exact', head: true });
    
    results.push({
      test: 'Projects Table Exists',
      success: !error,
      message: error ? `Table error: ${error.message}` : `Table exists with ${data || 0} rows`,
      data: { count: data },
      error
    });
  } catch (error) {
    results.push({
      test: 'Projects Table Exists',
      success: false,
      message: 'Failed to query projects table',
      error
    });
  }

  // Test 3: Try to fetch projects (this will show RLS issues)
  try {
    const { data, error } = await client
      .from('projects')
      .select('*')
      .limit(5);
    
    results.push({
      test: 'Fetch Projects Data',
      success: !error,
      message: error ? `Data fetch error: ${error.message}` : `Fetched ${data?.length || 0} projects`,
      data: data ? { projectCount: data.length, sampleProject: data[0] } : null,
      error
    });
  } catch (error) {
    results.push({
      test: 'Fetch Projects Data',
      success: false,
      message: 'Failed to fetch projects',
      error
    });
  }

  // Test 4: Check authentication status
  try {
    const { data: { user }, error } = await client.auth.getUser();
    results.push({
      test: 'Authentication Status',
      success: !error,
      message: user ? `Authenticated as: ${user.email}` : 'Not authenticated',
      data: user ? { userId: user.id, email: user.email } : null,
      error
    });
  } catch (error) {
    results.push({
      test: 'Authentication Status',
      success: false,
      message: 'Failed to check auth status',
      error
    });
  }

  // Test 5: Check other tables
  const tables = ['accounts', 'acvas', 'validations', 'verifications'];
  for (const table of tables) {
    try {
      const { data, error } = await client
        .from(table)
        .select('count', { count: 'exact', head: true });
      
      results.push({
        test: `${table} Table`,
        success: !error,
        message: error ? `Error: ${error.message}` : `Table exists with ${data || 0} rows`,
        data: { count: data },
        error
      });
    } catch (error) {
      results.push({
        test: `${table} Table`,
        success: false,
        message: `Failed to query ${table} table`,
        error
      });
    }
  }

  // Test 6: Try anonymous access (should be blocked by RLS)
  try {
    const anonClient = getSupabaseClient();
    await anonClient.auth.signOut(); // Ensure we're anonymous
    
    const { data, error } = await anonClient
      .from('projects')
      .select('*')
      .limit(1);
    
    results.push({
      test: 'Anonymous Access (should be blocked)',
      success: !!error || (data && data.length === 0),
      message: error ? `Correctly blocked: ${error.message}` : 
               data && data.length === 0 ? 'Correctly returns empty' : 
               'WARNING: Anonymous access allowed!',
      data: { dataCount: data?.length || 0 },
      error
    });
  } catch (error) {
    results.push({
      test: 'Anonymous Access (should be blocked)',
      success: true,
      message: 'Correctly blocked with exception',
      error
    });
  }

  // Print results
  console.log('\n📊 Debug Results:');
  results.forEach((result, index) => {
    const icon = result.success ? '✅' : '❌';
    console.log(`${icon} ${index + 1}. ${result.test}: ${result.message}`);
    if (result.data && isDevelopment()) {
      console.log(`   Data:`, result.data);
    }
    if (result.error && !result.success) {
      console.log(`   Error:`, result.error);
    }
  });

  return results;
}

/**
 * Quick connection test
 */
export async function quickConnectionTest(): Promise<boolean> {
  try {
    const client = getSupabaseClient();
    const { error } = await client.auth.getSession();
    return !error || error.message === 'Auth session missing!';
  } catch (error) {
    console.error('Quick connection test failed:', error);
    return false;
  }
}

/**
 * Test specific table access
 */
export async function testTableAccess(tableName: string): Promise<DebugResult> {
  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from(tableName)
      .select('*')
      .limit(5);
    
    return {
      test: `${tableName} Access`,
      success: !error,
      message: error ? `Error: ${error.message}` : `Success: ${data?.length || 0} rows`,
      data: data ? { count: data.length, sample: data[0] } : null,
      error
    };
  } catch (error) {
    return {
      test: `${tableName} Access`,
      success: false,
      message: 'Exception occurred',
      error
    };
  }
}

/**
 * Create sample data for testing
 */
export async function createSampleProject(): Promise<DebugResult> {
  try {
    const client = getSupabaseClient();
    
    // First check if user is authenticated
    const { data: { user }, error: authError } = await client.auth.getUser();
    if (authError || !user) {
      return {
        test: 'Create Sample Project',
        success: false,
        message: 'User not authenticated. Please sign in first.',
        error: authError
      };
    }

    const sampleProject = {
      user_id: user.id,
      account_id: 'sample-account-' + Date.now(),
      credits_issued: 100,
      start_date: new Date().toISOString().split('T')[0],
      risk_assessment: 'Low',
      buffer_credits: 10,
      country: 'Sample Country',
      status: 'Active',
      metadata: {
        area: 100,
        methodology: 'SAMPLE-001',
        documentation: ['sample.pdf'],
        ownership: 'Sample Owner',
        coordinates: { lat: 0, lng: 0 },
        summary: 'This is a sample project for testing'
      }
    };

    const { data, error } = await client
      .from('projects')
      .insert([sampleProject])
      .select()
      .single();

    return {
      test: 'Create Sample Project',
      success: !error,
      message: error ? `Failed: ${error.message}` : 'Sample project created successfully',
      data: data ? { projectId: data.id } : null,
      error
    };
  } catch (error) {
    return {
      test: 'Create Sample Project',
      success: false,
      message: 'Exception occurred',
      error
    };
  }
}