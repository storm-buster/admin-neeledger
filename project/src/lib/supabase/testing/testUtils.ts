/**
 * RLS Testing Utilities
 * 
 * This module provides additional utilities for RLS testing,
 * including test data creation, SQL verification helpers, and test reporting.
 */

import { isDevelopment } from '../config';
import type { TestResult } from '../types';

/**
 * Test user credentials for RLS testing
 */
export interface TestUser {
  email: string;
  password: string;
  userId?: string;
  role?: string;
}

/**
 * Test data factory for creating test users and data
 */
export class RLSTestDataFactory {
  /**
   * Generate test user credentials
   */
  static generateTestUser(suffix?: string): TestUser {
    const timestamp = Date.now();
    const userSuffix = suffix || timestamp.toString();
    
    return {
      email: `test.user.${userSuffix}@example.com`,
      password: 'TestPassword123!',
      role: 'user'
    };
  }

  /**
   * Generate multiple test users
   */
  static generateTestUsers(count: number): TestUser[] {
    return Array.from({ length: count }, (_, i) => 
      this.generateTestUser(`${Date.now()}.${i}`)
    );
  }

  /**
   * Create test project data
   */
  static createTestProject(userId: string, overrides?: any) {
    return {
      user_id: userId,
      account_id: `test-account-${Date.now()}`,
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
      },
      ...overrides
    };
  }

  /**
   * Create test account data
   */
  static createTestAccount(userId: string, overrides?: any) {
    return {
      user_id: userId,
      company_name: `Test Company ${Date.now()}`,
      account_type: 'Project Proponent' as const,
      email: `company.${Date.now()}@example.com`,
      registration_date: new Date().toISOString().split('T')[0],
      kyc_status: 'Pending' as const,
      ...overrides
    };
  }
}

/**
 * Test result analyzer and reporter
 */
export class RLSTestReporter {
  /**
   * Generate a comprehensive test report
   */
  static generateReport(results: TestResult[]): string {
    const passedTests = results.filter(r => r.passed);
    const failedTests = results.filter(r => !r.passed);
    
    let report = '# RLS Policy Test Report\n\n';
    report += `**Test Summary:** ${passedTests.length}/${results.length} tests passed\n\n`;
    
    if (passedTests.length === results.length) {
      report += '✅ **All tests passed!** Your RLS policies are working correctly.\n\n';
    } else {
      report += '❌ **Some tests failed.** Please review the failed tests below.\n\n';
    }
    
    // Passed tests
    if (passedTests.length > 0) {
      report += '## ✅ Passed Tests\n\n';
      passedTests.forEach(test => {
        report += `- **${test.testName}**: ${test.expectedBehavior}\n`;
      });
      report += '\n';
    }
    
    // Failed tests
    if (failedTests.length > 0) {
      report += '## ❌ Failed Tests\n\n';
      failedTests.forEach(test => {
        report += `### ${test.testName}\n`;
        report += `**Expected:** ${test.expectedBehavior}\n`;
        report += `**Error:** ${test.error}\n`;
        report += `**Details:** \`${JSON.stringify(test.actualResult, null, 2)}\`\n\n`;
      });
    }
    
    // Recommendations
    if (failedTests.length > 0) {
      report += '## 🔧 Recommendations\n\n';
      
      const authFailed = failedTests.some(t => t.testName.includes('Authentication'));
      const profileFailed = failedTests.some(t => t.testName.includes('Profile'));
      const anonFailed = failedTests.some(t => t.testName.includes('Anonymous'));
      const crudFailed = failedTests.some(t => t.testName.includes('CRUD'));
      
      if (authFailed) {
        report += '- **Authentication Issues**: Check your Supabase project settings and ensure the test user exists.\n';
      }
      
      if (profileFailed) {
        report += '- **Profile Access Issues**: Verify RLS policies on the `profiles` table allow users to access only their own data.\n';
      }
      
      if (anonFailed) {
        report += '- **Anonymous Access Issues**: Ensure RLS policies properly restrict anonymous access to protected tables.\n';
      }
      
      if (crudFailed) {
        report += '- **CRUD Operation Issues**: Check RLS policies on data tables (projects, accounts, etc.) to ensure proper user isolation.\n';
      }
      
      report += '\n';
    }
    
    report += '## 📋 Test Details\n\n';
    results.forEach(test => {
      const status = test.passed ? '✅' : '❌';
      report += `${status} **${test.testName}**\n`;
      report += `   Expected: ${test.expectedBehavior}\n`;
      if (test.error) {
        report += `   Error: ${test.error}\n`;
      }
      report += '\n';
    });
    
    return report;
  }

