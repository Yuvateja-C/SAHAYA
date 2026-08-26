import {
  calculateLifeChangeImpact,
  normalizeActivityName,
  getHumanChangeTypeLabel,
  getHumanBarrierCategoryDescription,
} from '../impact-engine';
import { LifeChangeSignal, ValuedActivity } from '@/types';

/**
 * ============================================================================
 * Impact Engine Test Suite (12 Deterministic Test Cases)
 * ============================================================================
 */

export function runImpactEngineTests(): {
  total: number;
  passed: number;
  failed: number;
  results: Array<{ name: string; pass: boolean; details?: string }>;
} {
  const results: Array<{ name: string; pass: boolean; details?: string }> = [];

  // Helper factory for test signal
  const createSignal = (overrides: Partial<LifeChangeSignal> = {}): LifeChangeSignal => ({
    id: 'sig-test-1',
    userId: 'user-123',
    sourceSessionId: 'sess-123',
    activity: {
      name: 'Gardening',
      changeType: 'reduced',
    },
    reportedDifficulty: 'Back stiffness after bending',
    wasEasierBefore: true,
    relatedActivities: [],
    possibleBarrierCategories: ['mobility'],
    impactAreas: ['daily_routine'],
    safeSummary: 'User reduced gardening due to back stiffness.',
    needsProfessionalConsideration: false,
    safetyFlag: 'none',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  });

  // TEST 1: One somewhat-important activity reduced -> Low impact (Score 3 -> LOW)
  {
    const signal = createSignal({
      activity: { name: 'Reading books', changeType: 'reduced' },
      relatedActivities: [],
    });
    const baselines: ValuedActivity[] = [
      {
        id: 'act-1',
        name: 'Reading books',
        category: 'Hobbies',
        isCustom: false,
        importance: 'somewhat_important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    const res = calculateLifeChangeImpact(signal, baselines);
    // Score: 1 (activity) + 1 (reduced) + 1 (somewhat_important) = 3 -> LOW
    const pass = res.level === 'LOW' && res.score === 3;
    results.push({
      name: 'TEST 1: One somewhat-important activity reduced -> Low impact',
      pass,
      details: `Score: ${res.score}, Level: ${res.level}`,
    });
  }

  // TEST 2: One very important activity stopped -> At least Moderate impact (Score 6 -> MODERATE)
  {
    const signal = createSignal({
      activity: { name: 'Visiting the temple', changeType: 'stopped' },
      relatedActivities: [],
    });
    const baselines: ValuedActivity[] = [
      {
        id: 'act-2',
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
    const res = calculateLifeChangeImpact(signal, baselines);
    // Score: 1 (activity) + 2 (stopped) + 3 (very_important) = 6 -> MODERATE
    const pass = res.level === 'MODERATE' && res.score === 6;
    results.push({
      name: 'TEST 2: One very important activity stopped -> Moderate impact',
      pass,
      details: `Score: ${res.score}, Level: ${res.level}`,
    });
  }

  // TEST 3: Two important activities with shared barrier -> Higher impact than a single activity
  {
    const signalSingle = createSignal({
      activity: { name: 'Visiting the temple', changeType: 'stopped' },
      relatedActivities: [],
    });
    const signalDouble = createSignal({
      activity: { name: 'Visiting the temple', changeType: 'stopped' },
      relatedActivities: ['Visiting friend Sarah'],
    });
    const baselines: ValuedActivity[] = [
      {
        id: 'act-2',
        name: 'Visiting the temple',
        category: 'Community',
        isCustom: false,
        importance: 'important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    const resSingle = calculateLifeChangeImpact(signalSingle, baselines);
    const resDouble = calculateLifeChangeImpact(signalDouble, baselines);
    // Double score: 2 (activities) + 2 (stopped) + 2 (important) + 2 (shared barrier) = 8
    // Single score: 1 (activity) + 2 (stopped) + 2 (important) = 5
    const pass =
      resDouble.score > resSingle.score &&
      resDouble.factors.hasSharedBarrier === true &&
      resDouble.level === 'HIGH';
    results.push({
      name: 'TEST 3: Two important activities affected by the same difficulty -> Higher impact',
      pass,
      details: `Single Score: ${resSingle.score}, Shared Barrier Score: ${resDouble.score}, Level: ${resDouble.level}`,
    });
  }

  // TEST 4: Multiple very important activities stopped -> High impact (Score 9+ -> HIGH)
  {
    const signal = createSignal({
      activity: { name: 'Shopping independently', changeType: 'stopped' },
      relatedActivities: ['Attending community center', 'Visiting grandchildren'],
      impactAreas: ['independence', 'social_participation'],
    });
    const baselines: ValuedActivity[] = [
      {
        id: 'act-3',
        name: 'Shopping independently',
        category: 'Daily Routine',
        isCustom: false,
        importance: 'very_important',
        currentlyRegular: 'yes',
        currentlyEasy: 'yes',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];
    const res = calculateLifeChangeImpact(signal, baselines);
    // Score: 3 (activities) + 2 (stopped) + 3 (very_important) + 2 (shared barrier) = 10 -> HIGH
    const pass = res.level === 'HIGH' && res.score >= 8;
    results.push({
      name: 'TEST 4: Multiple very important activities stopped -> High impact',
      pass,
      details: `Score: ${res.score}, Level: ${res.level}`,
    });
  }

  // TEST 5: Missing importance -> Safe fallback without crash (0 added for importance)
  {
    const signal = createSignal({
      activity: { name: 'Unlisted New Hobby', changeType: 'changed' },
      relatedActivities: [],
    });
    const res = calculateLifeChangeImpact(signal, []); // No baselines stored
    // Score: 1 (activity) + 1 (changed) + 0 (unspecified importance) = 2 -> LOW
    const pass = res.level === 'LOW' && res.score === 2 && res.factors.primaryActivityImportance === 'unspecified';
    results.push({
      name: 'TEST 5: Missing importance -> Safe fallback without crash',
      pass,
      details: `Score: ${res.score}, Importance: ${res.factors.primaryActivityImportance}`,
    });
  }

  // TEST 6: No related activities -> No fabricated connection
  {
    const signal = createSignal({
      activity: { name: 'Cooking dinner', changeType: 'reduced' },
      relatedActivities: [],
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.hasSharedBarrier === false && res.factors.uniqueActivitiesCount === 1;
    results.push({
      name: 'TEST 6: No related activities -> No fabricated connection',
      pass,
      details: `HasSharedBarrier: ${res.factors.hasSharedBarrier}, UniqueCount: ${res.factors.uniqueActivitiesCount}`,
    });
  }

  // TEST 7: Duplicate activity names -> No double counting
  {
    const signal = createSignal({
      activity: { name: 'Walking in the park', changeType: 'reduced' },
      relatedActivities: ['Walking in the park', 'Walking in the park'],
    });
    const res = calculateLifeChangeImpact(signal, []);
    // Unique activities must be 1 because related matches primary
    const pass = res.factors.uniqueActivitiesCount === 1 && res.factors.hasSharedBarrier === false;
    results.push({
      name: 'TEST 7: Duplicate activity names -> No double counting',
      pass,
      details: `UniqueActivitiesCount: ${res.factors.uniqueActivitiesCount}`,
    });
  }

  // TEST 8: Duplicate activity with different capitalization / punctuation -> No double counting
  {
    const signal = createSignal({
      activity: { name: 'Walking in the Park', changeType: 'reduced' },
      relatedActivities: ['walking in the park!', 'WALKING IN THE PARK'],
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.uniqueActivitiesCount === 1 && res.factors.hasSharedBarrier === false;
    results.push({
      name: 'TEST 8: Duplicate activity with different capitalization -> No double counting',
      pass,
      details: `UniqueActivitiesCount: ${res.factors.uniqueActivitiesCount}`,
    });
  }

  // TEST 9: Explicit safety concern -> Safety factor included (+2)
  {
    const signal = createSignal({
      activity: { name: 'Showering & Bathing', changeType: 'changed' },
      impactAreas: ['safety', 'independence'],
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.hasSafetyConcern === true && res.explanations.some((e) => e.includes('safety'));
    results.push({
      name: 'TEST 9: Explicit safety concern -> Safety factor included',
      pass,
      details: `HasSafetyConcern: ${res.factors.hasSafetyConcern}`,
    });
  }

  // TEST 10: No safety information -> No safety factor inferred (+0)
  {
    const signal = createSignal({
      activity: { name: 'Knitting scarves', changeType: 'reduced' },
      impactAreas: ['daily_routine'],
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.hasSafetyConcern === false && !res.explanations.some((e) => e.includes('safety'));
    results.push({
      name: 'TEST 10: No safety information -> No safety factor inferred',
      pass,
      details: `HasSafetyConcern: ${res.factors.hasSafetyConcern}`,
    });
  }

  // TEST 11: Explicit need for help -> Dependence factor included (+2)
  {
    const signal = createSignal({
      activity: { name: 'Grocery shopping', changeType: 'changed' },
      reportedDifficulty: 'I cannot do it alone anymore and need help carrying bags',
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.needsAssistance === true && res.explanations.some((e) => e.includes('assistance'));
    results.push({
      name: 'TEST 11: Explicit need for help -> Dependence factor included',
      pass,
      details: `NeedsAssistance: ${res.factors.needsAssistance}`,
    });
  }

  // TEST 12: No explicit need for help -> No dependence factor inferred (+0)
  {
    const signal = createSignal({
      activity: { name: 'Reading books', changeType: 'reduced' },
      reportedDifficulty: 'Small text feels tiring to focus on in low light',
    });
    const res = calculateLifeChangeImpact(signal, []);
    const pass = res.factors.needsAssistance === false && !res.explanations.some((e) => e.includes('assistance'));
    results.push({
      name: 'TEST 12: No explicit need for help -> No dependence factor inferred',
      pass,
      details: `NeedsAssistance: ${res.factors.needsAssistance}`,
    });
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;

  return {
    total: results.length,
    passed,
    failed,
    results,
  };
}
