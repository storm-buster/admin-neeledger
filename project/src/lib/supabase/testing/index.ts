/**
 * Supabase Testing Module
 * 
 * This module exports all testing utilities for RLS policy verification,
 * test data management, and performance testing.
 */

// Main RLS testing framework
export {
  SupabaseRLSTestSuite,
  runRLSTests
} from './rlsTests';

// Testing utilities and helpers
export {
  RLSTestDataFactory,
  RLSTestReporter,
  SQLVerificationHelper,
  RLSPerformanceTest
} from './testUtils';

// Test runner and utilities
export * from './runTests';

// Types
export type {
  TestUser
} from './testUtils';