  /**
   * Log test results to console with formatting
   */
  static logResults(results: TestResult[]): void {
    if (!isDevelopment()) return;
    
    console.log('\n🧪 RLS Test Results Summary');
    console.log('=' .repeat(50));
    
    results.forEach(test => {
      const status = test.passed ? '✅' : '❌';
      console.log(`${status} ${test.testName}`);
      
      if (!test.passed && test.error) {
        console.log(`   Error: ${test.error}`);
      }
    });
    
    const passedCount = results.filter(r => r.passed).length;
    console.log('=' .repeat(50));
    console.log(`Total: ${passedCount}/${results.length} tests passed`);
    
    if (passedCount === results.length) {
      console.log('🎉 All RLS policy tests passed!');
    } else {
      console.log('⚠️  Some tests failed. Check the detailed results above.');
    }
  }

  /**
   * Export test results as JSON
   */
  static exportResults(results: TestResult[]): string {
    const summary = {
      timestamp: new Date().toISOString(),
      totalTests: results.length,
      passedTests: results.filter(r => r.passed).length,
      failedTests: results.filter(r => !r.passed).length,
      results: results
    };
    
    return JSON.stringify(summary, null, 2);
  }
}

/**
 * SQL verification helpers (for debugging with service role)
 */
export class SQLVerificationHelper {
  /**
   * Generate SQL queries to verify data exists (for service role debugging)
   */
  static generateVerificationQueries(): string[] {
    return [
      '-- Verify profiles table has data',
      'SELECT COUNT(*) as profile_count FROM public.profiles;',
      'SELECT id, user_id, email FROM public.profiles LIMIT 5;',
      '',
      '-- Verify projects table has data', 
      'SELECT COUNT(*) as project_count FROM public.projects;',
      'SELECT id, user_id, account_id, status FROM public.projects LIMIT 5;',
      '',
      '-- Verify accounts table has data',
      'SELECT COUNT(*) as account_count FROM public.accounts;', 
      'SELECT id, user_id, company_name, kyc_status FROM public.accounts LIMIT 5;',
      '',
      '-- Check RLS policies are enabled',
      'SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE schemaname = \'public\';',
      '',
      '-- List RLS policies',
      'SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual FROM pg_policies WHERE schemaname = \'public\';'
    ];
  }

  /**
   * Generate troubleshooting guide
   */
  static generateTroubleshootingGuide(): string {
    return `
# RLS Testing Troubleshooting Guide

## Common Issues and Solutions

### 1. Authentication Test Fails
- **Check**: Supabase project URL and anon key in .env file
- **Check**: Test user exists in auth.users table
- **Check**: Email confirmation is not required or user is confirmed
- **Solution**: Create test user manually in Supabase dashboard

### 2. Profile Access Test Fails
- **Check**: RLS is enabled on profiles table
- **Check**: Policy exists: \`auth.uid() = user_id\`
- **Solution**: Create policy allowing users to access their own profile

### 3. Anonymous Access Test Fails (allows access when it shouldn't)
- **Check**: RLS is enabled on protected tables
- **Check**: No permissive policies allow anonymous access
- **Solution**: Ensure all policies require authentication

### 4. CRUD Tests Fail
- **Check**: RLS policies on target tables (projects, accounts, etc.)
- **Check**: Policies use \`auth.uid() = user_id\` pattern
- **Check**: INSERT policies allow user to set their own user_id
- **Solution**: Create comprehensive CRUD policies for each table

## Required RLS Policies

### Profiles Table
\`\`\`sql
-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Allow users to view their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

-- Allow users to update their own profile  
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);
\`\`\`

### Projects Table
\`\`\`sql
-- Enable RLS
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Allow users to view their own projects
CREATE POLICY "Users can view own projects" ON public.projects
  FOR SELECT USING (auth.uid() = user_id);

-- Allow users to create projects for themselves
CREATE POLICY "Users can create own projects" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Allow users to update their own projects
CREATE POLICY "Users can update own projects" ON public.projects
  FOR UPDATE USING (auth.uid() = user_id);

-- Allow users to delete their own projects
CREATE POLICY "Users can delete own projects" ON public.projects
  FOR DELETE USING (auth.uid() = user_id);
\`\`\`

## Testing Commands

Run these SQL commands in Supabase SQL Editor (service role) to debug:

${this.generateVerificationQueries().join('\n')}
`;
  }
}

/**
 * Performance testing utilities
 */
export class RLSPerformanceTest {
  /**
   * Measure query performance with RLS
   */
  static async measureQueryPerformance<T>(
    queryFn: () => Promise<T>,
    testName: string
  ): Promise<{ result: T; duration: number }> {
    const startTime = performance.now();
    
    try {
      const result = await queryFn();
      const duration = performance.now() - startTime;
      
      if (isDevelopment()) {
        console.log(`⏱️  ${testName}: ${duration.toFixed(2)}ms`);
      }
      
      return { result, duration };
    } catch (error) {
      const duration = performance.now() - startTime;
      
      if (isDevelopment()) {
        console.log(`❌ ${testName} failed after ${duration.toFixed(2)}ms:`, error);
      }
      
      throw error;
    }
  }
}
`;
  }
}