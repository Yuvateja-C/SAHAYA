import { LifeChangeSignal, ChangeType } from '@/types';

/**
 * ============================================================================
 * SAHAYA - Longitudinal Change Engine Types
 * ============================================================================
 * Defines data structures for longitudinal pattern detection, personal timeline
 * derivation, and evidence-supported observations over time.
 *
 * SAFETY PRINCIPLE:
 * Strictly non-diagnostic, non-predictive. Only captures what user reported
 * vs what SAHAYA noticed across authenticated historical sessions.
 */

export type LongitudinalEventType =
  | 'NEW_CHANGE'
  | 'CHANGE_REPEATED'
  | 'CHANGE_CONTINUES'
  | 'NEW_ACTIVITY_AFFECTED'
  | 'MULTIPLE_ACTIVITIES_AFFECTED'
  | 'IMPROVEMENT'
  | 'ACTIVITY_RESUMED';

export type TimeWindow = 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'ALL_TIME';

export interface TimelineEvent {
  id: string;
  sourceSignalId: string;
  eventType: LongitudinalEventType;
  activityName: string;
  normalizedActivity: string;
  occurredAt: string; // ISO date
  reportedDifficulty: string | null;
  whatYouReported: string;
  whatChanged: string;
  whatSahayaNoticed: string | null;
  evidenceSummary: string;
  conversationSessionId: string;
  barrierCategories: string[];
  impactAreas: string[];
  rawSignal: LifeChangeSignal;
}

export interface PatternSummary {
  id: string;
  title: string;
  activityName: string;
  eventType: LongitudinalEventType;
  conversationCount: number;
  dateRangeText: string;
  evidenceDescription: string;
  firstMentionedDate: string;
  latestMentionedDate: string;
}

export interface FactualTimelineSummary {
  totalSignals: number;
  uniqueActivitiesCount: number;
  conversationsCount: number;
  firstSignalDate: string | null;
  daysSinceFirstSignal: number | null;
  mostRecentSignalDate: string | null;
  summaryPhrases: string[];
}

export interface LongitudinalAnalysisResult {
  events: TimelineEvent[];
  patterns: PatternSummary[];
  factualSummaries: FactualTimelineSummary;
  hasSufficientDataForPatterns: boolean;
  emptyStateReason: 'NO_SIGNALS' | 'ONE_SIGNAL_ONLY' | 'NO_EVENTS_IN_WINDOW' | null;
  timeWindow: TimeWindow;
}

export interface SignalLongitudinalContext {
  signalId: string;
  activityName: string;
  totalConversationsForActivity: number;
  isRepeated: boolean;
  hasContinuingDifficulty: boolean;
  otherConnectedActivities: string[];
  firstMentionedDate: string;
  daysSinceFirstMention: number;
  evidencePhrase: string;
}
