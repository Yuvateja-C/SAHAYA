import {
  ActionRecommendation,
  LifeChangeSignal,
  ValuedActivity,
  UserActionPlanItem,
} from '@/types';
import { GenerateActionsResult } from './types';
import { ACTION_LIBRARY } from './actionLibrary';
import { generateActionExplanation } from './explainAction';
import { calculateActionPriority } from './prioritizeActions';
import { PatternSummary } from '@/lib/longitudinal';

/**
 * ============================================================================
 * SAHAYA - Action Generation Engine
 * ============================================================================
 * Generates personalized, deterministic action recommendations from real
 * authenticated user signals, baseline activities, and longitudinal patterns.
 */

export function generateActionRecommendations(
  signals: LifeChangeSignal[],
  userActivities: ValuedActivity[] = [],
  savedActionItems: UserActionPlanItem[] = [],
  options?: {
    signalId?: string;
    longitudinalPatterns?: PatternSummary[];
    userId?: string;
  }
): GenerateActionsResult {
  // 1. Check for empty signals
  if (!signals || signals.length === 0) {
    return {
      recommendations: [],
      hasActionableSignals: false,
      totalSignalsCount: 0,
      emptyReason: 'NO_SIGNALS',
    };
  }

  // Filter signals to owner if userId provided
  const userSignals = options?.userId
    ? signals.filter((s) => s.userId === options.userId)
    : signals;

  if (userSignals.length === 0) {
    return {
      recommendations: [],
      hasActionableSignals: false,
      totalSignalsCount: 0,
      emptyReason: 'NO_SIGNALS',
    };
  }

  // Filter by target signalId if requested
  const targetSignals = options?.signalId
    ? userSignals.filter((s) => s.id === options.signalId)
    : userSignals;

  if (targetSignals.length === 0) {
    return {
      recommendations: [],
      hasActionableSignals: false,
      totalSignalsCount: userSignals.length,
      emptyReason: 'NO_ACTIONABLE_BARRIERS',
    };
  }

  // Build maps of saved and dismissed action keys for this user
  const dismissedKeys = new Set(
    savedActionItems
      .filter((item) => item.status === 'DISMISSED')
      .map((item) => `${item.actionKey}_${item.sourceSignalId || ''}`)
  );

  const savedItemsMap = new Map<string, UserActionPlanItem>();
  savedActionItems
    .filter((item) => item.status !== 'DISMISSED')
    .forEach((item) => {
      const key = `${item.actionKey}_${item.sourceSignalId || ''}`;
      savedItemsMap.set(key, item);
      // Also map without signalId as fallback
      savedItemsMap.set(item.actionKey, item);
    });

  const patterns = options?.longitudinalPatterns || [];
  const candidateRecommendations: ActionRecommendation[] = [];
  const seenCandidateKeys = new Set<string>();

  // 2. Iterate through relevant signals
  for (const signal of targetSignals) {
    const barriers = Array.isArray(signal.possibleBarrierCategories)
      ? signal.possibleBarrierCategories
      : [];
    const impacts = Array.isArray(signal.impactAreas) ? signal.impactAreas : [];

    // If signal has no barriers and no impacts and no difficulty, skip fabricating
    if (
      barriers.length === 0 &&
      impacts.length === 0 &&
      (!signal.reportedDifficulty || signal.reportedDifficulty.trim().length === 0)
    ) {
      continue;
    }

    for (const template of ACTION_LIBRARY) {
      // Check if template matches signal's barriers or impacts
      const hasBarrierMatch = template.applicableBarriers.some((b) =>
        barriers.includes(b as any)
      );
      const hasImpactMatch = template.applicableImpacts.some((imp) =>
        impacts.includes(imp as any)
      );

      // Professional Discussion matches if any barrier exists or longitudinal pattern exists
      const isProfessionalDiscussion = template.category === 'PROFESSIONAL_DISCUSSION';
      const isApplicable =
        hasBarrierMatch ||
        hasImpactMatch ||
        (isProfessionalDiscussion && (barriers.length > 0 || patterns.length > 0));

      if (!isApplicable) continue;

      const dismissalLookupKey = `${template.actionKey}_${signal.id}`;
      // Respect user dismissal
      if (dismissedKeys.has(dismissalLookupKey) || dismissedKeys.has(`${template.actionKey}_`)) {
        continue;
      }

      const dedupeKey = `${template.actionKey}_${signal.id}`;
      if (seenCandidateKeys.has(dedupeKey)) continue;
      seenCandidateKeys.add(dedupeKey);

      const { priority, priorityLabel } = calculateActionPriority(
        template,
        signal,
        userActivities,
        patterns
      );

      const reason = generateActionExplanation(
        template,
        signal,
        userActivities,
        patterns
      );

      const savedMatch =
        savedItemsMap.get(dismissalLookupKey) || savedItemsMap.get(template.actionKey);

      candidateRecommendations.push({
        actionKey: template.actionKey,
        title: template.title,
        category: template.category,
        priority,
        priorityLabel,
        reason,
        suggestedSteps: [...template.defaultSteps],
        activityName: signal.activity.name,
        sourceSignalId: signal.id,
        isSaved: !!savedMatch,
        savedStatus: savedMatch ? (savedMatch.status as any) : undefined,
        savedItemId: savedMatch ? savedMatch.id : undefined,
      });
    }
  }

  // 3. Sort by priority (HIGH > MEDIUM > LOW) and ensure top relevance
  const priorityOrder: Record<string, number> = { HIGH: 3, MEDIUM: 2, LOW: 1 };
  candidateRecommendations.sort(
    (a, b) => (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0)
  );

  if (candidateRecommendations.length === 0) {
    const wasAllDismissed = dismissedKeys.size > 0;
    return {
      recommendations: [],
      hasActionableSignals: true,
      totalSignalsCount: userSignals.length,
      emptyReason: wasAllDismissed ? 'ALL_DISMISSED' : 'NO_ACTIONABLE_BARRIERS',
    };
  }

  return {
    recommendations: candidateRecommendations,
    hasActionableSignals: true,
    totalSignalsCount: userSignals.length,
    emptyReason: null,
  };
}
