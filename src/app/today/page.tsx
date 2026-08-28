'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LoadingState } from '@/components/ui/EmptyState';
import {
  Sun,
  Mic,
  Compass,
  ArrowRight,
  Sparkles,
  HeartHandshake,
  Eye,
  History,
  ListChecks,
  CheckCircle2,
} from 'lucide-react';
import { ValuedActivity, UserProfile, LifeChangeSignal, UserActionPlanItem } from '@/types';
import { analyzeUserTimeline, PatternSummary } from '@/lib/longitudinal';

function TodayContent() {
  const { user, profile } = useAuth();
  const [activities, setActivities] = useState<ValuedActivity[]>([]);
  const [signals, setSignals] = useState<LifeChangeSignal[]>([]);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(profile);
  const [activeActionItem, setActiveActionItem] = useState<UserActionPlanItem | null>(null);
  const [longitudinalPattern, setLongitudinalPattern] = useState<PatternSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [greeting, setGreeting] = useState('Good day');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting('Good morning');
    else if (hour < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');

    async function loadData() {
      if (user) {
        try {
          setLoadError(null);
          const [prof, acts, sigs, actionsData] = await Promise.all([
            apiClient.getProfile(),
            apiClient.getActivities(),
            apiClient.getSignals(),
            apiClient.getActionNavigator().catch(() => null),
          ]);
          if (prof) setUserProfile(prof);
          setActivities(acts);
          setSignals(sigs);

          // Find active saved or in-progress action item
          if (actionsData?.actionPlan && actionsData.actionPlan.length > 0) {
            const inProgress = actionsData.actionPlan.find(
              (item) => item.status === 'IN_PROGRESS'
            );
            const saved = actionsData.actionPlan.find((item) => item.status === 'SAVED');
            setActiveActionItem(inProgress || saved || null);
          } else {
            setActiveActionItem(null);
          }

          // Longitudinal Engine Check: only calculate pattern when >= 2 signals exist
          if (sigs && sigs.length >= 2) {
            const analysis = analyzeUserTimeline(sigs, { userId: user.uid, now: new Date() });
            if (analysis.patterns && analysis.patterns.length > 0) {
              setLongitudinalPattern(analysis.patterns[0]);
            } else {
              setLongitudinalPattern(null);
            }
          } else {
            setLongitudinalPattern(null);
          }
        } catch (err) {
          console.error('[TodayPage] Error loading dashboard data:', err);
          setLoadError('We had trouble loading your daily space. Please refresh the page to try again.');
        } finally {
          setIsLoading(false);
        }
      }
    }

    loadData();
  }, [user]);

  const displayName = userProfile?.preferredName || user?.displayName || 'Friend';

  if (isLoading) {
    return <LoadingState message="Loading your daily space..." />;
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8">
      {/* Top Warm Greeting */}
      <section className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2 text-warmth-800 font-semibold text-sm mb-1">
            <Sun className="w-5 h-5 text-amber-600" />
            <span>
              Today&apos;s Check-in • {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
            {greeting}, {displayName}
          </h1>
          <p className="text-base text-stone-600 mt-1">
            Take a moment for yourself. How are your daily routines feeling today?
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <Link href="/conversation?mode=voice" className="w-full sm:w-auto">
            <Button variant="primary" size="large" leftIcon={<Mic className="w-6 h-6" />} className="w-full sm:w-auto">
              Tell SAHAYA
            </Button>
          </Link>
          <Link href="/conversation?mode=text" className="w-full sm:w-auto">
            <Button variant="secondary" size="large" className="w-full sm:w-auto">
              Type instead
            </Button>
          </Link>
        </div>
      </section>

      {loadError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-800">
          {loadError}
        </div>
      )}

      {/* Main Focus Card: "Has anything you enjoy or regularly do become harder lately?" */}
      <Card variant="highlight" className="border-2 border-sahaya-300 p-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="max-w-xl">
            <Badge variant="teal" className="mb-3">
              Daily Reflection
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 mb-3">
              Has anything you enjoy or regularly do become harder lately?
            </h2>
            <p className="text-lg text-stone-700 leading-relaxed">
              When routines change, expressing it is the first step to finding practical pathways that preserve your independence.
            </p>
          </div>

          <Link href="/conversation?mode=voice" className="w-full sm:w-auto flex-shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-sahaya-700 hover:bg-sahaya-800 text-white flex flex-col items-center justify-center gap-1 shadow-lg hover:scale-105 transition-all cursor-pointer mx-auto">
              <Mic className="w-8 h-8" />
              <span className="text-xs font-bold uppercase tracking-wider">Talk</span>
            </div>
          </Link>
        </div>
      </Card>

      {/* Phase 6: Active Next Step Card (If user has saved or in-progress action) */}
      {activeActionItem && (
        <Card
          variant="highlight"
          className="p-6 border-2 border-warmth-400 bg-warmth-50/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
              <ListChecks className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="warm" className="text-xs">
                  {activeActionItem.status === 'IN_PROGRESS'
                    ? 'Next Step in Progress'
                    : 'Your Saved Next Step'}
                </Badge>
                {activeActionItem.activityName && (
                  <span className="text-xs text-stone-500 font-semibold">
                    • {activeActionItem.activityName}
                  </span>
                )}
              </div>
              <h3 className="text-xl font-bold text-stone-900">
                {activeActionItem.title}
              </h3>
              <p className="text-sm text-stone-700 mt-0.5 line-clamp-2">
                {activeActionItem.reason}
              </p>
            </div>
          </div>

          <Link href="/actions" className="w-full sm:w-auto flex-shrink-0">
            <Button variant="primary" size="default" rightIcon={<ArrowRight className="w-4 h-4" />}>
              Continue
            </Button>
          </Link>
        </Card>
      )}

      {/* Phase 6: Explore Next Steps Card (If no saved action, but actionable recent signal exists) */}
      {!activeActionItem && signals.length > 0 && (
        <Card
          variant="subtle"
          className="p-5 border border-warmth-300 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-sahaya-100 text-sahaya-800 flex items-center justify-center flex-shrink-0 font-bold">
              <Sparkles className="w-5 h-5 text-sahaya-700" />
            </div>
            <div>
              <h4 className="text-base font-bold text-stone-900">
                Explore practical next steps
              </h4>
              <p className="text-xs text-stone-600">
                Based on your recent reflection on {signals[0].activity.name}, explore options to support your routine.
              </p>
            </div>
          </div>

          <Link href={`/actions?signal=${encodeURIComponent(signals[0].id)}`} className="w-full sm:w-auto flex-shrink-0">
            <Button variant="outline" size="default" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
              Explore next steps
            </Button>
          </Link>
        </Card>
      )}

      {/* Real Longitudinal Pattern Card: "One thing SAHAYA noticed" (Only shown when evidence exists) */}
      {longitudinalPattern && (
        <Card
          variant="highlight"
          className="p-6 border-2 border-sahaya-400 bg-sahaya-50/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
              <Eye className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="teal" className="text-xs">
                  One thing SAHAYA noticed
                </Badge>
                <span className="text-xs text-stone-500 font-semibold">
                  {longitudinalPattern.dateRangeText}
                </span>
              </div>
              <h3 className="text-xl font-bold text-stone-900">
                {longitudinalPattern.title}: {longitudinalPattern.activityName}
              </h3>
              <p className="text-sm text-stone-700 mt-0.5 leading-relaxed">
                {longitudinalPattern.evidenceDescription}
              </p>
            </div>
          </div>

          <Link href="/timeline" className="w-full sm:w-auto flex-shrink-0">
            <Button variant="primary" size="default" rightIcon={<ArrowRight className="w-4 h-4" />}>
              View your timeline
            </Button>
          </Link>
        </Card>
      )}

      {/* Real Valued Activities Baseline */}
      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-stone-900">Your Valued Everyday Activities</h2>
            <Badge variant="stone">{activities.length} Tracked</Badge>
          </div>
          <Link href="/insights" className="text-sm font-semibold text-sahaya-700 hover:underline">
            View Life Change Map
          </Link>
        </div>

        {activities.length === 0 ? (
          <Card variant="subtle" className="text-center py-8">
            <p className="text-base text-stone-600 mb-4">You haven&apos;t set up any valued activities yet.</p>
            <Link href="/onboarding">
              <Button variant="outline" size="default">
                Set up my activities
              </Button>
            </Link>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {activities.map((act) => (
              <div
                key={act.id}
                className="p-5 rounded-2xl bg-white border border-stone-200 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      {act.category}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-warmth-100 text-warmth-900 border border-warmth-300/50">
                      {act.currentlyRegular === 'yes' ? 'Regular' : act.currentlyRegular === 'sometimes' ? 'Occasional' : 'Rare'}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-stone-900 mb-1">{act.name}</h3>
                </div>

                <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs text-stone-500">
                  <span>Ease: {act.currentlyEasy === 'yes' ? 'Easy' : 'Has difficulties'}</span>
                  <Link
                    href={`/conversation?initial=${encodeURIComponent(`I used to do ${act.name}, but lately it has felt different.`)}`}
                    className="text-sahaya-700 font-bold hover:underline"
                  >
                    Reflect on this →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Real Life Change History / Reflections */}
      <section className="p-6 rounded-3xl bg-warmth-100/60 border border-warmth-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sahaya-700" />
            <h3 className="text-lg font-bold text-stone-900">Recent Life Change Reflections</h3>
          </div>
          {signals.length > 0 && (
            <Link href="/insights" className="text-sm font-semibold text-sahaya-700 hover:underline">
              View All ({signals.length})
            </Link>
          )}
        </div>

        {signals.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-base text-stone-600 max-w-md mx-auto mb-4">
              You haven&apos;t recorded a life change yet. Have a conversation with SAHAYA when you notice a shift in your routines.
            </p>
            <Link href="/conversation">
              <Button variant="warm" size="default">
                Start a Conversation
              </Button>
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {signals.slice(0, 3).map((sig) => (
              <div
                key={sig.id}
                className="p-4 rounded-2xl bg-white border border-warmth-300 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-base font-bold text-stone-900">
                    {sig.activity.name}{' '}
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-sahaya-100 text-sahaya-800">
                      {sig.activity.changeType}
                    </span>
                  </div>
                  {sig.safeSummary && (
                    <p className="text-xs text-stone-600 italic mt-0.5 line-clamp-1">
                      &ldquo;{sig.safeSummary}&rdquo;
                    </p>
                  )}
                </div>
                <Link
                  href="/insights"
                  className="text-xs font-bold text-sahaya-700 hover:underline flex-shrink-0"
                >
                  View Details →
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function TodayPage() {
  return (
    <AuthGuard>
      <TodayContent />
    </AuthGuard>
  );
}
