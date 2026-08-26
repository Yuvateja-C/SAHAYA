'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { LoadingState } from '@/components/ui/EmptyState';

export interface AuthGuardProps {
  children: React.ReactNode;
  allowIncompleteOnboarding?: boolean;
}

export function AuthGuard({ children, allowIncompleteOnboarding = false }: AuthGuardProps) {
  const { user, userDoc, loading, onboardingCompleted } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    // 1. Unauthenticated user accessing protected route -> redirect to /login
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(pathname)}`);
      return;
    }

    // 2. Authenticated user who has NOT completed onboarding -> redirect to /onboarding
    if (!onboardingCompleted && pathname !== '/onboarding' && !allowIncompleteOnboarding) {
      router.replace('/onboarding');
      return;
    }

    // 3. Authenticated user who already completed onboarding trying to go to /onboarding -> redirect to /today
    if (onboardingCompleted && pathname === '/onboarding') {
      router.replace('/today');
      return;
    }
  }, [user, userDoc, loading, onboardingCompleted, pathname, router, allowIncompleteOnboarding]);

  if (loading) {
    return <LoadingState message="Checking your secure session..." />;
  }

  if (!user) {
    return <LoadingState message="Redirecting to sign in..." />;
  }

  if (!onboardingCompleted && pathname !== '/onboarding' && !allowIncompleteOnboarding) {
    return <LoadingState message="Redirecting to onboarding..." />;
  }

  return <>{children}</>;
}
