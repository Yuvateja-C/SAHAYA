import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ConversationService } from '@/services/conversation.service';
import { successResponse, errorResponse } from '@/lib/api-response';

const CompleteSessionSchema = z.object({
  sessionId: z.string().min(1),
  sessionUpdate: z.object({
    status: z.string().optional(),
    conversationState: z.string().optional(),
    activityFocus: z.string().optional(),
    safeSummary: z.string().nullable().optional(),
    turnsCount: z.number().optional(),
  }),
  signal: z.object({
    id: z.string().optional(),
    activity: z.object({
      name: z.string().min(1),
      changeType: z.enum(['reduced', 'stopped', 'changed', 'unknown']),
    }),
    reportedDifficulty: z.string().nullable().optional(),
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
    safeSummary: z.string().nullable().optional(),
    needsProfessionalConsideration: z.boolean().default(false),
    safetyFlag: z.enum(['none', 'needs_attention']).default('none'),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = CompleteSessionSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid completion payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const { sessionId, sessionUpdate, signal } = parseResult.data;

    const savedSignal = await ConversationService.completeSessionAndSaveSignal(
      session.userId,
      sessionId,
      sessionUpdate,
      signal
    );

    return successResponse(savedSignal);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/conversation/complete] Error:', error);
    return errorResponse('Failed to complete session and save signal', 'SESSION_COMPLETE_ERROR', 500);
  }
}
