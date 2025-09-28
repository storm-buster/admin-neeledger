/**
 * RLS Test Runner Component
 * 
 * This component provides a UI for running RLS policy tests
 * and displaying the results in a user-friendly format.
 */

import React, { useState } from 'react';
import { Play, Download, CheckCircle, XCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { runComprehensiveRLSTests, validateRLSConfiguration, generateRLSSetupGuide, exportTestResults } from '../../lib/supabase/testing/runTests';

interface TestResult {
  testName: string;
  passed: boolean;
  expectedBehavior: string;
  actualResult: any;
  error?: string;
  testUser?: string;
}

interface TestSummary {
  totalTests: number;
  passedTests: number;
  failedTests: number;
  testUsers: number;
}

export default function RLSTestRunner() {
  const [isRunning, setIsRunning] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [summary, setSummary] = useState<TestSummary | null>(null);
  const [report, setReport] = useState<string>('');
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  const runTests = async () => {
    setIsRunning(true);
    setResults([]);
    setSummary(null);
    setReport('');

    try {
      const testResults = await runComprehensiveRLSTests();
      setResults(testResults.results);
      setSummary(testResults.summary);
      setReport(testResults.report);
    } catch (error) {
      console.error('Failed to run RLS tests:', error);
      setResults([{
        testName: 'Test Execution',
        passed: false,
        expectedBehavior: 'Should be able to run RLS tests',
        actualResult: { error: (error as Error).message },
        error: (error as Error).message
      }]);
      setSummary({
        totalTests: 1,
        passedTests: 0,
        failedTests: 1,
        testUsers: 0
      });
    } finally {
      setIsRunning(false);
    }
  };

  const validateConfiguration = async () => {
    try {
      const validation = await validateRLSConfiguration();
      
      if (validation.isValid) {
        alert('✅ RLS configuration is valid!');
      } else {
        const message = `⚠️ Configuration Issues:\n\n${validation.issues.join('\n')}\n\nRecommendations:\n${validation.recommendations.join('\n')}`;
        alert(message);
      }
    } catch (error) {
      alert(`❌ Validation failed: ${(error as Error).message}`);
    }
  };

  const downloadResults = () => {
    if (results.length === 0) return;

    const exported = exportTestResults(results);
    const blob = new Blob([exported.json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rls-test-results-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadSetupGuide = () => {
    const guide = generateRLSSetupGuide();
    const blob = new Blob([guide], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rls-setup-guide.md';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">RLS Policy Testing</h1>
        <p className="text-gray-600">Test and validate Row Level Security policies for your Supabase database</p>
      </div>

      {/* Action Buttons */}
      <div className="mb-6 flex flex-wrap gap-3">
        <button
          onClick={runTests}
          disabled={isRunning}
          className="inline-flex items-center px-4 py-2 bg-nee-600 text-white font-medium rounded-lg hover:bg-nee-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
        >
          {isRunning ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Play className="w-4 h-4 mr-2" />
          )}
          {isRunning ? 'Running Tests...' : 'Run RLS Tests'}
        </button>

        <button
          onClick={validateConfiguration}
          className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Validate Config
        </button>

        <button
          onClick={() => setShowSetupGuide(!showSetupGuide)}
          className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
        >
          <AlertTriangle className="w-4 h-4 mr-2" />
          Setup Guide
        </button>

        {results.length > 0 && (
          <button
            onClick={downloadResults}
            className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Download className="w-4 h-4 mr-2" />
            Download Results
          </button>
        )}
      </div>

      {/* Setup Guide */}
      {showSetupGuide && (
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-blue-800">RLS Setup Guide</h3>
            <button
              onClick={downloadSetupGuide}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Download Guide
            </button>
          </div>
          <div className="text-blue-700 text-sm space-y-2">
            <p>Before running tests, ensure your Supabase database has:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>RLS enabled on all tables</li>
              <li>Proper user isolation policies</li>
              <li>Test user accounts created</li>
              <li>Database tables matching your schema</li>
            </ul>
            <p className="mt-3">
              <strong>Note:</strong> Tests use real user authentication tokens, not service role bypass.
            </p>
          </div>
        </div>
      )}

      {/* Test Summary */}
      {summary && (
        <div className="mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <span className="text-blue-600 font-semibold text-sm">{summary.totalTests}</span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Total Tests</p>
                <p className="text-xs text-gray-500">Executed</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{summary.passedTests} Passed</p>
                <p className="text-xs text-gray-500">
                  {summary.totalTests > 0 ? Math.round((summary.passedTests / summary.totalTests) * 100) : 0}% Success Rate
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <XCircle className="w-8 h-8 text-red-500" />
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">{summary.failedTests} Failed</p>
                <p className="text-xs text-gray-500">Need Attention</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-8 h-8 bg-nee-100 rounded-full flex items-center justify-center">
                  <span className="text-nee-600 font-semibold text-sm">{summary.testUsers}</span>
                </div>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium text-gray-900">Test Users</p>
                <p className="text-xs text-gray-500">Simulated</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Test Results */}
      {results.length > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-semibold text-gray-800">Test Results</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Test Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Expected Behavior</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Test User</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Error</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {results.map((result, index) => (
                  <tr key={index} className={result.passed ? 'bg-green-50' : 'bg-red-50'}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {result.passed ? (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500" />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">{result.testName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-700">{result.expectedBehavior}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500">{result.testUser || 'N/A'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-red-600">{result.error || 'None'}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isRunning && (
        <div className="text-center py-12">
          <RefreshCw className="w-8 h-8 text-nee-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Running RLS policy tests...</p>
          <p className="text-sm text-gray-500 mt-2">This may take a few moments</p>
        </div>
      )}

      {/* Empty State */}
      {!isRunning && results.length === 0 && (
        <div className="text-center py-12">
          <AlertTriangle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Tests Run Yet</h3>
          <p className="text-gray-600 mb-4">Click "Run RLS Tests" to start testing your database policies</p>
          <p className="text-sm text-gray-500">Make sure your Supabase database is configured with proper RLS policies first</p>
        </div>
      )}
    </div>
  );
}