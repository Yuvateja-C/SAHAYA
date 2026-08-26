import { LifeChangeSignal } from '@/types';
import {
  LongitudinalAnalysisResult,
  TimelineEvent,
  PatternSummary,
  FactualTimelineSummary,
  TimeWindow,
  SignalLongitudinalContext,
} from './types';
import { generateTimelineEvents } from './generateTimelineEvents';
import { normalizeActivityName, isSameActivity } from './normalizeActivity';

export { generateTimelineEvents };

/**
 * ============================================================================
 * SAHAYA - Longitudinal Analysis Engine
 * ============================================================================
 * Deterministic analysis across authenticated historical signals.
 * Evaluates patterns, time windows, and evidence-backed factual summaries.
 */

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Calculates date cutoff based on selected TimeWindow
 */
function getCutoffDate(timeWindow: TimeWindow, referenceDate: Date): Date | null {
  if (timeWindow === 'LAST_7_DAYS') {
    return new Date(referenceDate.getTime() - 7 * MILLISECONDS_PER_DAY);
  }
  if (timeWindow === 'LAST_30_DAYS') {
    return new Date(referenceDate.getTime() - 30 * MILLISECONDS_PER_DAY);
  }
  return null;
}

/**
 * Derives high-level pattern summary cards from chronological events
 */
function derivePatternSummaries(events: TimelineEvent[], now: Date): PatternSummary[] {
  const patterns: PatternSummary[] = [];

  // Group events by normalized activity
  const activityMap = new Map<string, TimelineEvent[]>();
  for (const evt of events) {
    const key = evt.normalizedActivity;
    if (!activityMap.has(key)) {
      activityMap.set(key, []);
    }
    activityMap.get(key)!.push(evt);
  }

  activityMap.forEach((activityEvents, normName) => {
    const primaryName = activityEvents[0].activityName;
    const uniqueSessions = new Set(activityEvents.map((e) => e.conversationSessionId)).size;
    const dates = activityEvents
      .map((e) => new Date(e.occurredAt).getTime())
      .sort((a, b) => a - b);
    const earliestDate = new Date(dates[0]);
    const latestDate = new Date(dates[dates.length - 1]);

    const formattedEarliest = earliestDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const formattedLatest = latestDate.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const dateRangeText =
      formattedEarliest === formattedLatest
        ? formattedEarliest
        : `${formattedEarliest} – ${formattedLatest}`;

    // Pattern A: Resumed
    const resumeEvent = activityEvents.find((e) => e.eventType === 'ACTIVITY_RESUMED');
    if (resumeEvent) {
      patterns.push({
        id: `pat-resumed-${normName}`,
        title: 'Activity Resumed',
        activityName: primaryName,
        eventType: 'ACTIVITY_RESUMED',
        conversationCount: uniqueSessions,
        dateRangeText,
        evidenceDescription: `You told SAHAYA that you started ${primaryName} again.`,
        firstMentionedDate: earliestDate.toISOString(),
        latestMentionedDate: latestDate.toISOString(),
      });
      return;
    }

    // Pattern B: Mentioned across multiple conversations
    if (uniqueSessions >= 2) {
      const hasContinuing = activityEvents.some((e) => e.eventType === 'CHANGE_CONTINUES');
      patterns.push({
        id: `pat-repeated-${normName}`,
        title: hasContinuing
          ? 'Continuing difficulty across updates'
          : 'You mentioned this more than once',
        activityName: primaryName,
        eventType: hasContinuing ? 'CHANGE_CONTINUES' : 'CHANGE_REPEATED',
        conversationCount: uniqueSessions,
        dateRangeText,
        evidenceDescription: `Mentioned in ${uniqueSessions} conversations between ${dateRangeText}.`,
        firstMentionedDate: earliestDate.toISOString(),
        latestMentionedDate: latestDate.toISOString(),
      });
    }
  });

  // Pattern C: Multiple activities sharing difficulties
  const multiActivityEvents = events.filter(
    (e) => e.eventType === 'MULTIPLE_ACTIVITIES_AFFECTED'
  );
  if (multiActivityEvents.length > 0) {
    const touchedActivities = Array.from(
      new Set(multiActivityEvents.map((e) => e.activityName))
    );
    patterns.push({
      id: `pat-multi-activities`,
      title: 'Connected difficulties across routines',
      activityName: touchedActivities.join(' & '),
      eventType: 'MULTIPLE_ACTIVITIES_AFFECTED',
      conversationCount: new Set(multiActivityEvents.map((e) => e.conversationSessionId)).size,
      dateRangeText: 'Recent conversations',
      evidenceDescription: `A difficulty you described is connected with more than one activity you care about.`,
      firstMentionedDate: multiActivityEvents[multiActivityEvents.length - 1].occurredAt,
      latestMentionedDate: multiActivityEvents[0].occurredAt,
    });
  }

  return patterns;
}

