'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingState } from '@/components/ui/EmptyState';
import { Compass, Mail, Lock, User, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams?.get('redirect') || '/today';

  const {
    user,
    userDoc,
    loading: authLoading,
    error: authError,
    onboardingCompleted,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    clearError,
  } = useAuth();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Handle URL error query parameter from OAuth redirects
  useEffect(() => {
    const errorParam = searchParams?.get('error');
    if (errorParam) {
      if (errorParam === 'google_not_configured') {
        setLocalError('Google Sign-In is not configured in this environment yet. Please sign in with email and password.');
      } else if (errorParam === 'cancelled') {
        setLocalError('Google Sign-In was cancelled.');
      } else if (errorParam === 'oauth_failed') {
        setLocalError('Unable to complete Google Sign-In. Please try again or use email and password.');
      } else if (errorParam === 'state_mismatch') {
        setLocalError('Sign-in session timed out. Please try clicking Continue with Google again.');
      } else if (errorParam === 'unverified_email') {
        setLocalError('Your Google account email is unverified. Please verify your email with Google first.');
      }
    }
  }, [searchParams]);

  // If already authenticated, redirect
  useEffect(() => {
    if (!authLoading && user && userDoc) {
      if (userDoc.onboardingCompleted) {
        router.replace(redirectPath === '/login' ? '/today' : redirectPath);
      } else {
        router.replace('/onboarding');
      }
    }
  }, [user, userDoc, authLoading, onboardingCompleted, redirectPath, router]);

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setLocalError(null);
    clearError();
    try {
      const doc = await signInWithGoogle();
      if (doc?.onboardingCompleted) {
        router.replace(redirectPath === '/login' ? '/today' : redirectPath);
      } else {
        router.replace('/onboarding');
      }
    } catch (err: any) {
      console.warn('Google sign-in caught:', err);
      // Auth error is set in context
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setLocalError('Please provide both your email address and password.');
      return;
    }

    setIsSubmitting(true);
    setLocalError(null);
    clearError();

    try {
      let doc;
      if (mode === 'signin') {
        doc = await signInWithEmail(email, password);
      } else {
        doc = await signUpWithEmail(email, password, displayName);
      }

      if (doc?.onboardingCompleted) {
        router.replace(redirectPath === '/login' ? '/today' : redirectPath);
      } else {
        router.replace('/onboarding');
      }
    } catch (err: any) {
      console.warn('Email auth caught:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeError = localError || authError;

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-8 py-4 sm:py-8">
      {/* Header */}
      <div className="text-center flex flex-col items-center">
        <div className="w-16 h-16 rounded-3xl bg-sahaya-700 text-white flex items-center justify-center mb-4 shadow-sm">
          <Compass className="w-9 h-9" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900 mb-2">
          {mode === 'signin' ? 'Welcome Back to SAHAYA' : 'Create Your SAHAYA Space'}
        </h1>
        <p className="text-lg text-stone-600 max-w-md">
          {mode === 'signin'
            ? 'Sign in to access your personal activities and life-change reflections.'
            : 'Start a gentle space to notice changes in your everyday routines.'}
        </p>
      </div>

      {/* Error Alert Box */}
      {activeError && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 text-amber-950 flex items-start gap-3 shadow-sm"
        >
          <AlertCircle className="w-6 h-6 text-amber-700 flex-shrink-0 mt-0.5" />
          <div className="text-base font-medium leading-relaxed">{activeError}</div>
        </div>
      )}

      {/* Main Authentication Card */}
      <Card variant="default" className="border-2 border-stone-200 shadow-md">
        {/* Google Quick Sign-In */}
        <div className="mb-6">
          <Button
            type="button"
            variant="warm"
            size="xl"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting || authLoading}
            className="w-full text-base sm:text-lg shadow-sm"
          >
            <span className="flex items-center justify-center gap-2.5 sm:gap-3">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#EA4335"
                  d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.4 9 5 12 5z"
                />
                <path
                  fill="#4285F4"
                  d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.9z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.2s.7 5.5 1.9 7.9l3.7-2.9z"
                />
                <path
                  fill="#34A853"
                  d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.4-6.4-5.2L1.9 16.5C3.7 20.2 7.5 23.5 12 23.5z"
                />
              </svg>
              <span>Continue with Google</span>
            </span>
          </Button>
        </div>

        <div className="flex items-center gap-4 my-6">
          <div className="flex-1 h-px bg-stone-200" />
          <span className="text-sm font-bold uppercase tracking-wider text-stone-500">
            or with email
          </span>
          <div className="flex-1 h-px bg-stone-200" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} className="flex flex-col gap-5">
          {mode === 'signup' && (
            <div>
              <label className="block text-base font-bold text-stone-800 mb-2">
                Your Preferred Name
              </label>
              <div className="relative">
                <User className="w-5 h-5 text-stone-400 absolute left-4 top-4" />
                <input
                  type="text"
                  placeholder="e.g. Helen, Robert"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-base font-bold text-stone-800 mb-2">
              Email Address *
            </label>
            <div className="relative">
              <Mail className="w-5 h-5 text-stone-400 absolute left-4 top-4" />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-12 pr-4 py-4 text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-base font-bold text-stone-800 mb-2">
              Password *
            </label>
            <div className="relative">
              <Lock className="w-5 h-5 text-stone-400 absolute left-4 top-4" />
              <input
                type="password"
                required
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-12 pr-4 py-4 text-lg rounded-2xl border-2 border-stone-300 focus:border-sahaya-600 focus:ring-4 focus:ring-sahaya-200 outline-none bg-stone-50 text-stone-900 font-medium"
              />
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="xl"
            isLoading={isSubmitting}
            className="w-full text-lg mt-2 font-bold"
          >
            {mode === 'signin' ? 'Sign In to My Space' : 'Create Account & Start'}
          </Button>
        </form>

        {/* Toggle Sign In / Sign Up Mode */}
        <div className="mt-6 pt-6 border-t border-stone-200 text-center">
          <p className="text-base text-stone-700">
            {mode === 'signin' ? "Don't have an account yet?" : 'Already have an account?'}
          </p>
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setLocalError(null);
              clearError();
            }}
            className="mt-2 text-lg font-bold text-sahaya-700 hover:text-sahaya-800 underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sahaya-400 rounded-lg p-1"
          >
            {mode === 'signin' ? 'Create a new account' : 'Sign in with existing account'}
          </button>
        </div>
      </Card>

      {/* Safety Notice */}
      <div className="p-4 rounded-2xl bg-warmth-100/80 border border-warmth-300/80 text-xs sm:text-sm text-stone-600 flex items-center gap-3">
        <ShieldCheck className="w-5 h-5 text-sahaya-800 flex-shrink-0" />
        <span>
          Your account and activity reflections are kept private and secure. SAHAYA is not a diagnostic tool.
        </span>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoadingState message="Loading sign in..." />}>
      <LoginContent />
    </Suspense>
  );
}
