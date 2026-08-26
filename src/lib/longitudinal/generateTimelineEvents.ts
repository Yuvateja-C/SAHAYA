import { LifeChangeSignal, ChangeType } from '@/types';
import { TimelineEvent, LongitudinalEventType } from './types';
import { normalizeActivityName, getActivityCanonicalKey, isSameActivity } from './normalizeActivity';
import { getHumanChangeTypeLabel } from '@/lib/impact-engine';

/**
 * ============================================================================
 * SAHAYA - Timeline Event Generation Engine
 * ============================================================================
 * Deterministically maps raw PostgreSQL LifeChangeSignals into structured,
 * explainable Timeline Events, strictly maintaining separation between:
 *  1. DATE
 *  2. WHAT YOU REPORTED
 *  3. WHAT CHANGED
 *  4. WHAT SAHAYA NOTICED (only when supported by real evidence)
 */

interface DeduplicatedSignal {
  signal: LifeChangeSignal;
  canonicalKey: string;
  normalizedName: string;
  timestamp: number;
}

/**
 * Checks if a difficulty or statement explicitly indicates resuming or improvement
 */
function isExplicitResumptionOrImprovement(signal: LifeChangeSignal): {
  isResumed: boolean;
  isImproved: boolean;
} {
  const diff = (signal.reportedDifficulty || '').toLowerCase();
  const summary = (signal.safeSummary || '').toLowerCase();
  const combined = `${diff} ${summary}`;

  const resumptionKeywords = [
    'resumed',
    'started again',
    'returned to',
    'doing it again',
    'back to doing',
    'able to go again',
    'restarted',
  ];

  const improvementKeywords = [
    'easier now',
    'much easier',
    'feeling better',
    'improvement',
    'improved',
    'less difficulty',
    'getting easier',
    'no longer difficult',
  ];

  const isResumed = resumptionKeywords.some((kw) => combined.includes(kw));
  const isImproved = improvementKeywords.some((kw) => combined.includes(kw));

  return { isResumed, isImproved };
}

/**
 * Generates deterministic Timeline Events from historical LifeChangeSignals
 */