/**
 * Derives factual, non-speculative metrics and plain statements
 */
function deriveFactualSummaries(events: TimelineEvent[], now: Date): FactualTimelineSummary {
  if (events.length === 0) {
    return {
      totalSignals: 0,
      uniqueActivitiesCount: 0,
      conversationsCount: 0,
      firstSignalDate: null,
      daysSinceFirstSignal: null,
      mostRecentSignalDate: null,
      summaryPhrases: [],
    };
  }

  const timestamps = events.map((e) => new Date(e.occurredAt).getTime()).sort((a, b) => a - b);
  const earliestTime = timestamps[0];
  const latestTime = timestamps[timestamps.length - 1];

  const daysSinceFirst = Math.max(
    0,
    Math.floor((now.getTime() - earliestTime) / MILLISECONDS_PER_DAY)
  );

  const uniqueActivities = new Set(events.map((e) => e.normalizedActivity)).size;
  const uniqueConversations = new Set(events.map((e) => e.conversationSessionId)).size;

  const phrases: string[] = [];

  if (daysSinceFirst > 0) {
    phrases.push(`First mentioned ${daysSinceFirst} ${daysSinceFirst === 1 ? 'day' : 'days'} ago.`);
  } else {
    phrases.push(`First mentioned today.`);
  }

  phrases.push(
    `Discussed across ${uniqueConversations} separate ${
      uniqueConversations === 1 ? 'conversation' : 'conversations'
    }.`
  );

  phrases.push(
    `${uniqueActivities} meaningful ${
      uniqueActivities === 1 ? 'activity has' : 'activities have'
    } been discussed in your updates.`
  );

  return {
    totalSignals: events.length,
    uniqueActivitiesCount: uniqueActivities,
    conversationsCount: uniqueConversations,
    firstSignalDate: new Date(earliestTime).toISOString(),
    daysSinceFirstSignal: daysSinceFirst,
    mostRecentSignalDate: new Date(latestTime).toISOString(),
    summaryPhrases: phrases,
  };
}

/**
 * Main engine entrypoint: analyzes timeline with time-window filtering and deterministic pattern derivation
 */
