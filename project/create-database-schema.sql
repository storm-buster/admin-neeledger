-- NeeLedger Database Schema
-- Run this in your Supabase SQL Editor to create all required tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  credits_issued INTEGER DEFAULT 0,
  start_date DATE NOT NULL,
  risk_assessment TEXT CHECK (risk_assessment IN ('Low', 'Medium', 'High')),
  buffer_credits INTEGER DEFAULT 0,
  country TEXT NOT NULL,
  status TEXT CHECK (status IN ('Active', 'Pending', 'Completed', 'Suspended')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name TEXT NOT NULL,
  kyc_document TEXT,
  account_type TEXT CHECK (account_type IN ('Project Proponent', 'Trader')),
  email TEXT NOT NULL,
  registration_date DATE NOT NULL,
  kyc_status TEXT CHECK (kyc_status IN ('Done', 'Pending', 'In Process', 'Rejected')),
  phone TEXT,
  address TEXT,
  website TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create ACVAs table
CREATE TABLE IF NOT EXISTS acvas (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  agency_name TEXT NOT NULL,
  country TEXT NOT NULL,
  status TEXT CHECK (status IN ('Active', 'Pending', 'Suspended', 'Revoked')),
  accreditation_docs TEXT[] DEFAULT '{}',
  contact_info JSONB DEFAULT '{}',
  accreditation_number TEXT,
  accreditation_expiry DATE,
  specializations TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create project-ACVA assignment table
CREATE TABLE IF NOT EXISTS project_acva (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  acva_id UUID REFERENCES acvas(id) ON DELETE CASCADE,
  assigned_date DATE NOT NULL,
  assignment_type TEXT CHECK (assignment_type IN ('validation', 'verification')),
  status TEXT CHECK (status IN ('Active', 'Completed', 'Cancelled')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create validations table
CREATE TABLE IF NOT EXISTS validations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  acva_id UUID REFERENCES acvas(id),
  start_date DATE NOT NULL,
  submission_date DATE NOT NULL,
  pdd_document TEXT NOT NULL,
  validation_report TEXT,
  status TEXT CHECK (status IN ('Pending', 'In Review', 'Approved', 'Rejected', 'Revision Required')),
  comments TEXT,
  reviewer_notes TEXT,
  completion_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create verifications table
CREATE TABLE IF NOT EXISTS verifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  acva_id UUID REFERENCES acvas(id),
  cycles_done INTEGER DEFAULT 0,
  current_cycle INTEGER NOT NULL,
  verification_date DATE NOT NULL,
  verification_report TEXT,
  credits_recommended INTEGER DEFAULT 0,
  buffer_credits_deducted INTEGER DEFAULT 0,
  status TEXT CHECK (status IN ('Pending', 'In Review', 'Approved', 'Rejected', 'Revision Required')),
  monitoring_period_start DATE,
  monitoring_period_end DATE,
  comments TEXT,
  reviewer_notes TEXT,
  completion_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable Row Level Security (RLS)
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE acvas ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_acva ENABLE ROW LEVEL SECURITY;
ALTER TABLE validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies
-- Projects policies
CREATE POLICY "Users can only see their own projects" ON projects
  FOR ALL USING (auth.uid() = user_id);

-- Accounts policies
CREATE POLICY "Users can only see their own accounts" ON accounts
  FOR ALL USING (auth.uid() = user_id);

-- ACVAs policies
CREATE POLICY "Users can only see their own ACVAs" ON acvas
  FOR ALL USING (auth.uid() = user_id);

-- Project-ACVA policies
CREATE POLICY "Users can only see their own project assignments" ON project_acva
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM projects 
      WHERE projects.id = project_acva.project_id 
      AND projects.user_id = auth.uid()
    )
  );

-- Validations policies
CREATE POLICY "Users can only see their own validations" ON validations
  FOR ALL USING (auth.uid() = user_id);

-- Verifications policies
CREATE POLICY "Users can only see their own verifications" ON verifications
  FOR ALL USING (auth.uid() = user_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_account_id ON projects(account_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_accounts_kyc_status ON accounts(kyc_status);
CREATE INDEX IF NOT EXISTS idx_acvas_user_id ON acvas(user_id);
CREATE INDEX IF NOT EXISTS idx_validations_user_id ON validations(user_id);
CREATE INDEX IF NOT EXISTS idx_validations_project_id ON validations(project_id);
CREATE INDEX IF NOT EXISTS idx_verifications_user_id ON verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_verifications_project_id ON verifications(project_id);

-- Insert sample data (this will only work after you create a user)
-- You can run this part after creating a user account

-- Sample projects (replace 'YOUR_USER_ID' with actual user ID)
/*
INSERT INTO projects (user_id, account_id, credits_issued, start_date, risk_assessment, buffer_credits, country, status, metadata) VALUES
('YOUR_USER_ID', 'ACC-001', 1250, '2023-06-15', 'Low', 125, 'Brazil', 'Active', 
 '{"area": 500, "methodology": "VM0007", "documentation": ["PDD.pdf", "Monitoring_Report_1.pdf"], "ownership": "Green Forest Initiative", "coordinates": {"lat": -15.7942, "lng": -47.8822}, "summary": "Forest conservation project in Brazil"}'),
('YOUR_USER_ID', 'ACC-002', 890, '2023-09-10', 'Medium', 89, 'Indonesia', 'Active',
 '{"area": 750, "methodology": "VM0015", "documentation": ["PDD.pdf", "Monitoring_Report_1.pdf"], "ownership": "Tropical Conservation Corp", "coordinates": {"lat": -2.5489, "lng": 118.0149}, "summary": "Tropical forest restoration project in Indonesia"}'),
('YOUR_USER_ID', 'ACC-003', 0, '2024-01-15', 'Low', 0, 'Costa Rica', 'Pending',
 '{"area": 300, "methodology": "VM0009", "documentation": ["PDD.pdf"], "ownership": "Costa Rica Carbon Initiative", "coordinates": {"lat": 9.7489, "lng": -83.7534}, "summary": "New reforestation project awaiting validation"}');

-- Sample accounts
INSERT INTO accounts (user_id, company_name, kyc_document, account_type, email, registration_date, kyc_status) VALUES
('YOUR_USER_ID', 'Green Forest Initiative', 'kyc_green_forest.pdf', 'Project Proponent', 'contact@greenforest.com', '2023-05-20', 'Done'),
('YOUR_USER_ID', 'Tropical Conservation Corp', 'kyc_tropical_conservation.pdf', 'Project Proponent', 'info@tropicalconservation.org', '2023-08-15', 'Done'),
('YOUR_USER_ID', 'Carbon Trade Solutions', 'kyc_carbon_trade.pdf', 'Trader', 'admin@carbontradesolutions.com', '2024-01-10', 'Pending');
*/