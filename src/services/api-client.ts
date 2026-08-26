import {
  UserDocument,
  UserProfile,
  ValuedActivity,
  ConsentRecord,
  ConversationSession,
  ConversationMessage,
  LifeChangeSignal,
  TimelineEntry,
  StructuredConversationResponse,
} from '@/types';

/**
 * ============================================================================
 * SAHAYA Client API Service
 * ============================================================================
 * Standard HTTP client connecting UI components directly to authenticated
 * server API routes (/api/*). Uses secure HTTP-only cookies automatically.
 */

async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<{ success: boolean; data?: T; error?: { message: string; code?: string } }> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || { message: 'An unexpected request error occurred' },
      };
    }

    return {
      success: true,
      data: json.data as T,
    };
  } catch (err: any) {
    return {
      success: false,
      error: { message: err.message || 'Network request failed. Please check your connection.' },
    };
  }
}

export const apiClient = {
  // Auth
  async login(email: string, pass: string) {
    return apiFetch<{ user: UserDocument; profile: UserProfile | null }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass }),
    });
  },

  async register(email: string, pass: string, displayName?: string) {
    return apiFetch<{ user: UserDocument; profile: UserProfile | null }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password: pass, displayName }),
    });
  },

  async logout() {
    return apiFetch<{ message: string }>('/api/auth/logout', {
      method: 'POST',
    });
  },

  async getSession() {
    return apiFetch<{ user: UserDocument | null; profile: UserProfile | null }>('/api/auth/session', {
      method: 'GET',
    });
  },

  // Profile
  async getProfile() {
    const res = await apiFetch<UserProfile>('/api/profile', { method: 'GET' });
    return res.data || null;
  },

  async saveProfile(profile: Partial<UserProfile>) {
    const res = await apiFetch<UserProfile>('/api/profile', {
      method: 'POST',
      body: JSON.stringify(profile),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to save profile');
    return res.data!;
  },

  // Onboarding
  async completeOnboarding(
    profile: UserProfile,
    activities: ValuedActivity[],
    consent: ConsentRecord
  ) {
    const res = await apiFetch<{ user: UserDocument; profile: UserProfile }>(
      '/api/onboarding/complete',
      {
        method: 'POST',
        body: JSON.stringify({ profile, activities, consent }),
      }
    );
    if (!res.success) throw new Error(res.error?.message || 'Failed to complete onboarding');
    return res.data!;
  },

  // Activities
  async getActivities(): Promise<ValuedActivity[]> {
    const res = await apiFetch<ValuedActivity[]>('/api/activities', { method: 'GET' });
    return res.data || [];
  },

  async createActivity(activity: Partial<ValuedActivity>): Promise<ValuedActivity> {
    const res = await apiFetch<ValuedActivity>('/api/activities', {
      method: 'POST',
      body: JSON.stringify(activity),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to create activity');
    return res.data!;
  },

  async updateActivity(id: string, activity: Partial<ValuedActivity>): Promise<ValuedActivity> {
    const res = await apiFetch<ValuedActivity>(`/api/activities/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(activity),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to update activity');
    return res.data!;
  },

  async deleteActivity(id: string): Promise<void> {
    const res = await apiFetch<{ message: string }>(`/api/activities/${id}`, {
      method: 'DELETE',
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to delete activity');
  },

  // Conversation Sessions & Messages
  async initSession(sessionId: string): Promise<ConversationSession> {
    const res = await apiFetch<ConversationSession>('/api/conversation/sessions', {
      method: 'POST',
      body: JSON.stringify({ sessionId }),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to initialize session');
    return res.data!;
  },

  async saveMessage(sessionId: string, message: ConversationMessage): Promise<ConversationMessage> {
    const res = await apiFetch<ConversationMessage>('/api/conversation/messages', {
      method: 'POST',
      body: JSON.stringify({ sessionId, message }),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to save message');
    return res.data!;
  },

  async completeSessionAndSaveSignal(
    sessionId: string,
    sessionUpdate: Partial<ConversationSession>,
    signal: LifeChangeSignal
  ): Promise<LifeChangeSignal> {
    const res = await apiFetch<LifeChangeSignal>('/api/conversation/complete', {
      method: 'POST',
      body: JSON.stringify({ sessionId, sessionUpdate, signal }),
    });
    if (!res.success) throw new Error(res.error?.message || 'Failed to complete session');
    return res.data!;
  },

  // Life Change Signals
  async getSignals(signalId?: string): Promise<LifeChangeSignal[]> {
    const url = signalId ? `/api/signals?id=${encodeURIComponent(signalId)}` : '/api/signals';
    const res = await apiFetch<LifeChangeSignal[] | LifeChangeSignal>(url, { method: 'GET' });
    if (!res.success || !res.data) return [];
    return Array.isArray(res.data) ? res.data : [res.data];
  },

  // Timeline
  async getTimeline(): Promise<TimelineEntry[]> {
    const res = await apiFetch<TimelineEntry[]>('/api/timeline?mode=raw_entries', { method: 'GET' });
    return res.data || [];
  },

  async getTimelineAnalysis(window: 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'ALL_TIME' = 'ALL_TIME') {
    const res = await apiFetch<import('@/lib/longitudinal').LongitudinalAnalysisResult>(
      `/api/timeline?window=${encodeURIComponent(window)}`,
      { method: 'GET' }
    );
    if (!res.success || !res.data) {
      throw new Error(res.error?.message || 'Failed to fetch timeline analysis');
    }
    return res.data;
  },

  // Action & Support Navigator (Phase 6)
  async getActionNavigator(signalId?: string, status?: string) {
    const params = new URLSearchParams();
    if (signalId) params.set('signalId', signalId);
    if (status) params.set('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';

    const res = await apiFetch<{
      recommendations: import('@/types').ActionRecommendation[];
      hasActionableSignals: boolean;
      emptyReason: 'NO_SIGNALS' | 'NO_ACTIONABLE_BARRIERS' | 'ALL_DISMISSED' | null;
      actionPlan: import('@/types').UserActionPlanItem[];
    }>(`/api/actions${qs}`, { method: 'GET' });

    if (!res.success || !res.data) {
      throw new Error(res.error?.message || 'Failed to fetch action recommendations');
    }
    return res.data;
  },

  async saveAction(item: {
    actionKey: string;
    title: string;
    category: string;
    priority?: string;
    status?: string;
    reason: string;
    suggestedSteps?: string[];
    activityName?: string;
    sourceSignalId?: string;
  }) {
    const res = await apiFetch<import('@/types').UserActionPlanItem>('/api/actions', {
      method: 'POST',
      body: JSON.stringify(item),
    });
    if (!res.success || !res.data) {
      throw new Error(res.error?.message || 'Failed to save action plan item');
    }
    return res.data;
  },

  async updateActionStatus(id: string, status: import('@/types').ActionPlanStatus) {
    const res = await apiFetch<import('@/types').UserActionPlanItem>(`/api/actions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (!res.success || !res.data) {
      throw new Error(res.error?.message || 'Failed to update action status');
    }
    return res.data;
  },

  async deleteAction(id: string) {
    const res = await apiFetch<{ message: string }>(`/api/actions/${id}`, {
      method: 'DELETE',
    });
    if (!res.success) {
      throw new Error(res.error?.message || 'Failed to delete action item');
    }
  },
};


