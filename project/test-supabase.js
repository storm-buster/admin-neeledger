/**
 * Simple Supabase Connection Test
 * Run this with: node test-supabase.js
 */

import { createClient } from '@supabase/supabase-js';

// Your Supabase configuration
const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function testSupabase() {
  console.log('🔍 Testing Supabase Connection...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Test 1: Basic connection
  console.log('1. Testing basic connection...');
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error && error.message !== 'Auth session missing!') {
      console.log('❌ Connection failed:', error.message);
      return;
    }
    console.log('✅ Basic connection successful');
  } catch (error) {
    console.log('❌ Connection error:', error.message);
    return;
  }
  
  // Test 2: Check if projects table exists
  console.log('\n2. Testing projects table...');
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('count', { count: 'exact', head: true });
    
    if (error) {
      console.log('❌ Projects table error:', error.message);
      console.log('   Code:', error.code);
      console.log('   Details:', error.details);
      
      if (error.code === '42P01') {
        console.log('   → The "projects" table does not exist in your database');
        console.log('   → You need to create the database schema first');
      }
    } else {
      console.log('✅ Projects table exists with', data, 'rows');
    }
  } catch (error) {
    console.log('❌ Projects table test failed:', error.message);
  }
  
  // Test 3: Try to fetch projects
  console.log('\n3. Testing data fetch...');
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .limit(5);
    
    if (error) {
      console.log('❌ Data fetch error:', error.message);
      console.log('   Code:', error.code);
      
      if (error.code === '42501') {
        console.log('   → Permission denied - RLS policies might be blocking access');
        console.log('   → You need to be authenticated or adjust RLS policies');
      }
    } else {
      console.log('✅ Data fetch successful, found', data.length, 'projects');
      if (data.length > 0) {
        console.log('   Sample project:', JSON.stringify(data[0], null, 2));
      }
    }
  } catch (error) {
    console.log('❌ Data fetch failed:', error.message);
  }
  
  // Test 4: Check other tables
  console.log('\n4. Testing other tables...');
  const tables = ['accounts', 'acvas', 'validations', 'verifications'];
  
  for (const table of tables) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('count', { count: 'exact', head: true });
      
      if (error) {
        console.log(`❌ ${table} table:`, error.message);
      } else {
        console.log(`✅ ${table} table exists with ${data} rows`);
      }
    } catch (error) {
      console.log(`❌ ${table} table test failed:`, error.message);
    }
  }
  
  // Test 5: Check authentication
  console.log('\n5. Testing authentication...');
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      console.log('❌ Auth check error:', error.message);
    } else if (user) {
      console.log('✅ User authenticated:', user.email);
    } else {
      console.log('ℹ️  No user authenticated (this is normal for anonymous access)');
    }
  } catch (error) {
    console.log('❌ Auth check failed:', error.message);
  }
  
  console.log('\n📋 Summary:');
  console.log('If you see "table does not exist" errors, you need to create your database schema.');
  console.log('If you see "permission denied" errors, you need to check your RLS policies.');
  console.log('If everything looks good but you still can\'t see data, check your React app authentication.');
}

testSupabase().catch(console.error);