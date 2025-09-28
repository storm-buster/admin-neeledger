/**
 * Fix Foreign Key Issue
 * This will create a proper user and profile, then add sample data
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function fixForeignKeyIssue() {
  console.log('🔧 Fixing foreign key constraint issue...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Step 1: Check if profiles table exists
  console.log('1. Checking profiles table...');
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);
    
    if (error) {
      if (error.code === 'PGRST204') {
        console.log('❌ Profiles table does not exist');
        console.log('   This is likely the issue - we need to create it');
      } else {
        console.log('❌ Profiles table error:', error.message);
      }
    } else {
      console.log('✅ Profiles table exists with', data.length, 'records');
    }
  } catch (error) {
    console.log('❌ Profiles table exception:', error.message);
  }
  
  // Step 2: Try to sign up a new user (this should create the auth record)
  console.log('\n2. Creating/signing in user...');
  try {
    // First try to sign up
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: 'testuser@gmail.com',
      password: 'password123',
    });
    
    if (signUpError && !signUpError.message.includes('already registered')) {
      console.log('❌ Sign up failed:', signUpError.message);
    } else {
      console.log('✅ User created or already exists');
    }
    
    // Now try to sign in
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: 'testuser@gmail.com',
      password: 'password123',
    });
    
    if (signInError) {
      console.log('❌ Sign in failed:', signInError.message);
      
      if (signInError.message.includes('Email not confirmed')) {
        console.log('\n💡 The user exists but email is not confirmed.');
        console.log('   Please go to Supabase Dashboard > Authentication > Users');
        console.log('   Find testuser@gmail.com and click "Confirm Email"');
        console.log('   Or create a new user with "Email Confirm" checked');
        return;
      }
      return;
    }
    
    console.log('✅ User signed in successfully');
    const userId = signInData.user.id;
    console.log('   User ID:', userId);
    
    // Step 3: Check if we need to create a profile
    console.log('\n3. Checking/creating user profile...');
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (profileError && profileError.code === 'PGRST116') {
        // Profile doesn't exist, create it
        console.log('   Creating user profile...');
        const { data: newProfile, error: createProfileError } = await supabase
          .from('profiles')
          .insert([{
            user_id: userId,
            email: signInData.user.email,
            full_name: 'Test User',
            role: 'user'
          }])
          .select()
          .single();
        
        if (createProfileError) {
          console.log('❌ Failed to create profile:', createProfileError.message);
        } else {
          console.log('✅ Profile created successfully');
        }
      } else if (profileError) {
        console.log('❌ Profile check error:', profileError.message);
      } else {
        console.log('✅ Profile already exists');
      }
    } catch (error) {
      console.log('   Profile table might not exist, that\'s okay');
    }
    
    // Step 4: Now try to create a sample project
    console.log('\n4. Creating sample project...');
    try {
      const sampleProject = {
        user_id: userId,
        title: 'Sample Carbon Credit Project',
        account_id: 'ACC-SAMPLE-001',
        credits_issued: 500,
        start_date: '2024-01-15',
        risk_assessment: 'Low',
        buffer_credits: 50,
        country: 'Brazil',
        status: 'Active',
        metadata: {
          area: 250,
          methodology: 'VM0007',
          documentation: ['sample_pdd.pdf'],
          ownership: 'Sample Forest Initiative',
          coordinates: { lat: -15.7942, lng: -47.8822 },
          summary: 'Sample forest conservation project for testing'
        },
        file_url: 'https://example.com/sample-document.pdf'
      };
      
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .insert([sampleProject])
        .select()
        .single();
      
      if (projectError) {
        console.log('❌ Failed to create project:', projectError.message);
        console.log('   Code:', projectError.code);
        console.log('   Details:', projectError.details);
      } else {
        console.log('✅ Sample project created successfully!');
        console.log('   Project ID:', projectData.id);
      }
    } catch (error) {
      console.log('❌ Project creation exception:', error.message);
    }
    
    // Step 5: Test data access
    console.log('\n5. Testing data access...');
    try {
      const { data: testProjects, error: testError } = await supabase
        .from('projects')
        .select('*');
      
      if (testError) {
        console.log('❌ Data access test failed:', testError.message);
      } else {
        console.log('✅ Data access successful - found', testProjects.length, 'projects');
        if (testProjects.length > 0) {
          console.log('   Sample project:', {
            id: testProjects[0].id,
            title: testProjects[0].title,
            country: testProjects[0].country,
            status: testProjects[0].status
          });
        }
      }
    } catch (error) {
      console.log('❌ Data access exception:', error.message);
    }
    
  } catch (error) {
    console.log('❌ General error:', error.message);
  }
  
  console.log('\n🎉 Fix attempt complete!');
  console.log('\n💡 Next steps:');
  console.log('1. If this worked, try your React app again');
  console.log('2. Sign in with: testuser@gmail.com / password123');
  console.log('3. You should now see the sample project');
  console.log('\n📝 If it still doesn\'t work:');
  console.log('1. Go to Supabase Dashboard > Authentication > Users');
  console.log('2. Make sure testuser@gmail.com exists and is confirmed');
  console.log('3. Check that the user_id matches what we\'re using');
}

fixForeignKeyIssue().catch(console.error);