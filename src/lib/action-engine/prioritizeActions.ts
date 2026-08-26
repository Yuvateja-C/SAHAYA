import { ActionPriority, LifeChangeSignal, ValuedActivity } from '@/types';
import { ActionTemplate } from './types';
import { normalizeActivityName } from '@/lib/longitudinal/normalizeActivity';
import { PatternSummary } from '@/lib/longitudinal';
import { calculateLifeChangeImpact } from '@/lib/impact-engine';

/**
 * ============================================================================
 * SAHAYA - Action Prioritization Engine
 * ============================================================================
 * Deterministically evaluates the priority (HIGH, MEDIUM, LOW) of a recommended
 * next step.
 *
 * NOTE: Priority reflects how useful this option is to explore based on what the
 * user reported and valued. It is strictly NOT a medical urgency score.
 */

export function calculateActionPriority(
  template: ActionTemplate,
  signal: LifeChangeSignal,
  userActivities: ValuedActivity[] = [],
  longitudinalPatterns: PatternSummary[] = []
): {
  priority: ActionPriority;
  priorityLabel: string;
} {
  const normalized = normalizeActivityName(signal.activity.name);

  // 1. Valued Activity Baseline Importance
  const matchedValued = userActivities.find(
    (a) => normalizeActivityName(a.name) === normalized
  );
  const isVeryImportant = matchedValued?.importance === 'very_important';
  const isImportant = matchedValued?.importance === 'important';

  // 2. Impact Engine Score & Level
  const impact = calculateLifeChangeImpact(signal, userActivities);
  const isHighImpact = impact.level === 'HIGH';
  const isModerateImpact = impact.level === 'MODERATE';

  // 3. Longitudinal Depth
  const matchingPattern = longitudinalPatterns.find(
    (p) => normalizeActivityName(p.activityName) === normalized
  );
  const isRepeatedOrContinuing = !!matchingPattern && matchingPattern.conversationCount >= 2;

  // 4. Explicit Needs / Concerns
  const hasSafetyConcern = impact.factors.hasSafetyConcern;
  const needsAssistance = impact.factors.needsAssistance;
  const hasSharedBarrier = impact.factors.hasSharedBarrier;

  // Specific priority logic for Professional Discussion
  if (template.category === 'PROFESSIONAL_DISCUSSION') {
    if (isRepeatedOrContinuing || hasSafetyConcern || isHighImpact) {
      return { priority: 'HIGH', priorityLabel: 'High Priority to Explore' };
    }
    if (isVeryImportant || isModerateImpact) {
      return { priority: 'MEDIUM', priorityLabel: 'Useful to Explore' };
    }
    return { priority: 'LOW', priorityLabel: 'Consider If Desired' };
  }

  // Priority logic for Practical Action Categories
  let priorityScore = 0;

  if (isVeryImportant) priorityScore += 3;
  else if (isImportant) priorityScore += 2;

  if (isHighImpact) priorityScore += 3;
  else if (isModerateImpact) priorityScore += 2;

  if (isRepeatedOrContinuing) priorityScore += 2;
  if (hasSafetyConcern) priorityScore += 2;
  if (needsAssistance) priorityScore += 2;
  if (hasSharedBarrier) priorityScore += 1;

  // Check direct barrier relevance
  const signalBarriers = Array.isArray(signal.possibleBarrierCategories)
    ? signal.possibleBarrierCategories
    : [];
  const barrierOverlap = template.applicableBarriers.filter((b) =>
    signalBarriers.includes(b as any)
  ).length;
  if (barrierOverlap > 0) priorityScore += 2;

  // Check direct impact area relevance
  const signalImpacts = Array.isArray(signal.impactAreas) ? signal.impactAreas : [];
  const impactOverlap = template.applicableImpacts.filter((imp) =>
    signalImpacts.includes(imp as any)
  ).length;
  if (impactOverlap > 0) priorityScore += 1;

  if (priorityScore >= 6) {
    return { priority: 'HIGH', priorityLabel: 'High Priority to Explore' };
  } else if (priorityScore >= 3) {
    return { priority: 'MEDIUM', priorityLabel: 'Useful to Explore' };
  } else {
    return { priority: 'LOW', priorityLabel: 'Consider If Desired' };
  }
}
