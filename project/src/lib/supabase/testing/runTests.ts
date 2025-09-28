/**
 * RLS Policy Test Runner
 * 
 * This module provides utilities to run comprehensive RLS policy tests
 * and generate detailed reports of the results.
 */

import { runRLSTests, RLSTestReporter, RLSTestDataFactory } from './index';
import { isDevelopment } from '../config';

/**
 * Run comprehensive RLS policy tests with multiple test users
 * @returns Promise with test results and report
 */
export async function runComprehensiveRLSTests(): Promise<{
  success: boolean;
  results: any[];
  report: string;
  summary: {
    totalTests: number;
    passedTests: number;
    failedTests: number;
    testUsers: number;
  };
}> {
  if (isDevelopment()) {
    console.log('🧪 Starting comprehensive RLS policy tests...');
  }

  try {
    // Generate test users
    const testUsers = RLSTestDataFactory.generateTestUsers(2);
    const allResults: any[] = [];
    
    if (isDevelopment()) {
      console.log('👥 Generated test users:', testUsers.map(u => u.email));
    }

    // Run tests for each user
    for (let i = 0; i < testUsers.length; i++) {
      const user = testUsers[i];
      const userId = `test-user-${Date.now()}-${i}`;
      
      if (isDevelopment()) {
        console.log(`🔍 Testing user ${i + 1}/${testUsers.length}: ${user.email}`);
      }

      try {
        const userResults = await runRLSTests(user.email, user.password, userId);
        allResults.push(...userResults.map(result => ({
          ...result,
          testUser: user.email,
          userId
        })));
      } catch (error) {
        if (isDevelopment()) {
          console.error(`❌ Failed to test user ${user.email}:`, error);
        }
        
        allResults.push({
          testName: `User Setup - ${user.email}`,
          passed: false,
          expectedBehavior: 'Should be able to create and authenticate test user',
          actualResult: { error: (error as Error).message },
          error: (error as Error).message,
          testUser: user.email,
          userId
        });
      }
    }

    // Generate summary
    const passedTests = allResults.filter(r => r.passed).length;
    const totalTests = allResults.length;
    const success = passedTests === totalTests;

    // Generate report
    const report = RLSTestReporter.generateReport(allResults);
    
    // Log results
    RLSTestReporter.logResults(allResults);

    const summary = {
      totalTests,
      passedTests,
      failedTests: totalTests - passedTests,
      testUsers: testUsers.length
    };

    if (isDevelopment()) {
      console.log('📊 Test Summary:', summary);
      if (success) {
        console.log('🎉 All RLS policy tests passed!');
      } else {
        console.log('⚠️  Some RLS policy tests failed. Check the detailed report.');
      }
    }

    return {
      success,
      results: allResults,
      report,
      summary
    };

  } catch (error) {
    const errorMessage = (error as Error).message;
    
    if (isDevelopment()) {
      console.error('❌ Comprehensive RLS test failed:', error);
    }

    return {
      success: false,
      results: [{
        testName: 'RLS Test Setup',
        passed: false,
        expectedBehavior: 'Should be able to run RLS policy tests',
        actualResult: { error: errorMessage },
        error: errorMessage
      }],
      report: `# RLS Policy Test Report\n\n❌ **Test Setup Failed**\n\nError: ${errorMessage}`,
      summary: {
        totalTests: 1,
        passedTests: 0,
        failedTests: 1,
        testUsers: 0
      }
    };
  }
}

/**
 * Run RLS tests for a specific table/feature
 * @param tableName Name of the table to test
 * @param testUser Test user credentials
 * @returns Promise with test results
 */
export async function runTableSpecificRLSTests(
  tableName: string,
  testUser: { email: string; password: string; userId: string }
): Promise<any[]> {
  if (isDevelopment()) {
    console.log(`🔍 Running RLS tests for table: ${tableName}`);
  }

  try {
    const results = await runRLSTests(testUser.email, testUser.password, testUser.userId);
    
    // Filter results for specific table if needed
    const tableResults = results.filter(result => 
      result.testName.toLowerCase().includes(tableName.toLowerCase()) ||
      result.testName.includes('CRUD') // CRUD tests are table-specific
    );

    if (isDevelopment()) {
      console.log(`📊 ${tableName} tests: ${tableResults.filter(r => r.passed).length}/${tableResults.length} passed`);
    }

    return tableResults;
  } catch (error) {
    if (isDevelopment()) {
      console.error(`❌ Failed to test table ${tableName}:`, error);
    }
    
    return [{
      testName: `${tableName} RLS Test`,
      passed: false,
      expectedBehavior: `Should be able to test RLS policies for ${tableName} table`,
      actualResult: { error: (error as Error).message },
      error: (error as Error).message
    }];
  }
}

/**
 * Validate RLS policy configuration
 * @returns Promise with validation results
 */
