/**
 * ============================================================================
 * SAHAYA - Voice-First AI Life Change Navigator for Older Adults
 * Core Domain Models & Shared TypeScript Interfaces
 * ============================================================================
 * IMPORTANT SAFETY BOUNDARY:
 * SAHAYA is NOT a medical or diagnostic tool. Models strictly represent
 * user-reported life changes, valued activities, barriers, and support pathways.
 */

export type CommunicationPreference = 'mostly_speaking' | 'mostly_typing' | 'both';

export type ActivityRegularity = 'yes' | 'sometimes' | 'rarely';

export type ActivityEase = 'yes' | 'sometimes_difficult' | 'often_difficult';

export type ActivityImportance = 'very_important' | 'important' | 'somewhat_important';

export type ChangeOnset = 'sudden' | 'gradual' | 'intermittent' | 'unknown';

export type ChangeType = 'reduced' | 'stopped' | 'changed' | 'unknown';

export type ConversationState =
  | 'START'
  | 'ACTIVITY_IDENTIFIED'
  | 'DIFFICULTY_EXPLORATION'
  | 'PREVIOUS_ABILITY_CHECK'
  | 'RELATED_ACTIVITY_CHECK'
  | 'IMPACT_EXPLORATION'
  | 'READY_TO_SUMMARIZE'
  | 'COMPLETED';

export type BarrierCategory =
  | 'mobility'
  | 'vision'
  | 'hearing'
  | 'communication'
  | 'memory_or_routine'
  | 'environmental_accessibility'
  | 'information_access'
  | 'other';

export type ImpactArea =
  | 'independence'
  | 'social_participation'
  | 'community_participation'
  | 'daily_routine'
  | 'safety';

export type TimelineEventType =
  | 'activity_stopped'
  | 'frequency_reduced'
  | 'barrier_identified'
  | 'pathway_explored'
  | 'milestone_celebrated';

// 1. Root User Document (PostgreSQL: users table)
export interface UserDocument {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL?: string | null;
  createdAt: string;
  updatedAt: string;
  onboardingCompleted: boolean;
  onboardingCompletedAt?: string | null;
}

// 2. User Profile (PostgreSQL: user_profiles table)
export interface UserProfile {
  preferredName: string;
  communicationPreference: CommunicationPreference;
  largeTextEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

// 3. Consent Record (PostgreSQL: consent_records table)
export interface ConsentRecord {
  id: string;
  consentType: 'data_processing_and_ai_analysis';
  accepted: boolean;
  policyVersion: string;
  acceptedAt: string;
}

// 4. Valued Activity & Personal Baseline (PostgreSQL: valued_activities table)
export interface ValuedActivity {
  id: string;
  name: string;
  category: string;
  isCustom: boolean;
  importance: ActivityImportance;
  currentlyRegular: ActivityRegularity;
  currentlyEasy: ActivityEase;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

// 5. Conversation Session (PostgreSQL: conversation_sessions table)
export interface ConversationSession {
  id: string;
  userId: string;
  status: 'in_progress' | 'completed' | 'cancelled';
  conversationState: ConversationState;
  startedAt: string;
  completedAt?: string | null;
  turnsCount: number;
  activityFocus?: string | null;
  safeSummary?: string | null;
  createdAt: string;
  updatedAt: string;
}

// 6. Conversation Message (PostgreSQL: conversation_messages table)
export interface ConversationMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  inputMethod?: 'voice' | 'text';
  timestamp: string;
  safetyFlag?: 'none' | 'needs_attention';
}

// 7. Structured AI Output (Validated response from Gemini API)
export interface StructuredConversationResponse {
  conversationState: ConversationState;
  assistantMessage: string;
  nextQuestion: string | null;
  activity: {
    name: string;
    changeType: ChangeType;
  } | null;
  reportedDifficulty: string | null;
  wasEasierBefore: boolean | 'unknown';
  relatedActivities: string[];
  possibleBarrierCategories: BarrierCategory[];
  impactAreas: ImpactArea[];
  informationCompleteness: {
    activityKnown: boolean;
    changeKnown: boolean;
    difficultyKnown: boolean;
    previousAbilityKnown: boolean;
    enoughInformation: boolean;
  };
  shouldComplete: boolean;
  safeSummary: string | null;
  needsProfessionalConsideration: boolean;
  safetyFlag: 'none' | 'needs_attention';
}

// 8. Life Change Signal (PostgreSQL: life_change_signals table)
export interface LifeChangeSignal {
  id: string;
  userId: string;
  sourceSessionId: string;
  activity: {
    name: string;
    changeType: ChangeType;
  };
  reportedDifficulty: string | null;
  wasEasierBefore: boolean | 'unknown';
  relatedActivities: string[];
  possibleBarrierCategories: BarrierCategory[];
  impactAreas: ImpactArea[];
  safeSummary: string | null;
  needsProfessionalConsideration: boolean;
  safetyFlag: 'none' | 'needs_attention';
  createdAt: string;
  updatedAt: string;
}

// 9. Timeline Entry (PostgreSQL: timeline_entries table)
export interface TimelineEntry {
  id: string;
  userId: string;
  eventType: TimelineEventType;
  eventDate: string;
  title: string;
  description: string;
  relatedActivityId?: string | null;
  relatedSignalId?: string | null;
  metadata?: Record<string, any>;
  createdAt: string;
}

// 10. Safety Guardrail Audit Model
export interface SafetyBoundaryAudit {
  id: string;
  timestamp: string;
  inputPrompt: string;
  outputResponse: string;
  verifiedNonDiagnostic: boolean;
  disclaimerAppended: boolean;
  flaggedMedicalTerms: string[];
}

// 11. Phase 6 Action & Support Navigator Types
export type ActionCategory =
  | 'ACCESSIBILITY'
  | 'ENVIRONMENT'
  | 'ROUTINE'
  | 'SOCIAL_SUPPORT'
  | 'COMMUNICATION'
  | 'INFORMATION_ACCESS'
  | 'PROFESSIONAL_DISCUSSION'
  | 'SELF_ADVOCACY'
  | 'ACTIVITY_ADAPTATION';

export type ActionPriority = 'HIGH' | 'MEDIUM' | 'LOW';

export type ActionPlanStatus = 'SUGGESTED' | 'SAVED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISMISSED';

export interface ActionRecommendation {
  actionKey: string;
  title: string;
  category: ActionCategory;
  priority: ActionPriority;
  priorityLabel: string;
  reason: string;
  suggestedSteps: string[];
  activityName: string;
  sourceSignalId: string;
  isDismissed?: boolean;
  isSaved?: boolean;
  savedStatus?: ActionPlanStatus;
  savedItemId?: string;
}

export interface UserActionPlanItem {
  id: string;
  userId: string;
  sourceSignalId?: string | null;
  actionKey: string;
  title: string;
  category: ActionCategory;
  priority: ActionPriority;
  status: ActionPlanStatus;
  reason: string;
  suggestedSteps: string[];
  activityName?: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt?: string | null;
}

