/**
 * Add Sample Data After Schema Creation
 * Run this after creating the database schema and a test user
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function addSampleData() {
  console.log('🚀 Adding sample data...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // Sign in as the test user
  console.log('1. Signing in as test user...');
  const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
    email: 'testuser@gmail.com',
    password: 'password123',
  });
  
  if (signInError) {
    console.log('❌ Failed to sign in:', signInError.message);
    console.log('   Make sure you created the test user in Supabase Dashboard');
    return;
  }
  
  console.log('✅ Signed in successfully');
  const userId = signInData.user.id;
  console.log('   User ID:', userId);
  
  // Add sample projects
  console.log('\n2. Adding sample projects...');
  const sampleProjects = [
    {
      user_id: userId,
      account_id: 'ACC-001',
      credits_issued: 1250,
      start_date: '2023-06-15',
      risk_assessment: 'Low',
      buffer_credits: 125,
      country: 'Brazil',
      status: 'Active',
      metadata: {
        area: 500,
        methodology: 'VM0007',
        documentation: ['PDD.pdf', 'Monitoring_Report_1.pdf'],
        ownership: 'Green Forest Initiative',
        coordinates: { lat: -15.7942, lng: -47.8822 },
        summary: 'Forest conservation project in Brazil focusing on preventing deforestation'
      }
    },
    {
      user_id: userId,
      account_id: 'ACC-002',
      credits_issued: 890,
      start_date: '2023-09-10',
      risk_assessment: 'Medium',
      buffer_credits: 89,
      country: 'Indonesia',
      status: 'Active',
      metadata: {
        area: 750,
        methodology: 'VM0015',
        documentation: ['PDD.pdf', 'Monitoring_Report_1.pdf'],
        ownership: 'Tropical Conservation Corp',
        coordinates: { lat: -2.5489, lng: 118.0149 },
        summary: 'Tropical forest restoration project in Indonesia'
      }
    },
    {
      user_id: userId,
      account_id: 'ACC-003',
      credits_issued: 0,
      start_date: '2024-01-15',
      risk_assessment: 'Low',
      buffer_credits: 0,
      country: 'Costa Rica',
      status: 'Pending',
      metadata: {
        area: 300,
        methodology: 'VM0009',
        documentation: ['PDD.pdf'],
        ownership: 'Costa Rica Carbon Initiative',
        coordinates: { lat: 9.7489, lng: -83.7534 },
        summary: 'New reforestation project awaiting validation'
      }
    }
  ];
  
  const { data: projectsData, error: projectsError } = await supabase
    .from('projects')
    .insert(sampleProjects)
    .select();
  
  if (projectsError) {
    console.log('❌ Failed to create projects:', projectsError.message);
    return;
  }
  
  console.log('✅ Created', projectsData.length, 'sample projects');
  
  // Add sample accounts
  console.log('\n3. Adding sample accounts...');
  const sampleAccounts = [
    {
      user_id: userId,
      company_name: 'Green Forest Initiative',
      kyc_document: 'kyc_green_forest.pdf',
      account_type: 'Project Proponent',
      email: 'contact@greenforest.com',
      registration_date: '2023-05-20',
      kyc_status: 'Done'
    },
    {
      user_id: userId,
      company_name: 'Tropical Conservation Corp',
      kyc_document: 'kyc_tropical_conservation.pdf',
      account_type: 'Project Proponent',
      email: 'info@tropicalconservation.org',
      registration_date: '2023-08-15',
      kyc_status: 'Done'
    },
    {
      user_id: userId,
      company_name: 'Carbon Trade Solutions',
      kyc_document: 'kyc_carbon_trade.pdf',
      account_type: 'Trader',
      email: 'admin@carbontradesolutions.com',
      registration_date: '2024-01-10',
      kyc_status: 'Pending'
    }
  ];
  
  const { data: accountsData, error: accountsError } = await supabase
    .from('accounts')
    .insert(sampleAccounts)
    .select();
  
  if (accountsError) {
    console.log('❌ Failed to create accounts:', accountsError.message);
  } else {
    console.log('✅ Created', accountsData.length, 'sample accounts');
  }
  
  // Verify the data
  console.log('\n4. Verifying data...');
  const { data: verifyProjects } = await supabase.from('projects').select('*');
  const { data: verifyAccounts } = await supabase.from('accounts').select('*');
  
  console.log('✅ Verification complete:');
  console.log('   Projects:', verifyProjects?.length || 0);
  console.log('   Accounts:', verifyAccounts?.length || 0);
  
  console.log('\n🎉 Sample data added successfully!');
  console.log('\n💡 Now you can:');
  console.log('1. Go to your React app');
  console.log('2. Sign in with: testuser@gmail.com / password123');
  console.log('3. You should see the sample projects and data!');
}

addSampleData().catch(console.error);