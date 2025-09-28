/**
 * Base Service Layer Infrastructure
 * 
 * This module provides the foundation for all Supabase data services,
 * including base CRUD operations, error handling, and logging utilities.
 */

import { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '../client';
import { isDevelopment } from '../config';
import type { BaseService, SupabaseError, SupabaseErrorType } from '../types';

/**
 * Abstract base class for all Supabase services
 * Provides common CRUD operations and error handling
 */
export abstract class BaseSupabaseService<T> implements BaseService<T> {
  protected client: SupabaseClient;
  protected tableName: string;

  constructor(tableName: string) {
    this.client = getSupabaseClient();
    this.tableName = tableName;
  }

  /**
   * Get all records from the table
   * @returns Promise<T[]>
   */
  async getAll(): Promise<T[]> {
    try {
      if (isDevelopment()) {
        console.log(`📊 Fetching all records from ${this.tableName}`);
      }

      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw this.createSupabaseError('query', `Failed to fetch ${this.tableName}`, error);
      }

      if (isDevelopment()) {
        console.log(`✅ Fetched ${data?.length || 0} records from ${this.tableName}`);
      }

      return data || [];
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Get a single record by ID
   * @param id Record ID
   * @returns Promise<T | null>
   */
  async getById(id: string): Promise<T | null> {
    try {
      if (isDevelopment()) {
        console.log(`🔍 Fetching record ${id} from ${this.tableName}`);
      }

      const { data, error } = await this.client
        .from(this.tableName)
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          // Record not found
          return null;
        }
        throw this.createSupabaseError('query', `Failed to fetch ${this.tableName} record`, error);
      }

      if (isDevelopment()) {
        console.log(`✅ Found record ${id} in ${this.tableName}`);
      }

      return data;
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Create a new record
   * @param data Partial record data
   * @returns Promise<T>
   */
  async create(data: Partial<T>): Promise<T> {
    try {
      if (isDevelopment()) {
        console.log(`➕ Creating new record in ${this.tableName}`, data);
      }

      const { data: newRecord, error } = await this.client
        .from(this.tableName)
        .insert([data])
        .select()
        .single();

      if (error) {
        throw this.createSupabaseError('query', `Failed to create ${this.tableName} record`, error);
      }

      if (isDevelopment()) {
        console.log(`✅ Created record in ${this.tableName}:`, newRecord.id);
      }

      return newRecord;
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Update an existing record
   * @param id Record ID
   * @param data Partial record data
   * @returns Promise<T>
   */
  async update(id: string, data: Partial<T>): Promise<T> {
    try {
      if (isDevelopment()) {
        console.log(`✏️ Updating record ${id} in ${this.tableName}`, data);
      }

      const { data: updatedRecord, error } = await this.client
        .from(this.tableName)
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw this.createSupabaseError('query', `Failed to update ${this.tableName} record`, error);
      }

      if (isDevelopment()) {
        console.log(`✅ Updated record ${id} in ${this.tableName}`);
      }

      return updatedRecord;
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Delete a record
   * @param id Record ID
   * @returns Promise<boolean>
   */
  async delete(id: string): Promise<boolean> {
    try {
      if (isDevelopment()) {
        console.log(`🗑️ Deleting record ${id} from ${this.tableName}`);
      }

      const { error } = await this.client
        .from(this.tableName)
        .delete()
        .eq('id', id);

      if (error) {
        throw this.createSupabaseError('query', `Failed to delete ${this.tableName} record`, error);
      }

      if (isDevelopment()) {
        console.log(`✅ Deleted record ${id} from ${this.tableName}`);
      }

      return true;
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Count total records in the table
   * @returns Promise<number>
   */
  async count(): Promise<number> {
    try {
      const { count, error } = await this.client
        .from(this.tableName)
        .select('*', { count: 'exact', head: true });

      if (error) {
        throw this.createSupabaseError('query', `Failed to count ${this.tableName} records`, error);
      }

      return count || 0;
    } catch (error) {
      this.logError(error as Error);
      throw error;
    }
  }

  /**
   * Check if a record exists
   * @param id Record ID
   * @returns Promise<boolean>
   */
  async exists(id: string): Promise<boolean> {
    try {
      const record = await this.getById(id);
      return record !== null;
    } catch (error) {
      this.logError(error as Error);
      return false;
    }
  }

  /**
   * Create a standardized Supabase error
   * @param type Error type
   * @param message Error message
   * @param details Additional error details
   * @returns SupabaseError
   */
  protected createSupabaseError(
    type: SupabaseErrorType,
    message: string,
    details?: any
  ): SupabaseError {
    return {
      type,
      message,
      details,
      timestamp: new Date()
    };
  }

  /**
   * Log errors with appropriate level based on environment
   * @param error Error to log
   */
  protected logError(error: Error): void {
    if (isDevelopment()) {
      console.error(`❌ ${this.tableName} Service Error:`, error);
    } else {
      // In production, you might want to send to a logging service
      console.error(`Service Error in ${this.tableName}:`, error.message);
    }
  }

  /**
   * Log operations for debugging
   * @param operation Operation name
   * @param details Operation details
   */
  protected logOperation(operation: string, details?: any): void {
    if (isDevelopment()) {
      console.log(`🔧 ${this.tableName} Service - ${operation}:`, details);
    }
  }
}