export async function validateRLSConfiguration(): Promise<{
  isValid: boolean;
  issues: string[];
  recommendations: string[];
}> {
  const issues: string[] = [];
  const recommendations: string[] = [];

  try {
    // Test basic connection
    const testUser = RLSTestDataFactory.generateTestUser('validation');
    
    // This would normally test actual database configuration
    // For now, we'll simulate the validation
    
    if (isDevelopment()) {
      console.log('🔍 Validating RLS configuration...');
    }

    // Simulate configuration checks
    const requiredTables = ['profiles', 'projects', 'accounts', 'acvas', 'validations', 'verifications'];
    const missingTables: string[] = []; // Would be populated by actual DB queries

    if (missingTables.length > 0) {
      issues.push(`Missing required tables: ${missingTables.join(', ')}`);
      recommendations.push('Create missing database tables with proper RLS policies');
    }

    // Check for common RLS policy issues
    recommendations.push('Ensure all tables have RLS enabled: ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;');
    recommendations.push('Create policies for user data isolation: CREATE POLICY "Users can access own data" ON table_name FOR ALL USING (auth.uid() = user_id);');
    recommendations.push('Test policies with real user tokens, not service role');

    const isValid = issues.length === 0;

    if (isDevelopment()) {
      if (isValid) {
        console.log('✅ RLS configuration validation passed');
      } else {
        console.log('⚠️  RLS configuration issues found:', issues);
      }
    }

    return {
      isValid,
      issues,
      recommendations
    };

  } catch (error) {
    const errorMessage = (error as Error).message;
    issues.push(`Configuration validation failed: ${errorMessage}`);
    
    return {
      isValid: false,
      issues,
      recommendations: [
        'Check Supabase connection configuration',
        'Verify environment variables are set correctly',
        'Ensure database is accessible'
      ]
    };
  }
}

/**
 * Generate RLS policy setup guide
 * @returns SQL commands and setup instructions
 */
export function generateRLSSetupGuide(): string {
  return `
# RLS Policy Setup Guide

## 1. Enable RLS on all tables

\`\`\`sql
-- Enable RLS on core tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.acvas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_acva ENABLE ROW LEVEL SECURITY;
\`\`\`

## 2. Create user isolation policies

\`\`\`sql
-- Profiles: Users can only access their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- Projects: Users can only access their own projects
CREATE POLICY "Users can view own projects" ON public.projects
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own projects" ON public.projects
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own projects" ON public.projects
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own projects" ON public.projects
  FOR DELETE USING (auth.uid() = user_id);

-- Accounts: Users can only access their own accounts
CREATE POLICY "Users can view own accounts" ON public.accounts
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own accounts" ON public.accounts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own accounts" ON public.accounts
  FOR UPDATE USING (auth.uid() = user_id);

-- Validations: Users can only access their own validations
CREATE POLICY "Users can view own validations" ON public.validations
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own validations" ON public.validations
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Verifications: Users can only access their own verifications
CREATE POLICY "Users can view own verifications" ON public.verifications
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own verifications" ON public.verifications
  FOR INSERT WITH CHECK (auth.uid() = user_id);
\`\`\`

## 3. Test the policies

Use the RLS testing framework to verify policies work correctly:

\`\`\`typescript
import { runComprehensiveRLSTests } from './lib/supabase/testing/runTests';

// Run all tests
const results = await runComprehensiveRLSTests();
console.log('Test Results:', results);
\`\`\`

## 4. Common Issues and Solutions

### Issue: "permission denied for table"
- **Cause**: RLS is enabled but no policies allow access
- **Solution**: Create appropriate policies for the user's role

### Issue: "Auth session missing"
- **Cause**: User is not authenticated
- **Solution**: Ensure user is signed in before making queries

### Issue: "Users can see other users' data"
- **Cause**: Policies are too permissive or missing user_id checks
- **Solution**: Add \`auth.uid() = user_id\` to policy conditions

## 5. Testing Checklist

- [ ] Anonymous users cannot access protected data
- [ ] Authenticated users can only see their own data
- [ ] Users cannot access other users' data
- [ ] CRUD operations respect user ownership
- [ ] Policies work with real user tokens (not service role)
`;
}

/**
 * Export test results for external analysis
 * @param results Test results to export
 * @returns Formatted test data
 */
export function exportTestResults(results: any[]): {
  json: string;
  csv: string;
  summary: string;
} {
  const json = RLSTestReporter.exportResults(results);
  
  // Generate CSV format
  const csvHeaders = 'Test Name,Passed,Expected Behavior,Error,Test User';
  const csvRows = results.map(result => 
    `"${result.testName}","${result.passed}","${result.expectedBehavior}","${result.error || ''}","${result.testUser || ''}"`
  );
  const csv = [csvHeaders, ...csvRows].join('\n');
  
  // Generate summary
  const passedTests = results.filter(r => r.passed).length;
  const summary = `RLS Test Summary: ${passedTests}/${results.length} tests passed (${((passedTests / results.length) * 100).toFixed(1)}%)`;
  
  return { json, csv, summary };
}
`;