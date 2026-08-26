'use client';

import React, { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { apiClient } from '@/services/api-client';
import { UserDocument, UserProfile } from '@/types';

/**
 * ============================================================================
 * SAHAYA Server-Side Authentication Hook & Context
 * ============================================================================
 * Powered by PostgreSQL + Prisma with secure HTTP-only session cookies.
 */

export interface AuthContextType {
  user: UserDocument | null;
  userDoc: UserDocument | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  onboardingCompleted: boolean;
  signInWithGoogle: () => Promise<UserDocument | null>;
  signInWithEmail: (email: string, pass: string) => Promise<UserDocument | null>;
  signUpWithEmail: (email: string, pass: string, name?: string) => Promise<UserDocument | null>;
  logout: () => Promise<void>;
  refreshUserData: () => Promise<void>;
  clearError: () => void;
}

export function useProvideAuth(): AuthContextType {
  const [userDoc, setUserDoc] = useState<UserDocument | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Restore session from HTTP-only cookie on mount
  const restoreSession = useCallback(async () => {
    try {
      const res = await apiClient.getSession();
      if (res.success && res.data?.user) {
        setUserDoc(res.data.user);
        setProfile(res.data.profile || null);
      } else {
        setUserDoc(null);
        setProfile(null);
      }
    } catch (err: any) {
      console.warn('[useAuth] Session check fallback:', err);
      setUserDoc(null);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const signInWithEmail = async (email: string, pass: string): Promise<UserDocument | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.login(email.trim(), pass);
      if (!res.success || !res.data) {
        const msg = res.error?.message || 'Invalid email address or password. Please check your credentials.';
        setError(msg);
        throw new Error(msg);
      }

      setUserDoc(res.data.user);
      setProfile(res.data.profile);
      return res.data.user;
    } catch (err: any) {
      console.error('[useAuth] Email Sign-In error:', err);
      setError(err.message || 'Failed to sign in.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signUpWithEmail = async (
    email: string,
    pass: string,
    name?: string
  ): Promise<UserDocument | null> => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.register(email.trim(), pass, name);
      if (!res.success || !res.data) {
        const msg = res.error?.message || 'Failed to create account. Please try again.';
        setError(msg);
        throw new Error(msg);
      }

      setUserDoc(res.data.user);
      setProfile(res.data.profile);
      return res.data.user;
    } catch (err: any) {
      console.error('[useAuth] Sign-Up error:', err);
      setError(err.message || 'Failed to create account.');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async (): Promise<UserDocument | null> => {
    setLoading(true);
    setError(null);
    window.location.href = '/api/auth/google';
    return null;
  };

  const logout = async () => {
    try {
      await apiClient.logout();
    } catch (err: any) {
      console.error('[useAuth] Sign-out error:', err);
    } finally {
      setUserDoc(null);
      setProfile(null);
    }
  };

  const refreshUserData = async () => {
    await restoreSession();
  };

  const clearError = () => setError(null);

  return {
    user: userDoc,
    userDoc,
    profile,
    loading,
    error,
    onboardingCompleted: userDoc?.onboardingCompleted ?? false,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    logout,
    refreshUserData,
    clearError,
  };
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const authVal = useProvideAuth();
  return <AuthContext.Provider value={authVal}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
