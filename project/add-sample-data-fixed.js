/**
 * Add Sample Data (Fixed for Your Schema)
 * Run this after adding the missing columns
 */

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://sdnwzesuiulljxmwxpob.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNkbnd6ZXN1aXVsbGp4bXd4cG9iIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTkwNDk5NjEsImV4cCI6MjA3NDYyNTk2MX0.cHjCwwKpq7s1EjNWP-1dzXHnnd8iNP-9MdBGNeC9Jas';

async function addSampleDataFixed() {
  console.log('🚀 Adding sample data to your existing schema...\n');
  
  const supabase = createClient(supabaseUrl, supabaseKey);
  
  // First, let's see if we can access existing projects
  console.log('1. Checking existing projects...');
  try {
    const { data: existingProjects, error } = await supabase
      .from('projects')
      .select('*');
    
    if (error) {
      console.log('❌ Error accessing projects:', error.message);
      if (error.message.includes('Auth session missing')) {
        console.log('   You need to sign in first. Let me try to create a user...');
        
        // Try to create and sign in a user
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: 'testuser@gmail.com',
          password: 'password123',
        });
        
        if (signUpError && !signUpError.message.includes('already registered')) {
          console.log('❌ Failed to create user:', signUpError.message);
          console.log('\n💡 Please create a user manually in Supabase Dashboard:');
          console.log('   1. Go to Authentication > Users');
          console.log('   2. Add user: testuser@gmail.com / password123');
          console.log('   3. Check "Email Confirm" to skip verification');
          console.log('   4. Then run this script again');
          return;
        }
        
        // Try to sign in
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: 'testuser@gmail.com',
          password: 'password123',
        });
        
        if (signInError) {
          console.log('❌ Failed to sign in:', signInError.message);
          console.log('\n💡 Please:');
          console.log('   1. Go to Supabase Dashboard > Authentication > Users');
          console.log('   2. Create user: testuser@gmail.com / password123');
          console.log('   3. Make sure "Email Confirm" is checked');
          console.log('   4. Then run this script again');
          return;
        }
        
        console.log('✅ Signed in successfully');
      } else {
        console.log('   Other error, continuing...');
      }
    } else {
      console.log('✅ Found', existingProjects.length, 'existing projects');
      if (existingProjects.length > 0) {
        console.log('   Sample project:', existingProjects[0]);
      }
    }
  } catch (error) {
    console.log('❌ Exception:', error.message);
  }
  
  // Add sample accounts
  console.log('\n2. Adding sample accounts...');
  try {
    const sampleAccounts = [
      {
        company_name: 'Green Forest Initiative',
        kyc_document: 'kyc_green_forest.pdf',
        account_type: 'Project Proponent',
        email: 'contact@greenforest.com',
        registration_date: '2023-05-20',
        kyc_status: 'Done'
      },
      {
        company_name: 'Tropical Conservation Corp',
        kyc_document: 'kyc_tropical_conservation.pdf',
        account_type: 'Project Proponent',
        email: 'info@tropicalconservation.org',
        registration_date: '2023-08-15',
        kyc_status: 'Done'
      },
      {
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
  } catch (error) {
    console.log('❌ Accounts error:', error.message);
  }
  
  // Add sample ACVAs
  console.log('\n3. Adding sample ACVAs...');
  try {
    const sampleACVAs = [
      {
        agency_name: 'Global Carbon Verification',
        country: 'United States',
        status: 'Active',
        accreditation_docs: ['accreditation_gcv.pdf', 'iso_certificate.pdf'],
        contact_info: {
          email: 'verification@globalcarbon.com',
          phone: '+1-555-0123'
        }
      },
      {
        agency_name: 'EcoVerify International',
        country: 'Germany',
        status: 'Active',
        accreditation_docs: ['accreditation_evi.pdf'],
        contact_info: {
          email: 'contact@ecoverify.de',
          phone: '+49-30-12345678'
        }
      }
    ];
    
    const { data: acvaData, error: acvaError } = await supabase
      .from('acvas')
      .insert(sampleACVAs)
      .select();
    
    if (acvaError) {
      console.log('❌ Failed to create ACVAs:', acvaError.message);
    } else {
      console.log('✅ Created', acvaData.length, 'sample ACVAs');
    }
  } catch (error) {
    console.log('❌ ACVAs error:', error.message);
  }
  
  // Test final data access
  console.log('\n4. Testing final data access...');
  try {
    const { data: finalProjects, error: finalError } = await supabase
      .from('projects')
      .select('*');
    
    if (finalError) {
      console.log('❌ Final test error:', finalError.message);
    } else {
      console.log('✅ Final test successful - found', finalProjects.length, 'projects');
      if (finalProjects.length > 0) {
        console.log('   Sample project structure:', Object.keys(finalProjects[0]));
      }
    }
  } catch (error) {
    console.log('❌ Final test exception:', error.message);
  }
  
  console.log('\n🎉 Setup complete!');
  console.log('\n💡 Next steps:');
  console.log('1. Make sure you have a user account in Supabase');
  console.log('2. Sign in to your React app with those credentials');
  console.log('3. You should now see your projects and data!');
  console.log('\n📝 If you need to create a user:');
  console.log('   Email: testuser@gmail.com');
  console.log('   Password: password123');
}

addSampleDataFixed().catch(console.error);