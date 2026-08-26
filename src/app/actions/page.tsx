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
  Compass,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  ListChecks,
  Bookmark,
  Play,
  Trash2,
  ShieldCheck,
  Eye,
  Plus,
  HelpCircle,
  Clock,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  ActionRecommendation,
  UserActionPlanItem,
  ActionPlanStatus,
  ActionCategory,
} from '@/types';

function getCategoryLabel(cat: ActionCategory): string {
  switch (cat) {
    case 'ACCESSIBILITY':
      return 'Accessibility';
    case 'ENVIRONMENT':
      return 'Environment';
    case 'ROUTINE':
      return 'Everyday Routine';
    case 'SOCIAL_SUPPORT':
      return 'Social Support';
    case 'COMMUNICATION':
      return 'Communication';
    case 'INFORMATION_ACCESS':
      return 'Information';
    case 'SELF_ADVOCACY':
      return 'Self Advocacy';
    case 'ACTIVITY_ADAPTATION':
      return 'Activity Adaptation';
    case 'PROFESSIONAL_DISCUSSION':
      return 'Professional Discussion';
    default:
      return 'Next Step';
  }
}

function ActionsContent() {
  const searchParams = useSearchParams();
  const requestedSignalId = searchParams?.get('signal');

  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<ActionRecommendation[]>([]);
  const [actionPlan, setActionPlan] = useState<UserActionPlanItem[]>([]);
  const [emptyReason, setEmptyReason] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [planFilter, setPlanFilter] = useState<'ALL' | 'SAVED' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [actionInProgress, setActionInProgress] = useState<string | null>(null);

  const loadData = React.useCallback(async () => {
    if (user) {
      try {
        const data = await apiClient.getActionNavigator(requestedSignalId || undefined);
        setRecommendations(data.recommendations);
        setActionPlan(data.actionPlan);
        setEmptyReason(data.emptyReason);
      } catch (err) {
        console.error('[ActionsPage] Error loading data:', err);
      } finally {
        setIsLoading(false);
      }
    }
  }, [user, requestedSignalId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveRecommendation = async (rec: ActionRecommendation, targetStatus: ActionPlanStatus = 'SAVED') => {
    setActionInProgress(rec.actionKey);
    try {
      await apiClient.saveAction({
        actionKey: rec.actionKey,
        title: rec.title,
        category: rec.category,
        priority: rec.priority,
        status: targetStatus,
        reason: rec.reason,
        suggestedSteps: rec.suggestedSteps,
        activityName: rec.activityName,
        sourceSignalId: rec.sourceSignalId,
      });
      await loadData();
    } catch (err) {
      console.error('[ActionsPage] Error saving action:', err);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDismissRecommendation = async (rec: ActionRecommendation) => {
    setActionInProgress(rec.actionKey);
    try {
      await apiClient.saveAction({
        actionKey: rec.actionKey,
        title: rec.title,
        category: rec.category,
        priority: rec.priority,
        status: 'DISMISSED',
        reason: rec.reason,
        suggestedSteps: rec.suggestedSteps,
        activityName: rec.activityName,
        sourceSignalId: rec.sourceSignalId,
      });
      await loadData();
    } catch (err) {
      console.error('[ActionsPage] Error dismissing action:', err);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: ActionPlanStatus) => {
    setActionInProgress(id);
    try {
      await apiClient.updateActionStatus(id, newStatus);
      await loadData();
    } catch (err) {
      console.error('[ActionsPage] Error updating status:', err);
    } finally {
      setActionInProgress(null);
    }
  };

  const handleDeleteItem = async (id: string) => {
    setActionInProgress(id);
    try {
      await apiClient.deleteAction(id);
      await loadData();
    } catch (err) {
      console.error('[ActionsPage] Error deleting action item:', err);
    } finally {
      setActionInProgress(null);
    }
  };

  if (isLoading) {
    return <LoadingState message="Loading your personalized next steps..." />;
  }

  // Case 1: No signals in user's profile
  if (emptyReason === 'NO_SIGNALS') {
    return (
      <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
                Your Next Steps
              </h1>
              <Badge variant="warm">Action Navigator</Badge>
            </div>
            <p className="text-base text-stone-600 mt-1">
              Small steps can help you explore ways to continue the activities that matter to you.
            </p>
          </div>
        </div>

        <EmptyState
          icon={<Compass className="w-8 h-8" />}
          title="You haven't shared a change with SAHAYA yet."
          description="Have a check-in conversation about an activity you used to do that has become harder. Once explored, SAHAYA will recommend practical, personalized next steps."
          actionLabel="Tell SAHAYA about a change"
          onAction={() => {
            if (typeof window !== 'undefined') window.location.href = '/conversation';
          }}
        />
      </div>
    );
  }

  const filteredPlanItems = actionPlan.filter((item) => {
    if (planFilter === 'ALL') return true;
    return item.status === planFilter;
  });

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 py-2">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl sm:text-4xl font-extrabold text-stone-900">
              Your Next Steps
            </h1>
            <Badge variant="warm">Action Navigator</Badge>
          </div>
          <p className="text-base text-stone-600 mt-1">
            Small steps can help you explore ways to continue the activities that matter to you.
          </p>
        </div>

        <Link href="/conversation">
          <Button variant="outline" size="default" leftIcon={<Plus className="w-4 h-4" />}>
            Reflect on Another Activity
          </Button>
        </Link>
      </div>

      {/* ===================================================================== */}
      {/* SECTION 1: RECOMMENDED TO EXPLORE */}
      {/* ===================================================================== */}
      <section className="flex flex-col gap-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-sahaya-700" />
            <h2 className="text-2xl font-bold text-stone-900">Recommended to Explore</h2>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            {recommendations.length} {recommendations.length === 1 ? 'option' : 'options'} available
          </span>
        </div>

        {recommendations.length === 0 ? (
          <Card variant="subtle" className="p-8 text-center flex flex-col items-center gap-3">
            <CheckCircle2 className="w-10 h-10 text-sahaya-700" />
            <h3 className="text-lg font-bold text-stone-800">
              All available recommendations have been organized into your plan.
            </h3>
            <p className="text-sm text-stone-600 max-w-md">
              Review your saved next steps below or share another reflection if new routines feel challenging.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5">
            {recommendations.map((rec) => (
              <Card
                key={`${rec.actionKey}_${rec.sourceSignalId}`}
                variant={rec.priority === 'HIGH' ? 'highlight' : 'default'}
                className="p-6 sm:p-7 border-2 border-stone-200 shadow-sm flex flex-col gap-4"
              >
                {/* Header & Badges */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-100">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="teal">{getCategoryLabel(rec.category)}</Badge>
                    <Badge variant={rec.priority === 'HIGH' ? 'warm' : 'stone'}>
                      {rec.priorityLabel}
                    </Badge>
                    {rec.activityName && (
                      <span className="text-xs font-bold text-stone-600">
                        Activity: {rec.activityName}
                      </span>
                    )}
                  </div>

                  {rec.isSaved && (
                    <span className="text-xs font-bold text-sahaya-800 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4 text-sahaya-700" />
                      In Your Action Plan ({rec.savedStatus})
                    </span>
                  )}
                </div>

                {/* Title */}
                <h3 className="text-2xl font-extrabold text-stone-900">
                  {rec.title}
                </h3>

                {/* Why SAHAYA is showing this */}
                <div className="p-4 rounded-2xl bg-warmth-50/80 border border-warmth-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-sahaya-800 flex items-center gap-1.5 mb-1">
                    <Eye className="w-4 h-4" />
                    Why SAHAYA is showing this
                  </span>
                  <p className="text-sm sm:text-base text-stone-700 leading-relaxed">
                    {rec.reason}
                  </p>
                </div>

                {/* Practical Steps to Explore */}
                {rec.suggestedSteps && rec.suggestedSteps.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      What you could explore:
                    </span>
                    <ul className="space-y-2">
                      {rec.suggestedSteps.map((step, sIdx) => (
                        <li
                          key={sIdx}
                          className="flex items-start gap-2.5 text-sm sm:text-base text-stone-800"
                        >
                          <div className="w-5 h-5 rounded-full bg-sahaya-100 text-sahaya-800 flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5">
                            {sIdx + 1}
                          </div>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                    {!rec.isSaved ? (
                      <>
                        <Button
                          variant="primary"
                          size="default"
                          leftIcon={<Bookmark className="w-4 h-4" />}
                          disabled={actionInProgress === rec.actionKey}
                          onClick={() => handleSaveRecommendation(rec, 'SAVED')}
                          className="w-full sm:w-auto"
                        >
                          Save as my next step
                        </Button>
                        <Button
                          variant="secondary"
                          size="default"
                          leftIcon={<Play className="w-4 h-4" />}
                          disabled={actionInProgress === rec.actionKey}
                          onClick={() => handleSaveRecommendation(rec, 'IN_PROGRESS')}
                          className="w-full sm:w-auto"
                        >
                          Start this step now
                        </Button>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-stone-500 py-1">
                        Saved in My Action Plan
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={actionInProgress === rec.actionKey}
                    onClick={() => handleDismissRecommendation(rec)}
                    className="text-xs font-semibold text-stone-400 hover:text-stone-600 hover:underline flex items-center justify-center sm:justify-start gap-1 py-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Not useful for me
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* SECTION 2: MY ACTION PLAN */}
      {/* ===================================================================== */}
      <section className="flex flex-col gap-5 pt-4 border-t border-stone-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ListChecks className="w-6 h-6 text-sahaya-700" />
            <h2 className="text-2xl font-bold text-stone-900">My Action Plan</h2>
          </div>

          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 bg-stone-100 p-1 rounded-2xl">
            {(['ALL', 'SAVED', 'IN_PROGRESS', 'COMPLETED'] as const).map((filterVal) => (
              <button
                key={filterVal}
                type="button"
                onClick={() => setPlanFilter(filterVal)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  planFilter === filterVal
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {filterVal === 'ALL'
                  ? 'All'
                  : filterVal === 'SAVED'
                  ? 'Saved'
                  : filterVal === 'IN_PROGRESS'
                  ? 'In Progress'
                  : 'Completed'}
              </button>
            ))}
          </div>
        </div>

        {filteredPlanItems.length === 0 ? (
          <Card variant="subtle" className="p-8 text-center flex flex-col items-center gap-3">
            <Bookmark className="w-8 h-8 text-stone-400" />
            <h3 className="text-lg font-bold text-stone-800">
              You haven&apos;t saved any next steps yet.
            </h3>
            <p className="text-sm text-stone-600 max-w-md">
              Choose practical options from the recommendations above and click &ldquo;Save as my next step&rdquo; to build your personal plan.
            </p>
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredPlanItems.map((item) => (
              <Card
                key={item.id}
                variant="default"
                className={`p-6 border ${
                  item.status === 'COMPLETED'
                    ? 'bg-stone-50/70 border-stone-200 opacity-90'
                    : item.status === 'IN_PROGRESS'
                    ? 'bg-sahaya-50/50 border-sahaya-300'
                    : 'bg-white border-stone-200'
                } flex flex-col gap-3`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={
                        item.status === 'COMPLETED'
                          ? 'teal'
                          : item.status === 'IN_PROGRESS'
                          ? 'warm'
                          : 'stone'
                      }
                    >
                      {item.status === 'IN_PROGRESS'
                        ? 'In Progress'
                        : item.status === 'COMPLETED'
                        ? 'Completed'
                        : 'Saved'}
                    </Badge>
                    <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
                      {getCategoryLabel(item.category)}
                    </span>
                    {item.activityName && (
                      <span className="text-xs font-semibold text-stone-600">
                        • {item.activityName}
                      </span>
                    )}
                  </div>

                  <span className="text-xs text-stone-400">
                    Saved on {new Date(item.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                </div>

                <h3
                  className={`text-xl font-bold ${
                    item.status === 'COMPLETED' ? 'text-stone-600 line-through' : 'text-stone-900'
                  }`}
                >
                  {item.title}
                </h3>

                <p className="text-sm text-stone-700">{item.reason}</p>

                {item.suggestedSteps && item.suggestedSteps.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-white/80 border border-stone-200/80 my-1">
                    <ul className="space-y-1.5">
                      {item.suggestedSteps.map((st, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-stone-700">
                          <CheckCircle2 className="w-4 h-4 text-sahaya-700 flex-shrink-0 mt-0.5" />
                          <span>{st}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Status Toggles & Actions */}
                <div className="pt-3 border-t border-stone-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.status !== 'IN_PROGRESS' && item.status !== 'COMPLETED' && (
                      <Button
                        variant="secondary"
                        size="default"
                        leftIcon={<Play className="w-3.5 h-3.5" />}
                        disabled={actionInProgress === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'IN_PROGRESS')}
                      >
                        Start Step
                      </Button>
                    )}

                    {item.status !== 'COMPLETED' && (
                      <Button
                        variant="primary"
                        size="default"
                        leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                        disabled={actionInProgress === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'COMPLETED')}
                      >
                        Mark as Complete
                      </Button>
                    )}

                    {item.status === 'COMPLETED' && (
                      <Button
                        variant="outline"
                        size="default"
                        disabled={actionInProgress === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'SAVED')}
                      >
                        Re-open Step
                      </Button>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={actionInProgress === item.id}
                    onClick={() => handleDeleteItem(item.id)}
                    className="text-xs font-semibold text-stone-400 hover:text-red-600 flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove from Plan
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* SECTION 3: SAFETY GUARDRAIL DISCLAIMER */}
      {/* ===================================================================== */}
      <section className="p-6 rounded-3xl bg-stone-100/80 border border-stone-200 flex items-start gap-3">
        <ShieldCheck className="w-6 h-6 text-stone-600 flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-base font-bold text-stone-900 mb-1">
            Important Information About Action Options
          </h4>
          <p className="text-sm text-stone-600 leading-relaxed">
            These suggestions are practical ideas to help you navigate everyday activities based on what you have chosen to share with SAHAYA. They do not constitute medical advice, prescriptions, or clinical treatment plans. If you have health concerns, always consult with a qualified healthcare professional.
          </p>
        </div>
      </section>
    </div>
  );
}

export default function ActionsPage() {
  return (
    <AuthGuard>
      <Suspense fallback={<LoadingState message="Loading your action navigator..." />}>
        <ActionsContent />
      </Suspense>
    </AuthGuard>
  );
}
