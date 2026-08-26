import {
  ActionCategory,
  ActionPriority,
  ActionPlanStatus,
  ActionRecommendation,
  UserActionPlanItem,
  LifeChangeSignal,
  ValuedActivity,
} from '@/types';
import { PatternSummary } from '@/lib/longitudinal';

/**
 * ============================================================================
 * SAHAYA - Action Engine Types
 * ============================================================================
 */

export interface ActionTemplate {
  actionKey: string;
  category: ActionCategory;
  title: string;
  defaultSteps: string[];
  applicableBarriers: string[];
  applicableImpacts: string[];
  requiresContinuingPattern?: boolean;
}

export interface ActionEngineContext {
  signal: LifeChangeSignal;
  userActivities: ValuedActivity[];
  allUserSignals: LifeChangeSignal[];
  longitudinalPatterns?: PatternSummary[];
  savedActionKeys: Set<string>;
  dismissedActionKeys: Set<string>;
}

export interface GenerateActionsResult {
  recommendations: ActionRecommendation[];
  hasActionableSignals: boolean;
  totalSignalsCount: number;
  emptyReason: 'NO_SIGNALS' | 'NO_ACTIONABLE_BARRIERS' | 'ALL_DISMISSED' | null;
}
