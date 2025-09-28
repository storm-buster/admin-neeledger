/**
 * Check Existing Schema
 * This will show us the actual structure of your existing tables
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function checkExistingSchema() {
  console.log('🔍 Checking your existing table structure...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Try different column names to see what exists
  const possibleColumns = [
    'id', 'name', 'title', 'project_name', 'project_id',
    'account_id', 'account', 'owner', 'user_id', 
    'credits', 'credits_issued', 'carbon_credits',
    'status', 'country', 'location',
    'created_at', 'updated_at', 'date_created'
  ];
  
  console.log('Testing which columns exist in your projects table...\n');
  
  for (const column of possibleColumns) {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select(column)
        .limit(1);
      
      if (!error) {
        console.log(`✅ Column exists: ${column}`);
      }
    } catch (error) {
      // Column doesn't exist, skip
    }
  }
  
  console.log('\n📋 Let me try to get the actual table structure...');
  
  // Try to insert a minimal record to see what's required
  try {
    const { data, error } = await supabase
      .from('projects')
      .insert([{}])
      .select();
    
    if (error) {
      console.log('Insert error (this tells us about required columns):');
      console.log(error.message);
      
      // Parse the error to understand required columns
      if (error.message.includes('null value in column')) {
        console.log('\n💡 This error tells us which columns are required (NOT NULL)');
      }
    }
  } catch (error) {
    console.log('Insert test error:', error.message);
  }
  
  // Try to select all columns with a different approach
  console.log('\n🔍 Trying to get all data to see structure...');
  try {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .limit(1);
    
    if (!error && data && data.length > 0) {
      console.log('✅ Found existing data! Column structure:');
      console.log(Object.keys(data[0]));
    } else if (!error) {
      console.log('✅ Table exists but is empty');
    } else {
      console.log('❌ Error:', error.message);
    }
  } catch (error) {
    console.log('❌ Select error:', error.message);
  }
}

checkExistingSchema().catch(console.error);