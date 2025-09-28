# Design Document

## Overview

The Supabase integration will replace the current mock data system with a real backend-as-a-service solution. The design focuses on creating a clean, type-safe abstraction layer that can be easily integrated into the existing React application structure. The integration will be implemented as a service layer that provides database operations, authentication, and real-time capabilities while maintaining the current component architecture.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[React Components] --> B[Supabase Service Layer]
    B --> C[Supabase Client]
    C --> D[Supabase Backend]
    
    E[Environment Config] --> C
    F[TypeScript Types] --> B
    G[Error Handling] --> B
```

### Service Layer Pattern

The integration will use a service layer pattern to abstract Supabase operations:

- **Supabase Client**: Core client configuration and initialization
- **Authentication Service**: User signup, signin, signout, and session management
- **Service Classes**: Specific services for different data domains (Projects, KYC, ACVA, etc.)
- **Type Definitions**: TypeScript interfaces matching database schema
- **Error Handling**: Centralized error handling and logging
- **RLS Testing**: Comprehensive testing utilities for Row Level Security policies

## Components and Interfaces

### 1. Supabase Client Configuration

**File**: `src/lib/supabase/client.ts`

```typescript
interface SupabaseConfig {
  url: string;
  anonKey: string;
}

interface SupabaseClientWrapper {
  client: SupabaseClient;
  isConnected: boolean;
  testConnection(): Promise<boolean>;
}
```

### 2. Environment Configuration

**File**: `src/lib/supabase/config.ts`

```typescript
interface EnvironmentConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
}
```

Environment variables will follow Vite's naming convention with `VITE_` prefix for client-side access.

### 3. Authentication Service

**File**: `src/lib/supabase/auth.ts`

```typescript
interface AuthService {
  signUp(email: string, password: string): Promise<AuthResponse>;
  signIn(email: string, password: string): Promise<AuthResponse>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
  getSession(): Promise<Session | null>;
  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void): void;
}

interface AuthResponse {
  user: User | null;
  session: Session | null;
  error: AuthError | null;
}
```

### 4. Service Layer Interfaces

**File**: `src/lib/supabase/services/base.ts`

```typescript
interface BaseService<T> {
  getAll(): Promise<T[]>;
  getById(id: string): Promise<T | null>;
  create(data: Partial<T>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
}
```

### 5. Domain-Specific Services

Based on the current mock data structure, we'll create services for:

- **ProjectService**: Managing project data
- **KYCService**: Handling KYC account operations
- **ACVAService**: ACVA data management
- **ValidationService**: Validation operations
- **VerificationService**: Verification processes
- **StatsService**: Dashboard statistics

### 6. React Integration

**File**: `src/hooks/useSupabase.ts`

```typescript
interface UseSupabaseReturn {
  client: SupabaseClient;
  isLoading: boolean;
  error: Error | null;
  isConnected: boolean;
}
```

## Data Models

### Database Schema Types

The design will include TypeScript interfaces that match the expected database schema:

```typescript
// Core entity interfaces
interface Project {
  id: string;
  name: string;
  status: string;
  created_at: string;
  updated_at: string;
  // ... other fields based on current mock data
}

interface KYCAccount {
  id: string;
  account_name: string;
  status: string;
  risk_level: string;
  // ... other fields
}

// Similar interfaces for ACVA, Validation, Verification entities
```

### Type Generation Strategy

- Manual type definitions initially (based on mock data structure)
- Future consideration for automatic type generation from Supabase schema
- Strict typing for all database operations

## Error Handling

### Error Classification

1. **Connection Errors**: Network issues, invalid credentials
2. **Query Errors**: Invalid queries, constraint violations
3. **Authentication Errors**: Permission issues, expired sessions
4. **Validation Errors**: Data validation failures

### Error Handling Strategy

```typescript
interface SupabaseError {
  type: 'connection' | 'query' | 'auth' | 'validation';
  message: string;
  details?: any;
  timestamp: Date;
}

interface ErrorHandler {
  handleError(error: any): SupabaseError;
  logError(error: SupabaseError): void;
  shouldRetry(error: SupabaseError): boolean;
}
```

### User-Facing Error Messages

- Connection issues: "Unable to connect to the database. Please check your internet connection."
- Query errors: "There was an issue retrieving your data. Please try again."
- Authentication errors: "Session expired. Please refresh the page."

## RLS Policy Testing

### Testing Framework

**File**: `src/lib/supabase/testing/rlsTests.ts`

```typescript
interface RLSTestSuite {
  testAuthenticatedAccess(userId: string): Promise<TestResult>;
  testAnonymousAccess(): Promise<TestResult>;
  testCrossUserAccess(userId1: string, userId2: string): Promise<TestResult>;
  testCRUDOperations(userId: string): Promise<TestResult[]>;
}

interface TestResult {
  testName: string;
  passed: boolean;
  expectedBehavior: string;
  actualResult: any;
  error?: string;
}
```

### RLS Test Cases

1. **Authentication Token Test**: Verify user can sign in and receive valid access token
2. **Profile Access Test**: Authenticated user should only see their own profile
3. **Project CRUD Test**: Users can only create/read/update/delete their own projects
4. **Anonymous Access Test**: Unauthenticated requests should be denied
5. **Cross-User Access Test**: User A cannot access User B's data
6. **SQL Bypass Verification**: Confirm data exists using service role (for debugging)

### Test Implementation Examples

```typescript
// Test 1: Get Access Token
const authTest = async () => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: "test1@example.com",
    password: "supersecurepassword"
  });
  return data.session?.access_token;
};

