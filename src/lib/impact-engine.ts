import {
  LifeChangeSignal,
  ValuedActivity,
  ChangeType,
} from '@/types';

/**
 * ============================================================================
 * SAHAYA - Explainable Impact Engine
 * ============================================================================
 * Deterministic, non-clinical scoring algorithm that calculates the impact
 * of a life change on the user's everyday life using only real user data.
 *
 * NOTE: This is NOT a medical severity assessment or clinical score.
 * It measures the degree of disruption to the user's valued routines and independence.
 */

export type ImpactLevel = 'LOW' | 'MODERATE' | 'HIGH';

export interface ImpactCalculationResult {
  score: number;
  level: ImpactLevel;
  levelLabel: string;
  badgeVariant: 'teal' | 'warm' | 'stone';
  summaryDescription: string;
  explanations: string[];
  factors: {
    uniqueActivitiesCount: number;
    primaryActivityImportance: string;
    changeType: ChangeType;
    hasSharedBarrier: boolean;
    hasSafetyConcern: boolean;
    needsAssistance: boolean;
  };
}

/**
 * Normalizes activity names for accurate deduplication and matching
 */
export function normalizeActivityName(name: string): string {
  return name.trim().toLowerCase().replace(/[^\w\s]/g, '');
}

/**
 * Calculates the explainable impact of a LifeChangeSignal
 */
export function calculateLifeChangeImpact(
  signal: LifeChangeSignal,
  userValuedActivities: ValuedActivity[] = []
): ImpactCalculationResult {
  let score = 0;
  const explanations: string[] = [];

  // 1. Unique Activities Deduplication
  const primaryName = signal?.activity?.name?.trim() || 'Everyday Activity';
  const normalizedPrimary = normalizeActivityName(primaryName);

  const uniqueRelated: string[] = [];
  if (Array.isArray(signal?.relatedActivities)) {
    for (const rel of signal.relatedActivities) {
      if (!rel || typeof rel !== 'string') continue;
      const trimmedRel = rel.trim();
      const normalizedRel = normalizeActivityName(trimmedRel);
      if (
        normalizedRel &&
        normalizedRel !== normalizedPrimary &&
        !uniqueRelated.some((r) => normalizeActivityName(r) === normalizedRel)
      ) {
        uniqueRelated.push(trimmedRel);
      }
    }
  }

  const allUniqueActivities = [primaryName, ...uniqueRelated];
  const uniqueCount = allUniqueActivities.length;

  // Base score: +1 per unique affected activity
  score += uniqueCount;

  // 2. Change Type Factor
  const changeType = signal?.activity?.changeType || 'unknown';
  if (changeType === 'stopped') {
    score += 2;
    explanations.push(`You told SAHAYA that you have stopped doing ${primaryName}.`);
  } else if (changeType === 'reduced') {
    score += 1;
    explanations.push(`You are doing ${primaryName} less often than you used to.`);
  } else if (changeType === 'changed') {
    score += 1;
    explanations.push(`You have had to change how you participate in ${primaryName}.`);
  }

  // 3. User-Reported Activity Importance Factor (from Baseline)
  const matchedValuedActivity = userValuedActivities.find(
    (a) => normalizeActivityName(a.name) === normalizedPrimary
  );

  let importanceLabel = 'unspecified';
  if (matchedValuedActivity) {
    if (matchedValuedActivity.importance === 'very_important') {
      score += 3;
      importanceLabel = 'very important';
      explanations.push(`You indicated that ${primaryName} is very important to you in your everyday baseline.`);
    } else if (matchedValuedActivity.importance === 'important') {
      score += 2;
      importanceLabel = 'important';
      explanations.push(`You indicated that ${primaryName} is important to your daily routine.`);
    } else if (matchedValuedActivity.importance === 'somewhat_important') {
      score += 1;
      importanceLabel = 'somewhat important';
      explanations.push(`You noted that ${primaryName} is somewhat important to you.`);
    }
  }

  // 4. Shared Barrier Factor (Difficulty touching two or more unique activities)
  const hasSharedBarrier = uniqueRelated.length > 0;
  if (hasSharedBarrier) {
    score += 2;
    const relatedList = uniqueRelated.join(', ');
    explanations.push(
      `The same difficulty also appears to be connected to: ${relatedList}.`
    );
  }

  // 5. Safety Concern Factor (Only if explicitly reported by the user or flagged in impactAreas)
  const hasSafetyConcern =
    (Array.isArray(signal?.impactAreas) && signal.impactAreas.includes('safety')) ||
    signal?.safetyFlag === 'needs_attention';

  if (hasSafetyConcern) {
    score += 2;
    explanations.push(
      'A safety or physical confidence consideration was noted in relation to this activity.'
    );
  }

  // 6. Assistance / Dependence Factor (Only if explicitly reported)
  const diffLower = (signal?.reportedDifficulty || '').toLowerCase();
  const needsAssistance =
    diffLower.includes('need help') ||
    diffLower.includes('needs help') ||
    diffLower.includes('cannot alone') ||
    diffLower.includes('cannot do it alone') ||
    diffLower.includes('someone to help') ||
    diffLower.includes('someone helps') ||
    diffLower.includes('dependent') ||
    diffLower.includes('assistance');

  if (needsAssistance) {
    score += 2;
    explanations.push(
      'You expressed that you now require assistance from another person to manage this activity.'
    );
  }

  // 7. Map Score to Impact Level
  // 0–3: LOW, 4–7: MODERATE, 8+: HIGH
  let level: ImpactLevel = 'LOW';
  let levelLabel = 'Low Impact';
  let badgeVariant: 'teal' | 'warm' | 'stone' = 'stone';
  let summaryDescription =
    'This change is currently localized and has a mild effect on your overall daily routines.';

  if (score >= 8) {
    level = 'HIGH';
    levelLabel = 'High Impact';
    badgeVariant = 'warm';
    summaryDescription =
      'This change significantly touches activities that are central to your everyday independence or social connection.';
  } else if (score >= 4) {
    level = 'MODERATE';
    levelLabel = 'Moderate Impact';
    badgeVariant = 'teal';
    summaryDescription =
      'This change affects important routines in your life and may benefit from practical adjustments.';
  }

  return {
    score,
    level,
    levelLabel,
    badgeVariant,
    summaryDescription,
    explanations,
    factors: {
      uniqueActivitiesCount: uniqueCount,
      primaryActivityImportance: importanceLabel,
      changeType,
      hasSharedBarrier,
      hasSafetyConcern,
      needsAssistance,
    },
  };
}

