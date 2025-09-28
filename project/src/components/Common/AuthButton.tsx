/**
 * Authentication Button Component
 * 
 * This component provides a simple button that shows different states
 * based on authentication status and can trigger the auth modal.
 */

import React, { useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import AuthModal from './AuthModal';
import UserMenu from './UserMenu';

interface AuthButtonProps {
  className?: string;
  showUserMenu?: boolean;
}

export default function AuthButton({ className = '', showUserMenu = true }: AuthButtonProps) {
  const [showAuthModal, setShowAuthModal] = useState(false);
  const { user, loading } = useAuth();

  // Show loading state
  if (loading) {
    return (
      <div className={`flex items-center ${className}`}>
        <div className="animate-pulse flex space-x-2">
          <div className="rounded-full bg-gray-300 h-8 w-8"></div>
          <div className="hidden md:block space-y-1">
            <div className="h-3 bg-gray-300 rounded w-20"></div>
            <div className="h-2 bg-gray-300 rounded w-16"></div>
          </div>
        </div>
      </div>
    );
  }

  // If user is authenticated, show user menu or just user info
  if (user) {
    if (showUserMenu) {
      return <UserMenu className={className} />;
    }
    
    return (
      <div className={`flex items-center space-x-3 ${className}`}>
        <div className="flex-shrink-0">
          <div className="h-8 w-8 rounded-full bg-nee-600 flex items-center justify-center">
            <span className="text-sm font-medium text-white">
              {user.email?.substring(0, 2).toUpperCase() || 'U'}
            </span>
          </div>
        </div>
        <div className="hidden md:block">
          <p className="text-sm font-medium text-gray-900 truncate max-w-32">
            {user.email}
          </p>
          <p className="text-xs text-gray-500">Signed in</p>
        </div>
      </div>
    );
  }

  // If not authenticated, show sign in button
  return (
    <>
      <button
        onClick={() => setShowAuthModal(true)}
        className={`inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-nee-600 hover:bg-nee-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-nee-500 transition-colors ${className}`}
      >
        <svg className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
        </svg>
        Sign In
      </button>

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        onSuccess={() => setShowAuthModal(false)}
      />
    </>
  );
}