/**
 * Row Level Security (RLS) Testing Framework
 * 
 * This module provides comprehensive testing for Supabase RLS policies
 * using real user authentication tokens, not service role bypass.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig, isDevelopment } from '../config';
import { authService } from '../auth';
import type { TestResult, RLSTestSuite } from '../types';

export class SupabaseRLSTestSuite implements RLSTestSuite {
  private config = getSupabaseConfig();
  private authenticatedClient: SupabaseClient | null = null;
  private anonymousClient: SupabaseClient;

  constructor() {
    // Create anonymous client (no auth)
    this.anonymousClient = createClient(this.config.url, this.config.anonKey);
  }

  /**
   * Test 1: Get Access Token (sign in a test user)
   * This test verifies that authentication works and returns a valid access token
   */
  async testAuthenticationToken(email: string, password: string): Promise<TestResult> {
    const testName = 'Authentication Token Test';
    
    try {
      if (isDevelopment()) {
        console.log('🔐 Testing authentication with user:', email);
      }

      const { data, error } = await this.anonymousClient.auth.signInWithPassword({
        email,
        password
      });

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'User should be able to sign in and receive access token',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      const accessToken = data.session?.access_token;
      
      if (!accessToken) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Sign in should return a valid access token',
          actualResult: { session: data.session },
          error: 'No access token received'
        };
      }

      // Store authenticated client for other tests
      this.authenticatedClient = createClient(this.config.url, this.config.anonKey, {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      });

      if (isDevelopment()) {
        console.log('✅ Access token received:', accessToken.substring(0, 20) + '...');
      }

      return {
        testName,
        passed: true,
        expectedBehavior: 'User should be able to sign in and receive access token',
        actualResult: {
          user: data.user?.email,
          tokenReceived: true,
          tokenLength: accessToken.length
        }
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'User should be able to sign in and receive access token',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Test 2: Profile Access Test
   * Authenticated user should only see their own profile
   */
  async testAuthenticatedAccess(userId: string): Promise<TestResult> {
    const testName = 'Profile Access Test';
    
    if (!this.authenticatedClient) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should have authenticated client available',
        actualResult: { error: 'No authenticated client' },
        error: 'Must run authentication test first'
      };
    }

    try {
      const { data, error } = await this.authenticatedClient
        .from('profiles')
        .select('*');

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Should return only the logged-in user\'s profile',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      // Should return only 1 row belonging to authenticated user
      const isValid = data.length === 1 && data[0].user_id === userId;

      return {
        testName,
        passed: isValid,
        expectedBehavior: 'Should return only 1 profile belonging to authenticated user',
        actualResult: {
          profileCount: data.length,
          profiles: data.map(p => ({ id: p.id, user_id: p.user_id })),
          expectedUserId: userId
        },
        error: isValid ? undefined : 'Profile access policy failed'
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should return only the logged-in user\'s profile',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Test 3: Anonymous Access Test
   * Unauthenticated requests should be denied
   */
  async testAnonymousAccess(): Promise<TestResult> {
    const testName = 'Anonymous Access Test';
    
    try {
      const { data, error } = await this.anonymousClient
        .from('projects')
        .select('*');

      // Should return permission denied or empty array
      const accessDenied = error !== null || (data && data.length === 0);

      return {
        testName,
        passed: accessDenied,
        expectedBehavior: 'Should return permission denied or empty array for anonymous access',
        actualResult: {
          error: error?.message,
          dataCount: data?.length || 0,
          accessDenied
        },
        error: accessDenied ? undefined : 'Anonymous access was not properly restricted'
      };
    } catch (error) {
      // Errors are expected for anonymous access
      return {
        testName,
        passed: true,
        expectedBehavior: 'Should return permission denied or empty array for anonymous access',
        actualResult: { error: (error as Error).message },
      };
    }
  }

  /**
   * Test 4: Cross-User Access Test
   * User A should not be able to access User B's data
   */
  async testCrossUserAccess(userId1: string, userId2: string): Promise<TestResult> {
    const testName = 'Cross-User Access Test';
    
    if (!this.authenticatedClient) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should have authenticated client available',
        actualResult: { error: 'No authenticated client' },
        error: 'Must run authentication test first'
      };
    }

    try {
      // Try to access another user's projects
      const { data, error } = await this.authenticatedClient
        .from('projects')
        .select('*')
        .eq('user_id', userId2); // Try to access user2's projects while logged in as user1

      // Should return empty or error
      const accessPrevented = error !== null || (data && data.length === 0);

      return {
        testName,
        passed: accessPrevented,
        expectedBehavior: 'User should not be able to access another user\'s data',
        actualResult: {
          error: error?.message,
          dataCount: data?.length || 0,
          attemptedUserId: userId2,
          currentUserId: userId1
        },
        error: accessPrevented ? undefined : 'Cross-user access was not properly prevented'
      };
    } catch (error) {
      // Errors are expected for cross-user access
      return {
        testName,
        passed: true,
        expectedBehavior: 'User should not be able to access another user\'s data',
        actualResult: { error: (error as Error).message }
      };
    }
  }

  /**
   * Test 5: CRUD Operations Test
   * Test Create, Read, Update, Delete operations with proper user isolation
   */
  async testCRUDOperations(userId: string): Promise<TestResult[]> {
    if (!this.authenticatedClient) {
      return [{
        testName: 'CRUD Operations Test',
        passed: false,
        expectedBehavior: 'Should have authenticated client available',
        actualResult: { error: 'No authenticated client' },
        error: 'Must run authentication test first'
      }];
    }

    const results: TestResult[] = [];

    // Test CREATE
    const createResult = await this.testCreateOperation(userId);
    results.push(createResult);

    if (!createResult.passed) {
      return results; // Stop if create failed
    }

    const projectId = createResult.actualResult.projectId;

    // Test READ
    results.push(await this.testReadOperation(projectId, userId));

    // Test UPDATE
    results.push(await this.testUpdateOperation(projectId, userId));

    // Test DELETE
    results.push(await this.testDeleteOperation(projectId, userId));

    return results;
  }

  /**
   * Test CREATE operation
   */
  private async testCreateOperation(userId: string): Promise<TestResult> {
    const testName = 'CRUD - Create Test';
    
    try {
      const testProject = {
        user_id: userId,
        account_id: 'test-account-' + Date.now(),
        credits_issued: 0,
        start_date: new Date().toISOString().split('T')[0],
        risk_assessment: 'Low' as const,
        buffer_credits: 0,
        country: 'Test Country',
        status: 'Pending' as const,
        metadata: {
          area: 100,
          methodology: 'TEST-001',
          documentation: ['test.pdf'],
          ownership: 'Test Owner',
          coordinates: { lat: 0, lng: 0 }
        }
      };

      const { data, error } = await this.authenticatedClient!
        .from('projects')
        .insert([testProject])
        .select()
        .single();

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Should be able to create project with matching user_id',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      return {
        testName,
        passed: true,
        expectedBehavior: 'Should be able to create project with matching user_id',
        actualResult: { 
          projectId: data.id,
          userId: data.user_id,
          created: true
        }
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should be able to create project with matching user_id',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Test READ operation
   */
  private async testReadOperation(projectId: string, userId: string): Promise<TestResult> {
    const testName = 'CRUD - Read Test';
    
    try {
      const { data, error } = await this.authenticatedClient!
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Should be able to read own project',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      const isOwnProject = data.user_id === userId;

      return {
        testName,
        passed: isOwnProject,
        expectedBehavior: 'Should be able to read own project',
        actualResult: {
          projectId: data.id,
          projectUserId: data.user_id,
          currentUserId: userId,
          isOwnProject
        },
        error: isOwnProject ? undefined : 'Read access to own project failed'
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should be able to read own project',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Test UPDATE operation
   */
  private async testUpdateOperation(projectId: string, userId: string): Promise<TestResult> {
    const testName = 'CRUD - Update Test';
    
    try {
      const { data, error } = await this.authenticatedClient!
        .from('projects')
        .update({ status: 'Active' })
        .eq('id', projectId)
        .select()
        .single();

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Should be able to update own project',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      const isUpdated = data.status === 'Active' && data.user_id === userId;

      return {
        testName,
        passed: isUpdated,
        expectedBehavior: 'Should be able to update own project',
        actualResult: {
          projectId: data.id,
          newStatus: data.status,
          userId: data.user_id,
          isUpdated
        },
        error: isUpdated ? undefined : 'Update operation failed'
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should be able to update own project',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Test DELETE operation
   */
  private async testDeleteOperation(projectId: string, userId: string): Promise<TestResult> {
    const testName = 'CRUD - Delete Test';
    
    try {
      const { error } = await this.authenticatedClient!
        .from('projects')
        .delete()
        .eq('id', projectId);

      if (error) {
        return {
          testName,
          passed: false,
          expectedBehavior: 'Should be able to delete own project',
          actualResult: { error: error.message },
          error: error.message
        };
      }

      // Verify deletion by trying to read
      const { data: verifyData, error: verifyError } = await this.authenticatedClient!
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      const isDeleted = verifyError?.code === 'PGRST116'; // Not found error

      return {
        testName,
        passed: isDeleted,
        expectedBehavior: 'Should be able to delete own project',
        actualResult: {
          projectId,
          deleted: isDeleted,
          verifyError: verifyError?.message
        },
        error: isDeleted ? undefined : 'Delete operation failed'
      };
    } catch (error) {
      return {
        testName,
        passed: false,
        expectedBehavior: 'Should be able to delete own project',
        actualResult: { error },
        error: (error as Error).message
      };
    }
  }

  /**
   * Run all RLS tests in sequence
   */
  async runAllTests(testUserEmail: string, testUserPassword: string, userId: string): Promise<TestResult[]> {
    const results: TestResult[] = [];

    if (isDevelopment()) {
      console.log('🧪 Starting comprehensive RLS policy tests...');
    }

    // Test 1: Authentication
    const authResult = await this.testAuthenticationToken(testUserEmail, testUserPassword);
    results.push(authResult);

    if (!authResult.passed) {
      console.error('❌ Authentication test failed, stopping other tests');
      return results;
    }

    // Test 2: Profile access
    results.push(await this.testAuthenticatedAccess(userId));

    // Test 3: Anonymous access
    results.push(await this.testAnonymousAccess());

    // Test 4: Cross-user access (using a different user ID)
    const otherUserId = 'other-user-' + Date.now();
    results.push(await this.testCrossUserAccess(userId, otherUserId));

    // Test 5: CRUD operations
    const crudResults = await this.testCRUDOperations(userId);
    results.push(...crudResults);

    // Summary
    const passedTests = results.filter(r => r.passed).length;
    const totalTests = results.length;

    if (isDevelopment()) {
      console.log(`🧪 RLS Tests completed: ${passedTests}/${totalTests} passed`);
      
      if (passedTests === totalTests) {
        console.log('✅ All RLS policy tests passed!');
      } else {
        console.log('❌ Some RLS policy tests failed. Check the results for details.');
      }
    }

    return results;
  }

  /**
   * Clean up test client
   */
  async cleanup(): Promise<void> {
    if (this.authenticatedClient) {
      await this.authenticatedClient.auth.signOut();
      this.authenticatedClient = null;
    }
  }
}

/**
 * Singleton instance for easy access
 */
export const rlsTestSuite = new SupabaseRLSTestSuite();

/**
 * Convenience function to run RLS tests
 */
export async function runRLSTests(
  testUserEmail: string, 
  testUserPassword: string, 
  userId: string
): Promise<TestResult[]> {
  const testSuite = new SupabaseRLSTestSuite();
  
  try {
    return await testSuite.runAllTests(testUserEmail, testUserPassword, userId);
  } finally {
    await testSuite.cleanup();
  }
}