// Test 2: Profile Access (should return only logged-in user's profile)
const profileTest = async () => {
  const { data, error } = await supabase.from("profiles").select("*");
  // Should return only 1 row belonging to authenticated user
};

// Test 3: Anonymous Access (should be denied)
const anonTest = async () => {
  const supabaseAnon = createClient(supabaseUrl, supabaseKey);
  const { data, error } = await supabaseAnon.from("projects").select("*");
  // Should return permission denied or empty array
};
```

## Testing Strategy

### Unit Testing

- **Client Configuration**: Test client initialization with various configurations
- **Service Methods**: Test all CRUD operations with mock responses
- **Error Handling**: Test error scenarios and proper error transformation
- **Type Safety**: Ensure TypeScript compilation catches type mismatches

### Integration Testing

- **Database Connection**: Test actual connection to Supabase
- **Service Integration**: Test services with real database operations
- **React Component Integration**: Test hooks and components with Supabase data

### Testing Tools

- **Jest**: Unit testing framework
- **React Testing Library**: Component testing
- **MSW (Mock Service Worker)**: API mocking for tests
- **Supabase Local Development**: Local testing environment

### Test Data Strategy

- Use Supabase's local development setup for consistent test data
- Create test fixtures that match production data structure
- Implement database seeding for integration tests

## Migration Strategy

### Phase 1: Foundation
- Set up Supabase client and configuration
- Create basic service layer structure
- Implement connection testing

### Phase 2: Service Implementation
- Implement individual services for each data domain
- Replace mock data imports with service calls
- Add error handling and loading states

### Phase 3: Enhancement
- Add real-time subscriptions where beneficial
- Implement caching strategies
- Add advanced error recovery

### Backward Compatibility

- Keep mock data available as fallback during development
- Implement feature flags to switch between mock and real data
- Gradual migration of components from mock to real data

## Security Considerations

### API Key Management
- Use environment variables for all sensitive configuration
- Implement proper .env file handling for development
- Ensure production environment variables are properly configured

### Row Level Security (RLS)
- Design database policies for data access control
- Implement proper authentication checks
- Consider user roles and permissions

### Data Validation
- Client-side validation for user input
- Server-side validation through database constraints
- Sanitization of user-provided data

## Performance Considerations

### Query Optimization
- Use Supabase's query builder for efficient queries
- Implement proper indexing strategies
- Consider pagination for large datasets

### Caching Strategy
- Implement client-side caching for frequently accessed data
- Use React Query or SWR for data fetching and caching
- Consider Supabase's built-in caching mechanisms

### Bundle Size
- Tree-shake unused Supabase features
- Lazy load services when possible
- Monitor bundle size impact of Supabase client