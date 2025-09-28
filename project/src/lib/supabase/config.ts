/**
 * Supabase Environment Configuration
 * 
 * This module handles environment variable configuration for Supabase integration.
 * It validates required environment variables and provides type-safe access to configuration.
 */

export interface EnvironmentConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
}

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

/**
 * Validates that all required environment variables are present
 * @throws Error if any required environment variable is missing
 */
function validateEnvironmentVariables(): void {
  const requiredVars = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];
  const missingVars = requiredVars.filter(varName => !import.meta.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(', ')}. ` +
      'Please check your .env file and ensure all Supabase configuration variables are set.'
    );
  }
}

/**
 * Gets the Supabase configuration from environment variables
 * @returns SupabaseConfig object with validated configuration
 * @throws Error if configuration is invalid
 */
export function getSupabaseConfig(): SupabaseConfig {
  validateEnvironmentVariables();
  
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  
  // Additional validation for URL format
  if (!url.startsWith('https://') || !url.includes('.supabase.co')) {
    throw new Error(
      'Invalid VITE_SUPABASE_URL format. Expected format: https://your-project.supabase.co'
    );
  }
  
  // Basic validation for anon key (should be a long string)
  if (anonKey.length < 100) {
    throw new Error(
      'Invalid VITE_SUPABASE_ANON_KEY. The anonymous key should be a long JWT token.'
    );
  }
  
  return {
    url,
    anonKey
  };
}

/**
 * Checks if the application is running in development mode
 */
export function isDevelopment(): boolean {
  return import.meta.env.DEV;
}

/**
 * Checks if the application is running in production mode
 */
export function isProduction(): boolean {
  return import.meta.env.PROD;
}