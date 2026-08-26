import { LifeChangeSignal, ValuedActivity } from '@/types';
import { ActionTemplate } from './types';
import { normalizeActivityName } from '@/lib/longitudinal/normalizeActivity';
import { PatternSummary } from '@/lib/longitudinal';

/**
 * ============================================================================
 * SAHAYA - Action Explainability Engine
 * ============================================================================
 * Deterministically constructs factual, personalized explanations of why
 * each action is shown to the user based on their own reported data.
 */

export function generateActionExplanation(
  template: ActionTemplate,
  signal: LifeChangeSignal,
  userActivities: ValuedActivity[] = [],
  longitudinalPatterns: PatternSummary[] = []
): string {
  const activityName = signal.activity.name;
  const normalized = normalizeActivityName(activityName);

  // 1. Check Baseline Importance
  const matchedValued = userActivities.find(
    (a) => normalizeActivityName(a.name) === normalized
  );

  let importancePhrase = '';
  if (matchedValued) {
    if (matchedValued.importance === 'very_important') {
      importancePhrase = `You told SAHAYA that ${activityName} is very important to you. `;
    } else if (matchedValued.importance === 'important') {
      importancePhrase = `You indicated that ${activityName} is an important part of your routine. `;
    }
  }

  // 2. Check Longitudinal Evidence for this Activity
  const matchingPattern = longitudinalPatterns.find(
    (p) => normalizeActivityName(p.activityName) === normalized
  );

  let longitudinalPhrase = '';
  if (matchingPattern && matchingPattern.conversationCount >= 2) {
    longitudinalPhrase = `This difficulty has appeared in ${matchingPattern.conversationCount} recent conversations. `;
  }

  // 3. Check Reported Difficulty Snippet
  const rawDiff = signal.reportedDifficulty?.trim();
  let diffPhrase = '';
  if (rawDiff && rawDiff.length > 0) {
    diffPhrase = `You noted: "${rawDiff}". `;
  }

  // 4. Category-Specific Contextual Rationale
  let rationale = '';
  switch (template.category) {
    case 'ACCESSIBILITY':
      rationale = `Exploring accessible routes or entrance options can help you continue participating in ${activityName} with less physical strain.`;
      break;
    case 'ENVIRONMENT':
      rationale = `Adjusting lighting, seating, or timing in your environment can reduce obstacles that make ${activityName} harder.`;
      break;
    case 'SOCIAL_SUPPORT':
      rationale = `Sharing outings with a trusted friend or community companion can provide reassurance and practical help.`;
      break;
    case 'ROUTINE':
      rationale = `Pacing or breaking ${activityName} into manageable stages allows you to enjoy the activity without feeling fatigued.`;
      break;
    case 'COMMUNICATION':
      rationale = `Asking for clear formats or having a trusted partner present makes discussions and navigation much smoother.`;
      break;
    case 'INFORMATION_ACCESS':
      rationale = `Getting clear accessibility guidance in advance helps you plan your visit with confidence.`;
      break;
    case 'SELF_ADVOCACY':
      rationale = `Having a clear way to express what you need ensures destinations and hosts can provide the right support.`;
      break;
    case 'ACTIVITY_ADAPTATION':
      rationale = `Using supportive aids or adapting how you do this activity helps preserve your everyday independence.`;
      break;
    case 'PROFESSIONAL_DISCUSSION':
      if (longitudinalPhrase) {
        rationale = `Because this change is continuing over time, sharing your notes with a doctor or physical therapist can help identify helpful rehabilitation or support options.`;
      } else {
        rationale = `If this change is noticeable or ongoing, sharing your observations with a qualified healthcare professional is a helpful practical step.`;
      }
      break;
    default:
      rationale = `This practical step can help make participating in ${activityName} easier.`;
      break;
  }

  // Combine components into a clear, explainable rationale
  const fullExplanation = `${importancePhrase}${longitudinalPhrase}${diffPhrase}${rationale}`.trim();
  return fullExplanation;
}