export function analyzeUserTimeline(
  signals: LifeChangeSignal[],
  options?: {
    timeWindow?: TimeWindow;
    now?: Date;
    userId?: string;
  }
): LongitudinalAnalysisResult {
  const timeWindow = options?.timeWindow || 'ALL_TIME';
  const now = options?.now || new Date();
  const userId = options?.userId;

  // 1. Generate full longitudinal events with chronological cross-conversation awareness
  const allEvents = generateTimelineEvents(signals, userId);

  if (allEvents.length === 0) {
    return {
      events: [],
      patterns: [],
      factualSummaries: deriveFactualSummaries([], now),
      hasSufficientDataForPatterns: false,
      emptyStateReason: 'NO_SIGNALS',
      timeWindow,
    };
  }

  // 2. Apply Time Window Cutoff to Events
  const cutoff = getCutoffDate(timeWindow, now);
  const filteredEvents = cutoff
    ? allEvents.filter((e) => new Date(e.occurredAt).getTime() >= cutoff.getTime())
    : allEvents;

  // 3. Check Empty / Sparse States
  if (filteredEvents.length === 0) {
    return {
      events: [],
      patterns: [],
      factualSummaries: deriveFactualSummaries([], now),
      hasSufficientDataForPatterns: false,
      emptyStateReason: 'NO_EVENTS_IN_WINDOW',
      timeWindow,
    };
  }

  if (allEvents.length === 1 && filteredEvents.length === 1) {
    return {
      events: filteredEvents,
      patterns: [],
      factualSummaries: deriveFactualSummaries(filteredEvents, now),
      hasSufficientDataForPatterns: false,
      emptyStateReason: 'ONE_SIGNAL_ONLY',
      timeWindow,
    };
  }

  // 4. Derive Patterns & Factual Summaries for Window
  const patterns = derivePatternSummaries(filteredEvents, now);
  const factualSummaries = deriveFactualSummaries(filteredEvents, now);

  const hasSufficientDataForPatterns = patterns.length > 0;

  return {
    events: filteredEvents,
    patterns,
    factualSummaries,
    hasSufficientDataForPatterns,
    emptyStateReason: null,
    timeWindow,
  };
}

/**
 * Computes longitudinal context for a single LifeChangeSignal (for the /insights page)
 */
export function getSignalLongitudinalContext(
  targetSignal: LifeChangeSignal,
  allSignals: LifeChangeSignal[],
  now: Date = new Date()
): SignalLongitudinalContext | null {
  if (!targetSignal || !allSignals || allSignals.length === 0) return null;

  const targetNorm = normalizeActivityName(targetSignal.activity.name);
  const matchingSignals = allSignals.filter((s) =>
    isSameActivity(s.activity.name, targetSignal.activity.name)
  );

  const uniqueSessions = new Set(matchingSignals.map((s) => s.sourceSessionId)).size;
  if (uniqueSessions <= 1 && matchingSignals.length <= 1) {
    return null; // No longitudinal pattern yet for single isolated signal
  }

  const sorted = [...matchingSignals].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );
  const firstMentionDate = new Date(sorted[0].createdAt);
  const daysSinceFirst = Math.max(
    0,
    Math.floor((now.getTime() - firstMentionDate.getTime()) / MILLISECONDS_PER_DAY)
  );

  const isRepeated = uniqueSessions >= 2;
  const hasContinuingDifficulty =
    isRepeated && matchingSignals.some((s) => !!s.reportedDifficulty);

  // Other connected activities sharing barriers
  const targetBarriers = new Set(
    Array.isArray(targetSignal.possibleBarrierCategories)
      ? targetSignal.possibleBarrierCategories
      : []
  );

  const otherConnected = Array.from(
    new Set(
      allSignals
        .filter((s) => !isSameActivity(s.activity.name, targetSignal.activity.name))
        .filter((s) => {
          const barriers = Array.isArray(s.possibleBarrierCategories)
            ? s.possibleBarrierCategories
            : [];
          return barriers.some((b) => targetBarriers.has(b));
        })
        .map((s) => s.activity.name)
    )
  );

  let evidencePhrase = `You have discussed ${targetSignal.activity.name} across ${uniqueSessions} separate conversations.`;
  if (daysSinceFirst > 0) {
    evidencePhrase += ` First mentioned ${daysSinceFirst} days ago.`;
  }

  return {
    signalId: targetSignal.id,
    activityName: targetSignal.activity.name,
    totalConversationsForActivity: uniqueSessions,
    isRepeated,
    hasContinuingDifficulty,
    otherConnectedActivities: otherConnected,
    firstMentionedDate: firstMentionDate.toISOString(),
    daysSinceFirstMention: daysSinceFirst,
    evidencePhrase,
  };
}
