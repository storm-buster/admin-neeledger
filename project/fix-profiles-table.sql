-- Fix Profiles Table Structure
-- Run this in your Supabase SQL Editor

-- First, let's see what columns the profiles table actually has
-- (This is just for reference, you can't run SELECT in this context)

-- Add the missing user_id column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;

-- Add other common profile columns if they don't exist
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS full_name TEXT,
ADD COLUMN IF NOT EXISTS avatar_url TEXT,
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'user',
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Enable RLS on profiles
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create RLS policy for profiles
DROP POLICY IF EXISTS "Users can only see their own profile" ON profiles;
CREATE POLICY "Users can only see their own profile" ON profiles
  FOR ALL USING (auth.uid() = user_id);

-- Alternative: If the foreign key is causing issues, we can temporarily remove it
-- and change it to reference auth.users directly

-- Check what the current foreign key constraint is
-- You might need to drop and recreate the constraint

-- Option 1: Change the foreign key to reference auth.users instead of profiles
ALTER TABLE projects DROP CONSTRAINT IF EXISTS projects_user_id_fkey;
ALTER TABLE projects ADD CONSTRAINT projects_user_id_fkey 
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Option 2: Or if you want to keep the profiles reference, 
-- make sure we can insert into profiles without issues
-- (Remove NOT NULL constraints that might be causing issues)

-- Create an index for better performance
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON profiles(user_id);

-- Insert a profile for our test user (replace with actual user ID)
-- You'll need to get the actual user ID from the previous script output
INSERT INTO profiles (user_id, email, full_name, role) 
VALUES (
  'bd1a89db-c897-4336-b48c-3af66b53f66f',
  'testuser@gmail.com', 
  'Test User', 
  'user'
) ON CONFLICT (user_id) DO NOTHING;