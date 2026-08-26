'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, LoadingState } from '@/components/ui/EmptyState';
import {
  History,
  Calendar,
  Clock,
  Plus,
  Sparkles,
  ArrowRight,
  Eye,
  HeartHandshake,
  ShieldCheck,
  CheckCircle2,
  TrendingUp,
  RotateCcw,
  Layers,
  AlertCircle,
} from 'lucide-react';
import {
  LongitudinalAnalysisResult,
  TimelineEvent,
  TimeWindow,
  PatternSummary,
} from '@/lib/longitudinal';

function formatMonthYear(dateString: string): string {
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function formatDate(dateString: string): string {
  const d = new Date(dateString);
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function TimelineContent() {
  const { user } = useAuth();
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('ALL_TIME');
  const [analysis, setAnalysis] = useState<LongitudinalAnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadTimeline() {
      if (user) {
        setIsLoading(true);
        setError(null);
        try {
          const result = await apiClient.getTimelineAnalysis(timeWindow);
          setAnalysis(result);
        } catch (err: any) {
          console.error('[TimelinePage] Error loading timeline analysis:', err);
          setError(err.message || 'Unable to load timeline. Please try again.');
        } finally {
          setIsLoading(false);
        }
      }
    }

    loadTimeline();
  }, [user, timeWindow]);

  if (isLoading) {
    return <LoadingState message="Loading your personal timeline..." />;
  }

  if (error || !analysis) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <Card variant="default" className="p-8 text-center flex flex-col items-center gap-4">
          <AlertCircle className="w-12 h-12 text-amber-600" />
          <h2 className="text-2xl font-bold text-stone-900">Unable to Load Timeline</h2>
          <p className="text-base text-stone-600 max-w-md">
            {error || 'An unexpected error occurred while loading your personal journey.'}
          </p>
          <Button
            variant="primary"
            size="default"
            onClick={() => setTimeWindow('ALL_TIME')}
          >
            Retry
          </Button>
        </Card>
      </div>
    );
  }

  // 1. Empty State: No signals at all
  if (analysis.emptyStateReason === 'NO_SIGNALS') {
    return (
      <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
                Your Journey Over Time
              </h1>
              <Badge variant="warm">Personal Timeline</Badge>
            </div>
            <p className="text-base text-stone-600 mt-1">
              SAHAYA keeps track of changes you&apos;ve chosen to share, helping you notice patterns across your everyday life.
            </p>
          </div>
        </div>

        <EmptyState
          icon={<History className="w-8 h-8" />}
          title="You haven't shared a life change with SAHAYA yet."
          description="When you talk with SAHAYA about routines you used to do that have changed or become difficult, your personal timeline will document what you reported and what patterns emerge over time."
          actionLabel="Tell SAHAYA about a change"
          onAction={() => {
            if (typeof window !== 'undefined') window.location.href = '/conversation';
          }}
        />
      </div>
    );
  }

  // 2. Empty State: Window Filter has no records
  if (analysis.emptyStateReason === 'NO_EVENTS_IN_WINDOW') {
    return (
      <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
                Your Journey Over Time
              </h1>
              <Badge variant="warm">Personal Timeline</Badge>
            </div>
            <p className="text-base text-stone-600 mt-1">
              SAHAYA keeps track of changes you&apos;ve chosen to share, helping you notice patterns across your everyday life.
            </p>
          </div>

          <Link href="/conversation">
            <Button variant="primary" size="default" leftIcon={<Plus className="w-5 h-5" />}>
              Reflect on a Life Change
            </Button>
          </Link>
        </div>

        {/* Time Window Tabs */}
        <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
          {(['LAST_7_DAYS', 'LAST_30_DAYS', 'ALL_TIME'] as TimeWindow[]).map((tw) => (
            <button
              key={tw}
              type="button"
              onClick={() => setTimeWindow(tw)}
              className={`px-4 py-2 rounded-2xl text-sm font-bold transition-all border ${
                timeWindow === tw
                  ? 'bg-sahaya-700 text-white border-sahaya-700 shadow-sm'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
              }`}
            >
              {tw === 'LAST_7_DAYS' ? 'Last 7 days' : tw === 'LAST_30_DAYS' ? 'Last 30 days' : 'All time'}
            </button>
          ))}
        </div>

        <Card variant="subtle" className="p-8 text-center flex flex-col items-center gap-3">
          <Clock className="w-10 h-10 text-stone-400" />
          <h3 className="text-xl font-bold text-stone-800">
            No changes recorded in the selected period
          </h3>
          <p className="text-sm text-stone-600 max-w-md">
            There are no recorded reflections within this time frame. Switch to &ldquo;All time&rdquo; to view your complete personal history.
          </p>
          <Button
            variant="outline"
            size="default"
            onClick={() => setTimeWindow('ALL_TIME')}
          >
            Show All Time
          </Button>
        </Card>
      </div>
    );
  }

  // Group events by Month and Year for clean chronological presentation
  const groupedEvents: { monthYear: string; events: TimelineEvent[] }[] = [];
  analysis.events.forEach((evt) => {
    const my = formatMonthYear(evt.occurredAt);
    let group = groupedEvents.find((g) => g.monthYear === my);
    if (!group) {
      group = { monthYear: my, events: [] };
      groupedEvents.push(group);
    }
    group.events.push(evt);
  });

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
              Your Journey Over Time
            </h1>
            <Badge variant="warm">Personal Timeline</Badge>
          </div>
          <p className="text-base text-stone-600 mt-1">
            SAHAYA keeps track of changes you&apos;ve chosen to share, helping you notice patterns across your everyday life.
          </p>
        </div>

        <Link href="/conversation">
          <Button variant="primary" size="default" leftIcon={<Plus className="w-5 h-5" />}>
            Reflect on a Life Change
          </Button>
        </Link>
      </div>

      {/* Time Window Selectors */}
      <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-stone-200">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 mr-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Window:
          </span>
          {(['LAST_7_DAYS', 'LAST_30_DAYS', 'ALL_TIME'] as TimeWindow[]).map((tw) => (
            <button
              key={tw}
              type="button"
              onClick={() => setTimeWindow(tw)}
              className={`px-4 py-2 rounded-2xl text-sm font-bold transition-all border ${
                timeWindow === tw
                  ? 'bg-sahaya-700 text-white border-sahaya-700 shadow-sm'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
              }`}
            >
              {tw === 'LAST_7_DAYS' ? 'Last 7 days' : tw === 'LAST_30_DAYS' ? 'Last 30 days' : 'All time'}
            </button>
          ))}
        </div>

        <div className="text-xs text-stone-500 font-semibold">
          Showing {analysis.events.length} {analysis.events.length === 1 ? 'reflection' : 'reflections'}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* SECTION: ONE SIGNAL ONLY BANNER (Honest sparse state) */}
      {/* ===================================================================== */}
      {analysis.emptyStateReason === 'ONE_SIGNAL_ONLY' && (
        <Card variant="highlight" className="p-6 border-2 border-sahaya-300 flex flex-col gap-2">
          <div className="flex items-center gap-2 text-sahaya-800 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Beginning of Your Timeline</span>
          </div>
          <h2 className="text-xl font-bold text-stone-900">
            This is the beginning of your timeline.
          </h2>
          <p className="text-base text-stone-700 leading-relaxed">
            SAHAYA will be able to notice patterns when you choose to share changes over time. Your first reflection is documented below.
          </p>
        </Card>
      )}

      {/* ===================================================================== */}
      {/* SECTION: WHAT SAHAYA HAS NOTICED (Pattern Summary Cards) */}
      {/* ===================================================================== */}
      {analysis.hasSufficientDataForPatterns && analysis.patterns.length > 0 && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <Eye className="w-5 h-5 text-sahaya-700" />
            <h2 className="text-2xl font-bold text-stone-900">What SAHAYA Has Noticed</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {analysis.patterns.map((pat) => (
              <Card
                key={pat.id}
                variant="highlight"
                className="p-5 border-2 border-warmth-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="teal" className="text-xs">
                      {pat.title}
                    </Badge>
                    <span className="text-xs font-bold text-stone-500">
                      {pat.conversationCount} {pat.conversationCount === 1 ? 'conversation' : 'conversations'}
                    </span>
                  </div>

                  <h3 className="text-xl font-extrabold text-stone-900 mb-1">
                    {pat.activityName}
                  </h3>
                  <p className="text-sm text-stone-700 leading-relaxed mb-3">
                    {pat.evidenceDescription}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-200/80 flex items-center justify-between text-xs text-stone-500 font-medium">
                  <span>{pat.dateRangeText}</span>
                  <Link
                    href={`/actions?signal=${encodeURIComponent(pat.activityName)}`}
                    className="text-sahaya-800 font-bold hover:underline flex items-center gap-1"
                  >
                    Explore next steps <ArrowRight className="w-3 h-3" />
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* ===================================================================== */}
      {/* SECTION: YOUR ACTIVITY TIMELINE */}
      {/* ===================================================================== */}
      <section className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-sahaya-700" />
            <h2 className="text-2xl font-bold text-stone-900">Your Activity Timeline</h2>
          </div>
        </div>

        <div className="flex flex-col gap-8">
          {groupedEvents.map((group) => (
            <div key={group.monthYear} className="flex flex-col gap-4">
              {/* Month Header Banner */}
              <div className="flex items-center gap-3">
                <span className="text-lg font-extrabold text-stone-800">
                  {group.monthYear}
                </span>
                <div className="h-px bg-stone-200 flex-1" />
              </div>

              {/* Chronological Event Cards */}
              <div className="relative pl-4 sm:pl-8 border-l-2 border-warmth-300 flex flex-col gap-6 ml-1.5 sm:ml-4">
                {group.events.map((evt) => (
                  <div key={evt.id} className="relative">
                    {/* Timeline Pin Dot */}
                    <div className="absolute -left-[23px] sm:-left-[39px] top-6 w-4 h-4 sm:w-5 sm:h-5 rounded-full bg-sahaya-700 border-2 sm:border-4 border-warmth-50 shadow-sm" />

                    <Card variant="default" className="p-6 border border-stone-200/90 shadow-sm flex flex-col gap-4">
                      {/* 1. DATE */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-500">
                          <Clock className="w-4 h-4 text-sahaya-600" />
                          <span>{formatDate(evt.occurredAt)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="teal">{evt.activityName}</Badge>
                          {evt.eventType === 'ACTIVITY_RESUMED' && (
                            <Badge variant="warm">Resumed</Badge>
                          )}
                          {evt.eventType === 'CHANGE_CONTINUES' && (
                            <Badge variant="stone">Continuing</Badge>
                          )}
                        </div>
                      </div>

                      {/* 2. WHAT YOU REPORTED */}
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                          <HeartHandshake className="w-4 h-4 text-stone-600" />
                          What You Reported
                        </span>
                        <div className="p-4 rounded-2xl bg-warmth-50/80 border border-warmth-200/80">
                          <p className="text-base text-stone-800 font-medium leading-relaxed italic">
                            &ldquo;{evt.whatYouReported}&rdquo;
                          </p>
                        </div>
                      </div>

                      {/* 3. WHAT CHANGED */}
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-stone-500 flex items-center gap-1.5">
                          <RotateCcw className="w-4 h-4 text-stone-600" />
                          What Changed
                        </span>
                        <p className="text-base font-bold text-stone-900">
                          {evt.whatChanged}
                        </p>
                      </div>

                      {/* 4. WHAT SAHAYA NOTICED (Only shown when supported by real evidence) */}
                      {evt.whatSahayaNoticed && (
                        <div className="pt-3 border-t border-stone-100 flex flex-col gap-1">
                          <span className="text-xs font-bold uppercase tracking-wider text-sahaya-800 flex items-center gap-1.5">
                            <Eye className="w-4 h-4 text-sahaya-700" />
                            What SAHAYA Noticed
                          </span>
                          <p className="text-sm text-stone-700 leading-relaxed">
                            {evt.whatSahayaNoticed}
                          </p>
                        </div>
                      )}

                      {/* Card Action */}
                      <div className="pt-2 flex items-center justify-end">
                        <Link
                          href={`/insights?signal=${encodeURIComponent(evt.sourceSignalId)}`}
                          className="text-xs font-bold text-sahaya-700 hover:underline flex items-center gap-1"
                        >
                          View Life Change Map <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </Card>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION: WHAT HAS CHANGED OVER TIME (Factual Metrics) */}
      {/* ===================================================================== */}
      {analysis.factualSummaries.summaryPhrases.length > 0 && (
        <section className="p-6 rounded-3xl bg-warmth-100/60 border border-warmth-200">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-sahaya-700" />
            <h3 className="text-lg font-bold text-stone-900">What Has Changed Over Time</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div className="p-4 rounded-2xl bg-white border border-warmth-300">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                Conversations
              </span>
              <span className="text-2xl font-extrabold text-stone-900">
                {analysis.factualSummaries.conversationsCount}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-warmth-300">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                Activities Discussed
              </span>
              <span className="text-2xl font-extrabold text-stone-900">
                {analysis.factualSummaries.uniqueActivitiesCount}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-white border border-warmth-300">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500 block">
                Tracking History
              </span>
              <span className="text-2xl font-extrabold text-stone-900">
                {analysis.factualSummaries.daysSinceFirstSignal !== null
                  ? `${analysis.factualSummaries.daysSinceFirstSignal}d`
                  : 'Today'}
              </span>
            </div>
          </div>

          <ul className="space-y-2">
            {analysis.factualSummaries.summaryPhrases.map((phrase, idx) => (
              <li key={idx} className="flex items-start gap-2 text-sm text-stone-700 font-medium">
                <CheckCircle2 className="w-4 h-4 text-sahaya-700 flex-shrink-0 mt-0.5" />
                <span>{phrase}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ===================================================================== */}
      {/* SECTION: WHAT THIS DOES NOT MEAN (Safety Guardrail) */}
      {/* ===================================================================== */}
      <section className="p-6 rounded-3xl bg-stone-100/80 border border-stone-200 flex items-start gap-3">
        <ShieldCheck className="w-6 h-6 text-stone-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-base font-bold text-stone-900 mb-1">
            What this does not mean
          </h4>
          <p className="text-sm text-stone-600 leading-relaxed">
            These observations are based on what you&apos;ve shared with SAHAYA. They are not medical diagnoses, disease predictions, or clinical assessments.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function TimelinePage() {
  return (
    <AuthGuard>
      <TimelineContent />
    </AuthGuard>
  );
}
