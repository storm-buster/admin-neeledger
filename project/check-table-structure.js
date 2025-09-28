/**
 * Check Actual Table Structure
 * This will show us what columns exist in your Supabase tables
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function checkTableStructure() {
  console.log('🔍 Checking your actual table structure...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  const tables = ['projects', 'accounts', 'acvas', 'validations', 'verifications'];
  
  for (const tableName of tables) {
    console.log(`📋 Table: ${tableName}`);
    console.log('─'.repeat(50));
    
    try {
      // Try to get table info by selecting with limit 0
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(0);
      
      if (error) {
        console.log('❌ Error:', error.message);
        if (error.code === 'PGRST204') {
          console.log('   → This suggests the table exists but has different columns');
        }
      } else {
        console.log('✅ Table accessible (but empty)');
      }
      
      // Try a simple insert to see what columns are expected
      console.log('   Trying to insert test data to see column requirements...');
      
      const testData = { test: 'value' };
      const { data: insertData, error: insertError } = await supabase
        .from(tableName)
        .insert([testData])
        .select();
      
      if (insertError) {
        console.log('   Insert error:', insertError.message);
        
        // Parse error message for column info
        if (insertError.message.includes('column')) {
          console.log('   → This tells us about the expected columns');
        }
      } else {
        console.log('   ✅ Test insert successful');
      }
      
    } catch (error) {
      console.log('❌ Exception:', error.message);
    }
    
    console.log('');
  }
  
  console.log('💡 Based on the errors above, we can determine:');
  console.log('1. What columns your tables actually have');
  console.log('2. What we need to change in the React app to match');
  console.log('3. Or what columns need to be added to your tables');
}

checkTableStructure().catch(console.error);