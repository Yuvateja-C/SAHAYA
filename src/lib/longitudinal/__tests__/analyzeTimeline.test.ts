import { LifeChangeSignal } from '@/types';
import {
  analyzeUserTimeline,
  getSignalLongitudinalContext,
} from '../analyzeTimeline';
import { generateTimelineEvents } from '../generateTimelineEvents';
import { isSameActivity, normalizeActivityName } from '../normalizeActivity';

export interface TestResult {
  name: string;
  pass: boolean;
  details?: string;
}

export function runLongitudinalEngineTests(): {
  total: number;
  passed: number;
  failed: number;
  results: TestResult[];
} {
  const results: TestResult[] = [];

  function assert(name: string, condition: boolean, details?: string) {
    results.push({
      name,
      pass: !!condition,
      details: condition ? undefined : details || 'Condition returned false',
    });
  }

  const BASE_DATE = new Date('2026-08-20T10:00:00.000Z');

  // =========================================================================
  // TEST 1: One signal only -> NEW_CHANGE, no repeated pattern
  // =========================================================================
  const test1Signals: LifeChangeSignal[] = [
    {
      id: 'sig-1',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Climbing temple stairs has become difficult.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['independence'],
      safeSummary: 'Reported climbing stairs is difficult.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
    },
  ];

  const res1 = analyzeUserTimeline(test1Signals, { now: BASE_DATE, userId: 'user-1' });
  assert(
    'TEST 1: One signal only produces NEW_CHANGE with no repeating pattern',
    res1.events.length === 1 &&
      res1.events[0].eventType === 'NEW_CHANGE' &&
      res1.patterns.length === 0 &&
      res1.emptyStateReason === 'ONE_SIGNAL_ONLY' &&
      res1.hasSufficientDataForPatterns === false,
    `Expected 1 event (NEW_CHANGE) and 0 patterns, got ${res1.events.length} events and ${res1.patterns.length} patterns.`
  );

  // =========================================================================
  // TEST 2: Same activity in two conversations -> CHANGE_REPEATED
  // =========================================================================
  const test2Signals: LifeChangeSignal[] = [
    {
      id: 'sig-2a',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: null,
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: ['social_participation'],
      safeSummary: 'Going less frequently.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-2b',
      userId: 'user-1',
      sourceSessionId: 'sess-2',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: null,
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: ['social_participation'],
      safeSummary: 'Still visiting less often.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
    },
  ];

  const res2 = analyzeUserTimeline(test2Signals, { now: BASE_DATE, userId: 'user-1' });
  const latestEvt2 = res2.events[0]; // Newest event is first in events array
  assert(
    'TEST 2: Same activity in two conversations produces CHANGE_REPEATED',
    latestEvt2.eventType === 'CHANGE_REPEATED' &&
      res2.patterns.some((p) => p.eventType === 'CHANGE_REPEATED' && p.conversationCount === 2),
    `Expected latest event to be CHANGE_REPEATED across 2 conversations, got ${latestEvt2.eventType}`
  );

  // =========================================================================
  // TEST 3: Same activity with same difficulty over time -> CHANGE_CONTINUES
  // =========================================================================
  const test3Signals: LifeChangeSignal[] = [
    {
      id: 'sig-3a',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Gardening in backyard', changeType: 'reduced' },
      reportedDifficulty: 'Bending down and kneeling hurts my knees.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Difficulty kneeling.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-3b',
      userId: 'user-1',
      sourceSessionId: 'sess-3',
      activity: { name: 'Gardening in backyard', changeType: 'reduced' },
      reportedDifficulty: 'Still having knee pain when bending in the garden.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Ongoing kneeling difficulty.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-18T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-18T10:00:00.000Z').toISOString(),
    },
  ];

  const res3 = analyzeUserTimeline(test3Signals, { now: BASE_DATE, userId: 'user-1' });
  const latestEvt3 = res3.events[0];
  assert(
    'TEST 3: Same activity with ongoing difficulty produces CHANGE_CONTINUES',
    latestEvt3.eventType === 'CHANGE_CONTINUES' &&
      res3.patterns.some((p) => p.eventType === 'CHANGE_CONTINUES'),
    `Expected latest event to be CHANGE_CONTINUES, got ${latestEvt3.eventType}`
  );

  // =========================================================================
  // TEST 4: Activity A initially affected, later Activity B affected by shared difficulty
  // =========================================================================
  const test4Signals: LifeChangeSignal[] = [
    {
      id: 'sig-4a',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Difficulty with stairs and long walking distances.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['community_participation'],
      safeSummary: 'Stairs difficulty.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-4b',
      userId: 'user-1',
      sourceSessionId: 'sess-4',
      activity: { name: 'Shopping at weekly market', changeType: 'reduced' },
      reportedDifficulty: 'Walking across the market stalls is exhausting.',
      wasEasierBefore: true,
      relatedActivities: ['Visiting the temple'],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Walking barrier in market.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-18T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-18T10:00:00.000Z').toISOString(),
    },
  ];

  const res4 = analyzeUserTimeline(test4Signals, { now: BASE_DATE, userId: 'user-1' });
  const latestEvt4 = res4.events[0];
  assert(
    'TEST 4: Connected difficulty affecting secondary activity produces MULTIPLE_ACTIVITIES_AFFECTED',
    latestEvt4.eventType === 'MULTIPLE_ACTIVITIES_AFFECTED' &&
      res4.patterns.some((p) => p.eventType === 'MULTIPLE_ACTIVITIES_AFFECTED'),
    `Expected latest event to be MULTIPLE_ACTIVITIES_AFFECTED, got ${latestEvt4.eventType}`
  );

  // =========================================================================
  // TEST 5: Activity previously stopped, later explicitly resumed -> ACTIVITY_RESUMED
  // =========================================================================
  const test5Signals: LifeChangeSignal[] = [
    {
      id: 'sig-5a',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Morning walks in the park', changeType: 'stopped' },
      reportedDifficulty: 'Stopped going because of balance concerns.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['independence'],
      safeSummary: 'Stopped walking.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-07-20T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-07-20T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-5b',
      userId: 'user-1',
      sourceSessionId: 'sess-5',
      activity: { name: 'Morning walks in the park', changeType: 'changed' },
      reportedDifficulty: 'I have resumed walking with a neighbor and walking stick.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['independence'],
      safeSummary: 'Resumed morning walks.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-19T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-19T10:00:00.000Z').toISOString(),
    },
  ];

  const res5 = analyzeUserTimeline(test5Signals, { now: BASE_DATE, userId: 'user-1' });
  const latestEvt5 = res5.events[0];
  assert(
    'TEST 5: Explicitly reported resumption produces ACTIVITY_RESUMED',
    latestEvt5.eventType === 'ACTIVITY_RESUMED' &&
      res5.patterns.some((p) => p.eventType === 'ACTIVITY_RESUMED'),
    `Expected ACTIVITY_RESUMED, got ${latestEvt5.eventType}`
  );

  // =========================================================================
  // TEST 6: User stops mentioning an activity -> No automatic improvement
  // =========================================================================
  const test6Signals: LifeChangeSignal[] = [
    {
      id: 'sig-6a',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Cooking dinner', changeType: 'reduced' },
      reportedDifficulty: 'Standing at the stove for long periods is tiring.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Standing fatigue while cooking.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-07-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-07-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-6b',
      userId: 'user-1',
      sourceSessionId: 'sess-6',
      activity: { name: 'Reading books', changeType: 'reduced' },
      reportedDifficulty: 'Small text is blurry.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['vision'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Reading blurriness.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
    },
  ];

  const res6 = analyzeUserTimeline(test6Signals, { now: BASE_DATE, userId: 'user-1' });
  const hasAutoImprovement = res6.events.some((e) => e.eventType === 'IMPROVEMENT');
  assert(
    'TEST 6: Absence of mention does NOT infer improvement',
    !hasAutoImprovement,
    'Unexpected automatic IMPROVEMENT event created for unmentioned activity.'
  );

  // =========================================================================
  // TEST 7: Different capitalization of same activity -> Same normalized activity
  // =========================================================================
  const matchA = isSameActivity('Visit Temple', 'visit temple');
  const matchB = isSameActivity('VISITING THE TEMPLE', 'visit temple');
  const matchC = isSameActivity('Visiting The Temple', 'VISIT TEMPLE');
  assert(
    'TEST 7: Different capitalization and verb forms match the same activity',
    matchA && matchB && matchC,
    `Normalization failed: matchA=${matchA}, matchB=${matchB}, matchC=${matchC}`
  );

  // =========================================================================
  // TEST 8: Two different activities with similar words -> Do NOT merge
  // =========================================================================
  const diffA = isSameActivity('Morning walk in the park', 'Walking the dog');
  const diffB = isSameActivity('Visit temple', 'Temple prayer book reading');
  const diffC = isSameActivity('Cooking dinner', 'Cleaning dishes');
  assert(
    'TEST 8: Distinct activities with overlapping words are not merged',
    !diffA && !diffB && !diffC,
    `Incorrect merge: diffA=${diffA}, diffB=${diffB}, diffC=${diffC}`
  );

  // =========================================================================
  // TEST 9: Signals belonging to different users -> Never combine histories
  // =========================================================================
  const crossUserSignals: LifeChangeSignal[] = [
    {
      id: 'sig-userA',
      userId: 'user-A',
      sourceSessionId: 'sess-A',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Temple steps difficulty',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['community_participation'],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-userB',
      userId: 'user-B',
      sourceSessionId: 'sess-B',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Temple steps difficulty',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['community_participation'],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-15T10:00:00.000Z').toISOString(),
    },
  ];

  const resUserA = analyzeUserTimeline(crossUserSignals, { now: BASE_DATE, userId: 'user-A' });
  assert(
    'TEST 9: User isolation strictly filters out other users signals',
    resUserA.events.length === 1 &&
      resUserA.events[0].eventType === 'NEW_CHANGE' &&
      resUserA.patterns.length === 0,
    `User A saw ${resUserA.events.length} events instead of 1 isolated event.`
  );

  // =========================================================================
  // TEST 10: No signals -> Honest empty state
  // =========================================================================
  const resEmpty = analyzeUserTimeline([], { now: BASE_DATE, userId: 'user-1' });
  assert(
    'TEST 10: Empty signals list produces honest NO_SIGNALS empty state',
    resEmpty.events.length === 0 &&
      resEmpty.patterns.length === 0 &&
      resEmpty.emptyStateReason === 'NO_SIGNALS' &&
      resEmpty.hasSufficientDataForPatterns === false,
    `Expected empty state with NO_SIGNALS, got reason: ${resEmpty.emptyStateReason}`
  );

  // =========================================================================
  // TEST 11: Events outside selected time window -> Not included
  // =========================================================================
  const timeWindowSignals: LifeChangeSignal[] = [
    {
      id: 'sig-old',
      userId: 'user-1',
      sourceSessionId: 'sess-old',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Steps difficulty',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: [],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-07-01T10:00:00.000Z').toISOString(), // 50 days ago
      updatedAt: new Date('2026-07-01T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-recent',
      userId: 'user-1',
      sourceSessionId: 'sess-recent',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Steps difficulty',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: [],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-18T10:00:00.000Z').toISOString(), // 2 days ago
      updatedAt: new Date('2026-08-18T10:00:00.000Z').toISOString(),
    },
  ];

  const res7Days = analyzeUserTimeline(timeWindowSignals, {
    timeWindow: 'LAST_7_DAYS',
    now: BASE_DATE,
    userId: 'user-1',
  });
  assert(
    'TEST 11: LAST_7_DAYS time window excludes older events but keeps longitudinal context',
    res7Days.events.length === 1 && res7Days.events[0].id === 'evt-sig-recent',
    `Expected 1 event in LAST_7_DAYS, got ${res7Days.events.length}`
  );

  // =========================================================================
  // TEST 12: Duplicate signals -> Do not create duplicate derived events
  // =========================================================================
  const duplicateSignals: LifeChangeSignal[] = [
    {
      id: 'sig-dup',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Walking in park', changeType: 'reduced' },
      reportedDifficulty: 'Tired easily',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: [],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-10T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-10T10:00:00.000Z').toISOString(),
    },
    {
      id: 'sig-dup', // Exact duplicate signal
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Walking in park', changeType: 'reduced' },
      reportedDifficulty: 'Tired easily',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: [],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date('2026-08-10T10:00:00.000Z').toISOString(),
      updatedAt: new Date('2026-08-10T10:00:00.000Z').toISOString(),
    },
  ];

  const resDup = analyzeUserTimeline(duplicateSignals, { now: BASE_DATE, userId: 'user-1' });
  assert(
    'TEST 12: Duplicate signals are deduplicated without creating duplicate derived events',
    resDup.events.length === 1,
    `Expected 1 deduplicated event, got ${resDup.events.length}`
  );

  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;

  return {
    total: results.length,
    passed,
    failed,
    results,
  };
}