/**
 * Generates human-readable display labels for Change Types
 */
export function getHumanChangeTypeLabel(changeType: ChangeType): string {
  switch (changeType) {
    case 'stopped':
      return 'You stopped doing this activity.';
    case 'reduced':
      return 'You have been doing this activity less often.';
    case 'changed':
      return 'The way you do this activity has changed.';
    default:
      return 'A change was identified, but the details are still unclear.';
  }
}

/**
 * Generates human-readable display labels for Impact Areas
 */
export function getHumanImpactAreaLabel(area: string): string {
  switch (area) {
    case 'independence':
      return 'Independence';
    case 'social_participation':
      return 'Social connection';
    case 'community_participation':
      return 'Community participation';
    case 'daily_routine':
      return 'Everyday routine';
    case 'safety':
      return 'Feeling safe while doing activities';
    default:
      return area.replace(/_/g, ' ');
  }
}

/**
 * Generates dignified, non-diagnostic descriptions for Barrier Categories
 */
export function getHumanBarrierCategoryDescription(category: string): {
  title: string;
  explanation: string;
} {
  switch (category) {
    case 'mobility':
      return {
        title: 'Moving around or accessing places',
        explanation:
          'Based on what you described, walking distances, steps, or accessing physical environments may be relevant to the difficulty.',
      };
    case 'vision':
      return {
        title: 'Seeing or visually accessing something',
        explanation:
          'Based on what you described, seeing clearly, lighting conditions, or visual access may be relevant to the difficulty.',
      };
    case 'hearing':
      return {
        title: 'Hearing-related difficulty',
        explanation:
          'Based on what you described, hearing in spaces or background noise may be relevant to the difficulty.',
      };
    case 'communication':
      return {
        title: 'Communicating or being understood',
        explanation:
          'Based on what you described, speaking clearly or being understood easily in conversations may be relevant to the difficulty.',
      };
    case 'memory_or_routine':
      return {
        title: 'Remembering or managing routines',
        explanation:
          'Based on what you described, managing schedules, memory, or multi-step routines may be relevant to the difficulty.',
      };
    case 'environmental_accessibility':
      return {
        title: 'Difficulty created by the surrounding environment',
        explanation:
          'Based on what you described, physical layout, weather, seating, or stairs in the environment created obstacles.',
      };
    case 'information_access':
      return {
        title: 'Difficulty accessing or understanding information',
        explanation:
          'Based on what you described, navigating complex forms, technology, or transportation schedules may be relevant to the difficulty.',
      };
    default:
      return {
        title: 'Another difficulty you described',
        explanation:
          'Based on what you described, practical circumstances in your everyday setting made this activity harder.',
      };
  }
}

/**
 * Recommends up to 3 relevant, safe, non-diagnostic support pathways
 */
export function getSafeSupportPathways(signal: LifeChangeSignal): Array<{
  id: string;
  categoryTitle: string;
  title: string;
  description: string;
}> {
  const pathways: Array<{
    id: string;
    categoryTitle: string;
    title: string;
    description: string;
  }> = [];

  const barriers = signal.possibleBarrierCategories || [];
  const impact = signal.impactAreas || [];

  // Pathway 1: Environmental & Accessibility adjustments
  if (
    barriers.includes('mobility') ||
    barriers.includes('environmental_accessibility') ||
    barriers.includes('vision')
  ) {
    pathways.push({
      id: 'pw-env',
      categoryTitle: 'Accessibility & Environment',
      title: 'Explore environment & accessibility options',
      description:
        'You may want to explore whether the places you visit have step-free access, supportive seating, or better lighting to make participation comfortable.',
    });
  }

  // Pathway 2: Social connection / trusted support
  if (
    impact.includes('social_participation') ||
    impact.includes('community_participation') ||
    impact.includes('independence')
  ) {
    pathways.push({
      id: 'pw-social',
      categoryTitle: 'Community & Shared Support',
      title: 'Explore companion check-ins or community programs',
      description:
        'Connecting with a trusted friend, family member, or local community group for shared transit or visits can help you keep doing what you enjoy.',
    });
  }

  // Pathway 3: Professional discussion recommendation (Safe non-diagnostic guidance)
  pathways.push({
    id: 'pw-pro',
    categoryTitle: 'Professional Guidance',
    title: 'Discuss continuing changes with a qualified professional',
    description:
      'If this difficulty is new, ongoing, or making everyday routines noticeably harder, consider sharing your observations with your doctor or healthcare professional.',
  });

  return pathways.slice(0, 3);
}
