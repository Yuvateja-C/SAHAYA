'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { apiClient } from '@/services/api-client';
import { AuthGuard } from '@/components/auth/AuthGuard';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, LoadingState } from '@/components/ui/EmptyState';
import {
  calculateLifeChangeImpact,
  getHumanChangeTypeLabel,
  getHumanImpactAreaLabel,
  getHumanBarrierCategoryDescription,
  getSafeSupportPathways,
} from '@/lib/impact-engine';
import { getSignalLongitudinalContext, SignalLongitudinalContext } from '@/lib/longitudinal';
import {
  Compass,
  Plus,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  HeartHandshake,
  Lightbulb,
  Layers,
  MapPin,
  HelpCircle,
  AlertCircle,
  Clock,
  ChevronRight,
  Eye,
  History,
} from 'lucide-react';
import { ValuedActivity, LifeChangeSignal } from '@/types';

function InsightsContent() {
  const searchParams = useSearchParams();
  const requestedSignalId = searchParams?.get('signal');

  const { user } = useAuth();
  const [signals, setSignals] = useState<LifeChangeSignal[]>([]);
  const [activities, setActivities] = useState<ValuedActivity[]>([]);
  const [selectedSignal, setSelectedSignal] = useState<LifeChangeSignal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function loadData() {
      if (user) {
        try {
          const [loadedSignals, loadedActivities] = await Promise.all([
            apiClient.getSignals(),
            apiClient.getActivities(),
          ]);

          setSignals(loadedSignals);
          setActivities(loadedActivities);

          if (loadedSignals.length > 0) {
            if (requestedSignalId) {
              const matched = loadedSignals.find((s) => s.id === requestedSignalId);
              if (matched) {
                setSelectedSignal(matched);
                setNotFound(false);
              } else {
                setNotFound(true);
              }
            } else {
              setSelectedSignal(loadedSignals[0]);
              setNotFound(false);
            }
          }
        } catch (err) {
          console.error('[InsightsPage] Error loading data:', err);
        } finally {
          setIsLoading(false);
        }
      }
    }

    loadData();
  }, [user, requestedSignalId]);

  if (isLoading) {
    return <LoadingState message="Loading your Life Change Map..." />;
  }

  // Case 1: Honest empty state when no completed signal exists
  if (signals.length === 0) {
    return (
      <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
        <div className="flex items-center gap-3 pb-4 border-b border-stone-200">
          <div className="w-12 h-12 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center shadow-sm">
            <Compass className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-stone-900">Your Life Change Map</h1>
            <p className="text-sm text-stone-600">
              A clear, explainable view of how changes connect to your everyday life.
            </p>
          </div>
        </div>

        <EmptyState
          icon={<Compass className="w-8 h-8" />}
          title="You haven't explored a life change yet."
          description="Have a calm conversation with SAHAYA about an everyday activity you used to do that has become harder or that you don't do anymore."
          actionLabel="Tell SAHAYA about a change"
          onAction={() => {
            if (typeof window !== 'undefined') window.location.href = '/conversation';
          }}
        />
      </div>
    );
  }

  // Case 2: Requested signal ID was not found, deleted, or unauthorized
  if (notFound || !selectedSignal) {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <Card variant="default" className="p-8 text-center flex flex-col items-center gap-4">
          <AlertCircle className="w-12 h-12 text-amber-600" />
          <h2 className="text-2xl font-bold text-stone-900">Life Change Record Not Found</h2>
          <p className="text-base text-stone-600 max-w-md">
            The requested life change reflection could not be found or you do not have permission to view it.
          </p>
          <Button
            variant="primary"
            size="default"
            onClick={() => {
              setNotFound(false);
              setSelectedSignal(signals[0]);
            }}
          >
            View Most Recent Life Change
          </Button>
        </Card>
      </div>
    );
  }

  // Calculate Deterministic Impact Engine Results
  const impactResult = calculateLifeChangeImpact(selectedSignal, activities);
  const supportPathways = getSafeSupportPathways(selectedSignal);
  const longitudinalContext: SignalLongitudinalContext | null = selectedSignal
    ? getSignalLongitudinalContext(selectedSignal, signals)
    : null;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-sahaya-700 text-white flex items-center justify-center shadow-sm">
            <Compass className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-extrabold text-stone-900">Your Life Change Map</h1>
              <Badge variant="teal">Explainable Map</Badge>
            </div>
            <p className="text-sm text-stone-600 mt-0.5">
              Based on what you&apos;ve shared with SAHAYA, this is how the change may be affecting your everyday life.
            </p>
          </div>
        </div>

        <Link href="/conversation">
          <Button variant="primary" size="default" leftIcon={<Plus className="w-5 h-5" />}>
            Reflect on Another Activity
          </Button>
        </Link>
      </div>

      {/* Multiple Signals Selector Tabs (if user has > 1 recorded signal) */}
      {signals.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-stone-500 mr-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Reflections:
          </span>
          {signals.map((sig) => (
            <button
              type="button"
              key={sig.id}
              onClick={() => setSelectedSignal(sig)}
              className={`px-4 py-2.5 rounded-2xl text-sm font-semibold whitespace-nowrap transition-all border ${
                selectedSignal.id === sig.id
                  ? 'bg-sahaya-700 text-white border-sahaya-700 shadow-sm'
                  : 'bg-white text-stone-700 border-stone-200 hover:border-stone-300'
              }`}
            >
              {sig.activity.name}
            </button>
          ))}
        </div>
      )}

      {/* Main Life Change Journey */}
      <div className="flex flex-col gap-6">
        {/* ========================================================================= */}
        {/* SECTION 1: WHAT CHANGED */}
        {/* ========================================================================= */}
        <Card variant="highlight" className="p-6 sm:p-8 border-2 border-sahaya-300">
          <div className="flex items-center gap-2 text-sahaya-800 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-4 h-4" />
            <span>1. What Changed</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl font-extrabold text-stone-900 mb-1">
                {selectedSignal.activity.name}
              </h2>
              <p className="text-lg font-bold text-sahaya-700">
                {getHumanChangeTypeLabel(selectedSignal.activity.changeType)}
              </p>
            </div>

            <div className="text-xs text-stone-500 font-medium">
              Reflected on{' '}
              {new Date(selectedSignal.createdAt).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}
            </div>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 2: WHAT YOU TOLD SAHAYA */}
        {/* ========================================================================= */}
        <Card variant="default" className="p-6 sm:p-8 border border-stone-200">
          <div className="flex items-center gap-2 text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">
            <HeartHandshake className="w-4 h-4 text-stone-600" />
            <span>2. What You Told SAHAYA</span>
          </div>

          <div className="mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-stone-500 mb-2">
              What You Described
            </h3>
            {selectedSignal.reportedDifficulty ? (
              <div className="p-5 rounded-2xl bg-warmth-50 border border-warmth-200">
                <p className="text-lg text-stone-800 font-medium leading-relaxed italic">
                  &ldquo;{selectedSignal.reportedDifficulty}&rdquo;
                </p>
              </div>
            ) : (
              <p className="text-base text-stone-600 italic">
                You haven&apos;t identified what is making this activity difficult yet.
              </p>
            )}
          </div>

          {selectedSignal.safeSummary && (
            <div className="pt-4 border-t border-stone-100">
              <h3 className="text-sm font-bold uppercase tracking-wider text-sahaya-800 mb-1 flex items-center gap-1.5">
                <Eye className="w-4 h-4" />
                What SAHAYA Noticed
              </h3>
              <p className="text-base text-stone-700 leading-relaxed">
                {selectedSignal.safeSummary}
              </p>
            </div>
          )}
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 2B: OVER TIME (Longitudinal Context - Only when evidence exists) */}
        {/* ========================================================================= */}
        {longitudinalContext && (
          <Card variant="highlight" className="p-6 sm:p-8 border-2 border-sahaya-400 bg-sahaya-50/70">
            <div className="flex items-center gap-2 text-sahaya-800 text-xs font-bold uppercase tracking-wider mb-2">
              <History className="w-4 h-4" />
              <span>Over Time</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-stone-900 mb-1">
                  {longitudinalContext.isRepeated
                    ? `Mentioned across ${longitudinalContext.totalConversationsForActivity} separate conversations`
                    : `Connected across multiple routines`}
                </h3>
                <p className="text-base text-stone-700 leading-relaxed">
                  {longitudinalContext.evidencePhrase}
                </p>
              </div>

              <Link href="/timeline" className="flex-shrink-0">
                <Button
                  variant="primary"
                  size="default"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  View activity timeline
                </Button>
              </Link>
            </div>
          </Card>
        )}

        {/* ========================================================================= */}
        {/* SECTION 3: ACTIVITIES THAT MAY BE CONNECTED */}
        {/* ========================================================================= */}
        <Card variant="default" className="p-6 sm:p-8 border border-stone-200">
          <div className="flex items-center gap-2 text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">
            <Layers className="w-4 h-4 text-sahaya-700" />
            <span>3. Activities That May Be Connected</span>
          </div>

          <h3 className="text-xl font-bold text-stone-900 mb-2">
            Everyday Routines Sharing This Barrier
          </h3>
          <p className="text-sm text-stone-600 mb-4">
            When a difficulty arises, it often touches more than one activity that matters to you.
          </p>

          <div className="flex flex-col gap-3">
            {/* Primary Activity Card */}
            <div className="p-4 rounded-2xl bg-sahaya-50 border-2 border-sahaya-300 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-sahaya-700 text-white flex items-center justify-center font-bold text-sm">
                  1
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-sahaya-800 block">
                    Primary Activity
                  </span>
                  <span className="text-base font-extrabold text-stone-900">
                    {selectedSignal.activity.name}
                  </span>
                </div>
              </div>
              <Badge variant="teal">Focus</Badge>
            </div>

            {/* Related Activities Branches */}
            {selectedSignal.relatedActivities && selectedSignal.relatedActivities.length > 0 ? (
              <div className="flex flex-col gap-2 pl-4 sm:pl-6 border-l-2 border-dashed border-stone-300 ml-4 my-1">
                {selectedSignal.relatedActivities.map((rel, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-white border-2 border-warmth-200 shadow-sm flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <ChevronRight className="w-5 h-5 text-warmth-700 flex-shrink-0" />
                      <div>
                        <span className="text-xs font-bold uppercase tracking-wider text-warmth-800 block">
                          Connected Activity
                        </span>
                        <span className="text-base font-bold text-stone-900">{rel}</span>
                      </div>
                    </div>
                    <Badge variant="warm">Connected</Badge>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-stone-50 border border-stone-200 text-sm text-stone-600 italic">
                No other connected activities were identified from what you&apos;ve shared so far.
              </div>
            )}
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 4: AREAS OF LIFE AFFECTED */}
        {/* ========================================================================= */}
        <Card variant="default" className="p-6 sm:p-8 border border-stone-200">
          <div className="flex items-center gap-2 text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">
            <MapPin className="w-4 h-4 text-warmth-800" />
            <span>4. Areas of Life Affected</span>
          </div>

          <h3 className="text-xl font-bold text-stone-900 mb-2">Parts of Daily Life Touched</h3>
          <p className="text-sm text-stone-600 mb-4">
            Understanding how this change influences your routine helps you decide where to explore support.
          </p>

          {selectedSignal.impactAreas && selectedSignal.impactAreas.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {selectedSignal.impactAreas.map((area) => (
                <div
                  key={area}
                  className="p-4 rounded-2xl bg-warmth-50/70 border border-warmth-200 flex items-center gap-3"
                >
                  <CheckCircle2 className="w-5 h-5 text-sahaya-700 flex-shrink-0" />
                  <span className="text-base font-bold text-stone-800">
                    {getHumanImpactAreaLabel(area)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-500 italic p-3 bg-stone-50 rounded-xl">
              SAHAYA hasn&apos;t identified other areas of your life affected by this change yet.
            </p>
          )}
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 5: POSSIBLE BARRIERS */}
        {/* ========================================================================= */}
        <Card variant="default" className="p-6 sm:p-8 border border-stone-200">
          <div className="flex items-center gap-2 text-stone-500 text-xs font-bold uppercase tracking-wider mb-2">
            <HelpCircle className="w-4 h-4 text-sahaya-700" />
            <span>5. Possible Barriers</span>
          </div>

          <h3 className="text-xl font-bold text-stone-900 mb-1">
            Categories That May Be Connected
          </h3>
          <p className="text-sm text-stone-600 mb-4">
            Based on what you described, these may be relevant to the difficulty.
          </p>

          {selectedSignal.possibleBarrierCategories && selectedSignal.possibleBarrierCategories.length > 0 ? (
            <div className="flex flex-col gap-3">
              {selectedSignal.possibleBarrierCategories.map((cat) => {
                const desc = getHumanBarrierCategoryDescription(cat);
                return (
                  <div key={cat} className="p-4 rounded-2xl bg-stone-50 border border-stone-200">
                    <h4 className="text-base font-bold text-stone-900 mb-1">{desc.title}</h4>
                    <p className="text-sm text-stone-700 leading-relaxed">{desc.explanation}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-stone-500 italic p-3 bg-stone-50 rounded-xl">
              No general barrier categories were identified.
            </p>
          )}
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 6: LIFE CHANGE IMPACT & EXPLAINABILITY */}
        {/* ========================================================================= */}
        <Card
          variant={impactResult.level === 'HIGH' ? 'warm' : 'highlight'}
          className="p-6 sm:p-8 border-2 border-warmth-400 shadow-md"
        >
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-stone-600">
              <Sparkles className="w-4 h-4 text-warmth-800" />
              <span>6. Life Change Impact</span>
            </div>
            <Badge variant={impactResult.badgeVariant} className="text-sm px-3 py-1 font-bold">
              {impactResult.level}
            </Badge>
          </div>

          <h3 className="text-2xl font-extrabold text-stone-900 mb-2">
            Life Change Impact: {impactResult.level}
          </h3>
          <p className="text-base text-stone-700 mb-4 leading-relaxed">
            {impactResult.summaryDescription}
          </p>

          <div className="p-5 rounded-2xl bg-white border border-stone-200/80 mb-4">
            <h4 className="text-sm font-bold text-stone-900 uppercase tracking-wider mb-3">
              Why SAHAYA Showed This:
            </h4>
            <ul className="space-y-2.5">
              {impactResult.explanations.map((exp, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-base text-stone-800">
                  <CheckCircle2 className="w-5 h-5 text-sahaya-700 flex-shrink-0 mt-0.5" />
                  <span>{exp}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="p-4 rounded-2xl bg-warmth-100/70 border border-warmth-300/80 text-xs sm:text-sm text-stone-700 flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-sahaya-800 flex-shrink-0 mt-0.5" />
            <span>
              This reflects the effect of the changes you&apos;ve described on activities that matter to you.
              It is not a medical assessment.
            </span>
          </div>
        </Card>

        {/* ========================================================================= */}
        {/* SECTION 7: WHAT YOU MAY EXPLORE NEXT (Phase 6 Action Navigator) */}
        {/* ========================================================================= */}
        <Card variant="highlight" className="p-6 sm:p-8 border-2 border-sahaya-400 bg-warmth-50/80 shadow-sm">
          <div className="flex items-center justify-between gap-4 mb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sahaya-800">
              <Lightbulb className="w-4 h-4 text-sahaya-700" />
              <span>7. What You May Explore Next</span>
            </div>
            <Badge variant="warm">Action Navigator</Badge>
          </div>

          <h3 className="text-2xl font-extrabold text-stone-900 mb-2">
            Practical Next Steps to Explore
          </h3>
          <p className="text-base text-stone-700 mb-6 leading-relaxed">
            Small, manageable actions can help you adapt and continue participating in {selectedSignal.activity.name}.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            {supportPathways.map((pw) => (
              <div
                key={pw.id}
                className="p-5 rounded-2xl bg-white border border-warmth-300 flex flex-col justify-between"
              >
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-sahaya-800 block mb-1">
                    {pw.categoryTitle}
                  </span>
                  <h4 className="text-base font-bold text-stone-900 mb-2">{pw.title}</h4>
                  <p className="text-sm text-stone-700 leading-relaxed">{pw.description}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-warmth-300 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="text-sm font-semibold text-stone-700">
              Ready to explore specific options or build a personal next-step plan?
            </div>
            <Link
              href={`/actions?signal=${encodeURIComponent(selectedSignal.id)}`}
              className="w-full sm:w-auto flex-shrink-0"
            >
              <Button
                variant="primary"
                size="default"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="w-full sm:w-auto"
              >
                See all options for this activity
              </Button>
            </Link>
          </div>
        </Card>
      </div>

      {/* Footer Navigation */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-stone-200">
        <Link href="/timeline" className="w-full sm:w-auto">
          <Button variant="secondary" size="large" className="w-full sm:w-auto">
            View My Timeline
          </Button>
        </Link>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto">
          <Link href="/today" className="w-full sm:w-auto">
            <Button variant="outline" size="large" className="w-full sm:w-auto">
              Return to Today
            </Button>
          </Link>
          <Link href="/conversation" className="w-full sm:w-auto">
            <Button variant="primary" size="large" className="w-full sm:w-auto">
              New Reflection
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function InsightsPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<LoadingState message="Loading your Life Change Map..." />}>
        <InsightsContent />
      </Suspense>
    </AuthGuard>
  );
}