export function generateTimelineEvents(
  signals: LifeChangeSignal[],
  expectedUserId?: string
): TimelineEvent[] {
  if (!signals || signals.length === 0) return [];

  // 1. Strict User Isolation Filtering
  const userSignals = expectedUserId
    ? signals.filter((s) => s.userId === expectedUserId)
    : signals;

  if (userSignals.length === 0) return [];

  // 2. Deduplicate duplicate signals (same ID or same session + activity + exact time)
  const seenSignalKeys = new Set<string>();
  const validSignals: LifeChangeSignal[] = [];

  for (const s of userSignals) {
    if (!s || !s.activity || !s.activity.name) continue;
    const signalKey = s.id || `${s.sourceSessionId}_${normalizeActivityName(s.activity.name)}_${s.createdAt}`;
    if (!seenSignalKeys.has(signalKey)) {
      seenSignalKeys.add(signalKey);
      validSignals.push(s);
    }
  }

  // 3. Sort chronologically (oldest to newest) for longitudinal tracking
  const sortedSignals = [...validSignals].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  const prepared: DeduplicatedSignal[] = sortedSignals.map((s) => ({
    signal: s,
    canonicalKey: getActivityCanonicalKey(s.activity.name),
    normalizedName: normalizeActivityName(s.activity.name),
    timestamp: new Date(s.createdAt).getTime(),
  }));

  const events: TimelineEvent[] = [];

  // 4. Iterate and derive longitudinal status for each event
  for (let i = 0; i < prepared.length; i++) {
    const current = prepared[i];
    const s = current.signal;
    const prior = prepared.slice(0, i);

    // Prior signals matching this exact activity
    const priorSameActivity = prior.filter((p) =>
      isSameActivity(p.signal.activity.name, s.activity.name)
    );

    // Unique prior conversation sessions for this activity
    const uniquePriorSessions = new Set(priorSameActivity.map((p) => p.signal.sourceSessionId));
    // Add current session
    const totalSessionsForActivity = new Set([
      ...Array.from(uniquePriorSessions),
      s.sourceSessionId,
    ]).size;

    // Prior signals with distinct activities that share barriers or difficulties
    const currentBarriers = new Set(
      Array.isArray(s.possibleBarrierCategories) ? s.possibleBarrierCategories : []
    );
    const priorOtherActivities = prior.filter(
      (p) => !isSameActivity(p.signal.activity.name, s.activity.name)
    );
    const sharesBarrierWithPriorOther = priorOtherActivities.some((p) => {
      const pBarriers = Array.isArray(p.signal.possibleBarrierCategories)
        ? p.signal.possibleBarrierCategories
        : [];
      return pBarriers.some((b) => currentBarriers.has(b));
    });

    const { isResumed, isImproved } = isExplicitResumptionOrImprovement(s);

    let eventType: LongitudinalEventType = 'NEW_CHANGE';
    let whatSahayaNoticed: string | null = null;
    let evidenceSummary = 'First recorded observation for this activity.';

    const previousWasStopped = priorSameActivity.some(
      (p) => p.signal.activity.changeType === 'stopped'
    );

    if (previousWasStopped && isResumed) {
      // Pattern 6: Activity Resumed
      eventType = 'ACTIVITY_RESUMED';
      whatSahayaNoticed =
        'You previously reported having stopped this activity, and have now shared that you have started doing it again.';
      evidenceSummary = `Reported resumed after being previously stopped in earlier updates.`;
    } else if (isImproved) {
      // Pattern 5: Explicit Improvement
      eventType = 'IMPROVEMENT';
      whatSahayaNoticed =
        'You shared that this activity has become easier or that the difficulty has reduced.';
      evidenceSummary = `Explicit improvement indicated compared to previous updates.`;
    } else if (priorSameActivity.length > 0) {
      // Check if difficulty is repeating or continuing across sessions
      const hasPriorDifficulty = priorSameActivity.some(
        (p) => p.signal.reportedDifficulty && p.signal.reportedDifficulty.trim().length > 0
      );

      if (totalSessionsForActivity > 1) {
        if (hasPriorDifficulty && s.reportedDifficulty) {
          // Pattern 3: Continuing change
          eventType = 'CHANGE_CONTINUES';
          whatSahayaNoticed = `The difficulty you described previously has appeared again across ${totalSessionsForActivity} separate conversations.`;
          evidenceSummary = `Mentioned across ${totalSessionsForActivity} separate conversations.`;
        } else {
          // Pattern 2: Repeated change
          eventType = 'CHANGE_REPEATED';
          whatSahayaNoticed = `You have mentioned changes with this activity across ${totalSessionsForActivity} separate conversations.`;
          evidenceSummary = `Mentioned in ${totalSessionsForActivity} conversations.`;
        }
      } else {
        // Multiple signals within the same session
        eventType = 'CHANGE_CONTINUES';
        whatSahayaNoticed = `You provided additional details about this activity in this conversation.`;
        evidenceSummary = `Recorded in current conversation.`;
      }
    } else if (sharesBarrierWithPriorOther && priorOtherActivities.length > 0) {
      // Pattern 4: More activities affected by shared difficulty/barrier
      eventType = 'MULTIPLE_ACTIVITIES_AFFECTED';
      const otherNames = Array.from(
        new Set(priorOtherActivities.map((p) => p.signal.activity.name))
      );
      whatSahayaNoticed = `The difficulty you described is connected with more than one activity that matters to you (${otherNames.slice(0, 2).join(', ')}).`;
      evidenceSummary = `Shares everyday barriers with other activities you have discussed.`;
    } else {
      // Pattern 1: New change
      eventType = 'NEW_CHANGE';
      whatSahayaNoticed = null; // No longitudinal pattern yet for single first occurrence
      evidenceSummary = 'First conversation discussing this activity.';
    }

    // Compose "What You Reported"
    const whatYouReported =
      s.reportedDifficulty && s.reportedDifficulty.trim().length > 0
        ? s.reportedDifficulty.trim()
        : s.safeSummary || `You reflected on ${s.activity.name}.`;

    // Compose "What Changed"
    const whatChanged = getHumanChangeTypeLabel(s.activity.changeType);

    events.push({
      id: `evt-${s.id}`,
      sourceSignalId: s.id,
      eventType,
      activityName: s.activity.name,
      normalizedActivity: current.normalizedName,
      occurredAt: s.createdAt,
      reportedDifficulty: s.reportedDifficulty || null,
      whatYouReported,
      whatChanged,
      whatSahayaNoticed,
      evidenceSummary,
      conversationSessionId: s.sourceSessionId,
      barrierCategories: Array.isArray(s.possibleBarrierCategories)
        ? (s.possibleBarrierCategories as string[])
        : [],
      impactAreas: Array.isArray(s.impactAreas) ? (s.impactAreas as string[]) : [],
      rawSignal: s,
    });
  }

  // Return sorted descending (newest first for UI display)
  return events.reverse();
}
