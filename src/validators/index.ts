import { z } from 'zod';

/**
 * ============================================================================
 * Zod Validation Schemas for SAHAYA Data Contracts & Structured AI Output
 * ============================================================================
 */

// 1. User Document Schema
export const UserDocumentSchema = z.object({
  uid: z.string().min(1),
  displayName: z.string().nullable(),
  email: z.string().email().nullable(),
  photoURL: z.string().url().optional().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  onboardingCompleted: z.boolean().default(false),
  onboardingCompletedAt: z.string().optional().nullable(),
});

// 2. User Profile Schema
export const UserProfileSchema = z.object({
  preferredName: z.string().min(1, 'Preferred name is required'),
  communicationPreference: z.enum(['mostly_speaking', 'mostly_typing', 'both']).default('both'),
  largeTextEnabled: z.boolean().default(true),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// 3. Consent Record Schema
export const ConsentRecordSchema = z.object({
  id: z.string().min(1),
  consentType: z.literal('data_processing_and_ai_analysis'),
  accepted: z.literal(true),
  policyVersion: z.string().min(1),
  acceptedAt: z.string(),
});

// 4. Valued Activity & Personal Baseline Schema
export const ValuedActivitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, 'Activity name is required'),
  category: z.string().default('Everyday Routine'),
  isCustom: z.boolean().default(false),
  importance: z.enum(['very_important', 'important', 'somewhat_important']).default('very_important'),
  currentlyRegular: z.enum(['yes', 'sometimes', 'rarely']).default('yes'),
  currentlyEasy: z.enum(['yes', 'sometimes_difficult', 'often_difficult']).default('yes'),
  notes: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

// 5. Conversation Message Schema
export const ConversationMessageSchema = z.object({
  id: z.string().min(1),
  sessionId: z.string().min(1),
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1, 'Message content cannot be empty'),
  inputMethod: z.enum(['voice', 'text']).default('voice'),
  timestamp: z.string(),
  safetyFlag: z.enum(['none', 'needs_attention']).default('none'),
});

// 6. Structured Conversation AI Response Schema (STRICT NON-DIAGNOSTIC ENFORCEMENT)
export const StructuredConversationResponseSchema = z.object({
  conversationState: z.enum([
    'START',
    'ACTIVITY_IDENTIFIED',
    'DIFFICULTY_EXPLORATION',
    'PREVIOUS_ABILITY_CHECK',
    'RELATED_ACTIVITY_CHECK',
    'IMPACT_EXPLORATION',
    'READY_TO_SUMMARIZE',
    'COMPLETED',
  ]),
  assistantMessage: z.string().min(1),
  nextQuestion: z.string().nullable(),
  activity: z
    .object({
      name: z.string(),
      changeType: z.enum(['reduced', 'stopped', 'changed', 'unknown']),
    })
    .nullable(),
  reportedDifficulty: z.string().nullable(),
  wasEasierBefore: z.union([z.boolean(), z.literal('unknown')]),
  relatedActivities: z.array(z.string()).default([]),
  possibleBarrierCategories: z
    .array(
      z.enum([
        'mobility',
        'vision',
        'hearing',
        'communication',
        'memory_or_routine',
        'environmental_accessibility',
        'information_access',
        'other',
      ])
    )
    .default([]),
  impactAreas: z
    .array(
      z.enum([
        'independence',
        'social_participation',
        'community_participation',
        'daily_routine',
        'safety',
      ])
    )
    .default([]),
  informationCompleteness: z.object({
    activityKnown: z.boolean(),
    changeKnown: z.boolean(),
    difficultyKnown: z.boolean(),
    previousAbilityKnown: z.boolean(),
    enoughInformation: z.boolean(),
  }),
  shouldComplete: z.boolean(),
  safeSummary: z.string().nullable(),
  needsProfessionalConsideration: z.boolean().default(false),
  safetyFlag: z.enum(['none', 'needs_attention']).default('none'),
});

export type StructuredConversationResponseDTO = z.infer<typeof StructuredConversationResponseSchema>;

// 7. Life Change Signal Schema (Stored in PostgreSQL upon completion)
export const LifeChangeSignalSchema = z.object({
  id: z.string().min(1),
  userId: z.string().min(1),
  sourceSessionId: z.string().min(1),
  activity: z.object({
    name: z.string(),
    changeType: z.enum(['reduced', 'stopped', 'changed', 'unknown']),
  }),
  reportedDifficulty: z.string().nullable(),
  wasEasierBefore: z.union([z.boolean(), z.literal('unknown')]),
  relatedActivities: z.array(z.string()).default([]),
  possibleBarrierCategories: z.array(
    z.enum([
      'mobility',
      'vision',
      'hearing',
      'communication',
      'memory_or_routine',
      'environmental_accessibility',
      'information_access',
      'other',
    ])
  ).default([]),
  impactAreas: z.array(
    z.enum([
      'independence',
      'social_participation',
      'community_participation',
      'daily_routine',
      'safety',
    ])
  ).default([]),
  safeSummary: z.string().nullable(),
  needsProfessionalConsideration: z.boolean().default(false),
  safetyFlag: z.enum(['none', 'needs_attention']).default('none'),
  createdAt: z.string(),
  updatedAt: z.string(),
});
