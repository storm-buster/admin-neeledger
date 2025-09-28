/**
 * Test After Fix
 * This will test if the foreign key issue is resolved
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function testAfterFix() {
  console.log('🧪 Testing after foreign key fix...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Sign in
  console.log('1. Signing in...');
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'testuser@gmail.com',
    password: 'password123',
  });
  
  if (signInError) {
    console.log('❌ Sign in failed:', signInError.message);
    return;
  }
  
  console.log('✅ Signed in successfully');
  const userId = signInData.user.id;
  console.log('   User ID:', userId);
  
  // Test creating a project
  console.log('\n2. Testing project creation...');
  try {
    const testProject = {
      user_id: userId,
      title: 'Test Project After Fix',
      account_id: 'ACC-TEST-001',
      credits_issued: 100,
      start_date: '2024-01-15',
      risk_assessment: 'Low',
      buffer_credits: 10,
      country: 'Test Country',
      status: 'Active',
      metadata: {
        area: 100,
        methodology: 'TEST-001',
        documentation: ['test.pdf'],
        ownership: 'Test Owner',
        coordinates: { lat: 0, lng: 0 },
        summary: 'Test project after fixing foreign key issue'
      }
    };
    
    const { data: projectData, error: projectError } = await supabase
      .from('projects')
      .insert([testProject])
      .select()
      .single();
    
    if (projectError) {
      console.log('❌ Project creation failed:', projectError.message);
      console.log('   Code:', projectError.code);
    } else {
      console.log('✅ Project created successfully!');
      console.log('   Project ID:', projectData.id);
      console.log('   Title:', projectData.title);
    }
  } catch (error) {
    console.log('❌ Project creation exception:', error.message);
  }
  
  // Test fetching projects
  console.log('\n3. Testing project fetch...');
  try {
    const { data: projects, error: fetchError } = await supabase
      .from('projects')
      .select('*');
    
    if (fetchError) {
      console.log('❌ Fetch failed:', fetchError.message);
    } else {
      console.log('✅ Fetch successful - found', projects.length, 'projects');
      projects.forEach((project, index) => {
        console.log(`   ${index + 1}. ${project.title || project.id} (${project.country || 'Unknown'})`);
      });
    }
  } catch (error) {
    console.log('❌ Fetch exception:', error.message);
  }
  
  console.log('\n🎉 Test complete!');
  console.log('\n💡 If this worked:');
  console.log('1. Your React app should now work');
  console.log('2. Sign in with: testuser@gmail.com / password123');
  console.log('3. You should see the projects in the app');
}

testAfterFix().catch(console.error);