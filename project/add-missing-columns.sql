-- Add Missing Columns to Existing Projects Table
-- Run this in your Supabase SQL Editor

-- Add missing columns to projects table
ALTER TABLE projects 
ADD COLUMN IF NOT EXISTS account_id TEXT DEFAULT 'ACC-DEFAULT',
ADD COLUMN IF NOT EXISTS credits_issued INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS start_date DATE DEFAULT CURRENT_DATE,
ADD COLUMN IF NOT EXISTS risk_assessment TEXT DEFAULT 'Low' CHECK (risk_assessment IN ('Low', 'Medium', 'High')),
ADD COLUMN IF NOT EXISTS buffer_credits INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'Unknown',
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'Pending' CHECK (status IN ('Active', 'Pending', 'Completed', 'Suspended')),
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing records with some default values
UPDATE projects SET 
  account_id = 'ACC-' || SUBSTRING(id::text, 1, 8),
  country = 'Sample Country',
  status = 'Active',
  metadata = jsonb_build_object(
    'area', 100,
    'methodology', 'SAMPLE-001',
    'documentation', ARRAY[COALESCE(file_url, 'document.pdf')],
    'ownership', 'Sample Owner',
    'coordinates', jsonb_build_object('lat', 0, 'lng', 0),
    'summary', COALESCE(title, 'Sample project')
  )
WHERE account_id IS NULL OR account_id = 'ACC-DEFAULT';

-- Create other required tables if they don't exist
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

CREATE TABLE IF NOT EXISTS validations (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  acva_id UUID,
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

CREATE TABLE IF NOT EXISTS verifications (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  acva_id UUID,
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

-- Enable RLS on all tables
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE acvas ENABLE ROW LEVEL SECURITY;
ALTER TABLE validations ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifications ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can only see their own projects" ON projects;
CREATE POLICY "Users can only see their own projects" ON projects
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can only see their own accounts" ON accounts;
CREATE POLICY "Users can only see their own accounts" ON accounts
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can only see their own ACVAs" ON acvas;
CREATE POLICY "Users can only see their own ACVAs" ON acvas
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can only see their own validations" ON validations;
CREATE POLICY "Users can only see their own validations" ON validations
  FOR ALL USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can only see their own verifications" ON verifications;
CREATE POLICY "Users can only see their own verifications" ON verifications
  FOR ALL USING (auth.uid() = user_id);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_account_id ON projects(account_id);
CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_acvas_user_id ON acvas(user_id);
CREATE INDEX IF NOT EXISTS idx_validations_user_id ON validations(user_id);
CREATE INDEX IF NOT EXISTS idx_verifications_user_id ON verifications(user_id);