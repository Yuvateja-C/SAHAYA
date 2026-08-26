import { LifeChangeSignal, ValuedActivity, UserActionPlanItem } from '@/types';
import { generateActionRecommendations } from '../generateActions';
import { PatternSummary } from '@/lib/longitudinal';

export interface ActionTestResult {
  name: string;
  pass: boolean;
  details?: string;
}

export function runActionEngineTests(): {
  total: number;
  passed: number;
  failed: number;
  results: ActionTestResult[];
} {
  const results: ActionTestResult[] = [];

  function assert(name: string, condition: boolean, details?: string) {
    results.push({
      name,
      pass: !!condition,
      details: condition ? undefined : details || 'Assertion failed',
    });
  }

  // =========================================================================
  // TEST 1: Environmental accessibility barrier -> Accessibility/environment action
  // =========================================================================
  const test1Signals: LifeChangeSignal[] = [
    {
      id: 'sig-1',
      userId: 'user-1',
      sourceSessionId: 'sess-1',
      activity: { name: 'Visiting the temple', changeType: 'reduced' },
      reportedDifficulty: 'Stairs at the entrance have become difficult to climb.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['environmental_accessibility', 'mobility'],
      impactAreas: ['independence'],
      safeSummary: 'Stairs difficulty.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const res1 = generateActionRecommendations(test1Signals, [], []);
  const hasAccessOrEnv = res1.recommendations.some(
    (r) => r.category === 'ACCESSIBILITY' || r.category === 'ENVIRONMENT'
  );
  assert(
    'TEST 1: Environmental accessibility barrier generates accessibility/environment action',
    hasAccessOrEnv && res1.recommendations.length > 0,
    `Expected ACCESSIBILITY or ENVIRONMENT action, got categories: ${res1.recommendations.map((r) => r.category).join(', ')}`
  );

  // =========================================================================
  // TEST 2: Social participation impact -> Relevant social support action
  // =========================================================================
  const test2Signals: LifeChangeSignal[] = [
    {
      id: 'sig-2',
      userId: 'user-1',
      sourceSessionId: 'sess-2',
      activity: { name: 'Morning tea with friends', changeType: 'reduced' },
      reportedDifficulty: 'Feeling isolated because getting there is harder.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['communication'],
      impactAreas: ['social_participation'],
      safeSummary: 'Reduced social connection.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const res2 = generateActionRecommendations(test2Signals, [], []);
  const hasSocial = res2.recommendations.some((r) => r.category === 'SOCIAL_SUPPORT');
  assert(
    'TEST 2: Social participation impact generates social support action recommendation',
    hasSocial,
    `Expected SOCIAL_SUPPORT action, got categories: ${res2.recommendations.map((r) => r.category).join(', ')}`
  );

  // =========================================================================
  // TEST 3: Repeated difficulty over time -> Professional discussion option available
  // =========================================================================
  const test3Signals: LifeChangeSignal[] = [
    {
      id: 'sig-3',
      userId: 'user-1',
      sourceSessionId: 'sess-3',
      activity: { name: 'Gardening in backyard', changeType: 'reduced' },
      reportedDifficulty: 'Knee stiffness continuing over weeks.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['mobility'],
      impactAreas: ['daily_routine'],
      safeSummary: 'Ongoing knee pain.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const test3Patterns: PatternSummary[] = [
    {
      id: 'pat-1',
      title: 'Continuing difficulty across updates',
      activityName: 'Gardening in backyard',
      eventType: 'CHANGE_CONTINUES',
      conversationCount: 3,
      dateRangeText: 'Last 30 days',
      evidenceDescription: 'Mentioned in 3 conversations over 30 days.',
      firstMentionedDate: new Date('2026-07-01').toISOString(),
      latestMentionedDate: new Date('2026-08-01').toISOString(),
    },
  ];

  const res3 = generateActionRecommendations(test3Signals, [], [], {
    longitudinalPatterns: test3Patterns,
  });
  const proAction = res3.recommendations.find(
    (r) => r.category === 'PROFESSIONAL_DISCUSSION'
  );
  assert(
    'TEST 3: Repeated difficulty over time generates high priority professional discussion option',
    !!proAction && proAction.priority === 'HIGH',
    `Expected HIGH priority PROFESSIONAL_DISCUSSION action, got: ${proAction?.priority}`
  );

  // =========================================================================
  // TEST 4: No valid barrier or impact information -> No fabricated action
  // =========================================================================
  const test4Signals: LifeChangeSignal[] = [
    {
      id: 'sig-4',
      userId: 'user-1',
      sourceSessionId: 'sess-4',
      activity: { name: 'Everyday routine', changeType: 'unknown' },
      reportedDifficulty: null,
      wasEasierBefore: 'unknown',
      relatedActivities: [],
      possibleBarrierCategories: [],
      impactAreas: [],
      safeSummary: null,
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const res4 = generateActionRecommendations(test4Signals, [], []);
  assert(
    'TEST 4: Signal without barriers or impacts does not fabricate arbitrary actions',
    res4.recommendations.length === 0 && res4.emptyReason === 'NO_ACTIONABLE_BARRIERS',
    `Expected 0 recommendations, got ${res4.recommendations.length}`
  );

  // =========================================================================
  // TEST 5: Very important activity -> Action receives HIGH priority
  // =========================================================================
  const test5Signals: LifeChangeSignal[] = [
    {
      id: 'sig-5',
      userId: 'user-1',
      sourceSessionId: 'sess-5',
      activity: { name: 'Visiting the temple', changeType: 'stopped' },
      reportedDifficulty: 'Cannot climb temple steps anymore.',
      wasEasierBefore: true,
      relatedActivities: [],
      possibleBarrierCategories: ['environmental_accessibility', 'mobility'],
      impactAreas: ['independence', 'community_participation'],
      safeSummary: 'Stopped visiting.',
      needsProfessionalConsideration: false,
      safetyFlag: 'none',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const test5Activities: ValuedActivity[] = [
    {
      id: 'act-1',
      name: 'Visiting the temple',
      category: 'Community',
      isCustom: false,
      importance: 'very_important',
      currentlyRegular: 'yes',
      currentlyEasy: 'yes',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  const res5 = generateActionRecommendations(test5Signals, test5Activities, []);
  const topAction = res5.recommendations[0];
  assert(
    'TEST 5: Very important activity with stopped routine receives HIGH priority next step',
    !!topAction && topAction.priority === 'HIGH',
    `Expected top action priority HIGH, got ${topAction?.priority}`
  );

  // =========================================================================
  // TEST 6: Dismissed action -> Not repeatedly forced
  // =========================================================================
  const dismissedItems: UserActionPlanItem[] = [
    {
      id: 'item-d1',
      userId: 'user-1',
      sourceSignalId: 'sig-1',
      actionKey: 'acc-explore-routes',
      title: 'Explore easier entrances or routes',
      category: 'ACCESSIBILITY',
      priority: 'HIGH',
      status: 'DISMISSED',
      reason: 'Dismissed by user',
      suggestedSteps: [],
      activityName: 'Visiting the temple',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
    },
  ];

  const res6 = generateActionRecommendations(test1Signals, [], dismissedItems);
  const includesDismissed = res6.recommendations.some(
    (r) => r.actionKey === 'acc-explore-routes'
  );
  assert(
    'TEST 6: Dismissed action is strictly respected and omitted from recommendations',
    !includesDismissed,
    'Dismissed action was still returned in recommendations.'
  );

  // =========================================================================
  // TEST 7: User A action plan vs User B isolation
  // =========================================================================
  const userASignals: LifeChangeSignal[] = [
    {
      ...test1Signals[0],
      userId: 'user-A',
    },
  ];

  const resUserB = generateActionRecommendations(userASignals, [], [], {
    userId: 'user-B',
  });
  assert(
    'TEST 7: User B cannot access or generate actions from User A signals',
    resUserB.recommendations.length === 0 && resUserB.emptyReason === 'NO_SIGNALS',
    `User B received ${resUserB.recommendations.length} actions from User A data.`
  );

  // =========================================================================
  // TEST 8: Duplicate save attempt -> No duplicate action item created
  // =========================================================================
  const savedItems: UserActionPlanItem[] = [
    {
      id: 'item-saved-1',
      userId: 'user-1',
      sourceSignalId: 'sig-1',
      actionKey: 'acc-explore-routes',
      title: 'Explore easier entrances or routes',
      category: 'ACCESSIBILITY',
      priority: 'HIGH',
      status: 'SAVED',
      reason: 'User saved this step',
      suggestedSteps: ['Step 1'],
      activityName: 'Visiting the temple',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedAt: null,
    },
  ];

  const res8 = generateActionRecommendations(test1Signals, [], savedItems);
  const savedRec = res8.recommendations.find((r) => r.actionKey === 'acc-explore-routes');
  assert(
    'TEST 8: Saved action is recognized and marked as isSaved without duplicate creation',
    !!savedRec && savedRec.isSaved === true && savedRec.savedStatus === 'SAVED',
    `Expected action to be marked isSaved: true with status SAVED, got ${savedRec?.isSaved}`
  );

  // =========================================================================
  // TEST 9: Mark action complete -> Status updated
  // =========================================================================
  const completedItem: UserActionPlanItem = {
    id: 'item-saved-2',
    userId: 'user-1',
    sourceSignalId: 'sig-1',
    actionKey: 'acc-explore-routes',
    title: 'Explore easier entrances or routes',
    category: 'ACCESSIBILITY',
    priority: 'HIGH',
    status: 'COMPLETED',
    reason: 'User completed this step',
    suggestedSteps: ['Step 1'],
    activityName: 'Visiting the temple',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  };

  const res9 = generateActionRecommendations(test1Signals, [], [completedItem]);
  const completedRec = res9.recommendations.find(
    (r) => r.actionKey === 'acc-explore-routes'
  );
  assert(
    'TEST 9: Completed action item correctly retains COMPLETED status',
    !!completedRec && completedRec.savedStatus === 'COMPLETED',
    `Expected status COMPLETED, got ${completedRec?.savedStatus}`
  );

  // =========================================================================
  // TEST 10: No signals -> Honest empty state
  // =========================================================================
  const res10 = generateActionRecommendations([], [], []);
  assert(
    'TEST 10: Zero signals produces honest NO_SIGNALS empty state',
    res10.recommendations.length === 0 &&
      res10.emptyReason === 'NO_SIGNALS' &&
      res10.hasActionableSignals === false,
    `Expected NO_SIGNALS reason, got ${res10.emptyReason}`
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
