/**
 * Supabase Debug Page
 * 
 * This component provides a debugging interface to test Supabase connection,
 * authentication, and data access issues.
 */

import React, { useState } from 'react';
import { debugSupabaseConnection, testTableAccess, createSampleProject, DebugResult } from '../../lib/supabase/debug';
import { useAuth } from '../../hooks/useAuth';

export default function SupabaseDebugPage() {
  const [debugResults, setDebugResults] = useState<DebugResult[]>([]);
  const [loading, setLoading] = useState(false);
  const { user, signIn, signOut } = useAuth();
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('password123');

  const runFullDebug = async () => {
    setLoading(true);
    try {
      const results = await debugSupabaseConnection();
      setDebugResults(results);
    } catch (error) {
      console.error('Debug failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const testTable = async (tableName: string) => {
    setLoading(true);
    try {
      const result = await testTableAccess(tableName);
      setDebugResults(prev => [...prev, result]);
    } catch (error) {
      console.error('Table test failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const createSample = async () => {
    setLoading(true);
    try {
      const result = await createSampleProject();
      setDebugResults(prev => [...prev, result]);
    } catch (error) {
      console.error('Sample creation failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSignIn = async () => {
    try {
      await signIn(email, password);
    } catch (error) {
      console.error('Sign in failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Supabase Debug Console</h1>
          
          {/* Authentication Section */}
          <div className="mb-8 p-4 bg-blue-50 rounded-lg">
            <h2 className="text-xl font-semibold text-blue-900 mb-4">Authentication Status</h2>
            {user ? (
              <div className="space-y-2">
                <p className="text-green-700">✅ Signed in as: {user.email}</p>
                <p className="text-sm text-gray-600">User ID: {user.id}</p>
                <button
                  onClick={signOut}
                  className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <p className="text-red-700">❌ Not authenticated</p>
                <div className="flex space-x-4">
                  <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="px-3 py-2 border rounded"
                  />
                  <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="px-3 py-2 border rounded"
                  />
                  <button
                    onClick={handleSignIn}
                    className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                  >
                    Sign In
                  </button>
                </div>
                <p className="text-sm text-gray-600">
                  Try creating a test account first if you don't have one.
                </p>
              </div>
            )}
          </div>

          {/* Debug Actions */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Debug Actions</h2>
            <div className="flex flex-wrap gap-4">
              <button
                onClick={runFullDebug}
                disabled={loading}
                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:bg-gray-400"
              >
                {loading ? 'Running...' : 'Run Full Debug'}
              </button>
              
              <button
                onClick={() => testTable('projects')}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                Test Projects Table
              </button>
              
              <button
                onClick={() => testTable('accounts')}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-gray-400"
              >
                Test Accounts Table
              </button>
              
              <button
                onClick={createSample}
                disabled={loading || !user}
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700 disabled:bg-gray-400"
              >
                Create Sample Project
              </button>
              
              <button
                onClick={() => setDebugResults([])}
                className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
              >
                Clear Results
              </button>
            </div>
          </div>

          {/* Results */}
          {debugResults.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Debug Results</h2>
              <div className="space-y-4">
                {debugResults.map((result, index) => (
                  <div
                    key={index}
                    className={`p-4 rounded-lg border ${
                      result.success 
                        ? 'bg-green-50 border-green-200' 
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-center space-x-2 mb-2">
                      <span className="text-lg">
                        {result.success ? '✅' : '❌'}
                      </span>
                      <h3 className="font-semibold">{result.test}</h3>
                    </div>
                    <p className={`mb-2 ${result.success ? 'text-green-700' : 'text-red-700'}`}>
                      {result.message}
                    </p>
                    
                    {result.data && (
                      <div className="mt-2">
                        <p className="text-sm font-medium text-gray-700">Data:</p>
                        <pre className="text-xs bg-gray-100 p-2 rounded overflow-x-auto">
                          {JSON.stringify(result.data, null, 2)}
                        </pre>
                      </div>
                    )}
                    
                    {result.error && !result.success && (
                      <div className="mt-2">
                        <p className="text-sm font-medium text-red-700">Error:</p>
                        <pre className="text-xs bg-red-100 p-2 rounded overflow-x-auto">
                          {JSON.stringify(result.error, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Instructions */}
          <div className="mt-8 p-4 bg-yellow-50 rounded-lg">
            <h3 className="text-lg font-semibold text-yellow-900 mb-2">Troubleshooting Steps</h3>
            <ol className="list-decimal list-inside space-y-2 text-yellow-800">
              <li>First, run "Run Full Debug" to see what's working and what's not</li>
              <li>If tables don't exist, you need to create them in your Supabase dashboard</li>
              <li>If you get permission errors, check your RLS policies</li>
              <li>If authentication fails, try creating a test user account</li>
              <li>Check the browser console for additional error details</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}