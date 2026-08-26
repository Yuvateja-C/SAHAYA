import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ActionPlanService } from '@/services/action-plan.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

const SaveActionSchema = z.object({
  actionKey: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM'),
  status: z.enum(['SUGGESTED', 'SAVED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED']).default('SAVED'),
  reason: z.string().min(1),
  suggestedSteps: z.array(z.string()).optional(),
  activityName: z.string().optional(),
  sourceSignalId: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const signalId = searchParams.get('signalId') || undefined;
    const status = searchParams.get('status') || undefined;

    const [recommendationsResult, actionPlan] = await Promise.all([
      ActionPlanService.getRecommendations(session.userId, signalId),
      ActionPlanService.getActionPlan(session.userId, status),
    ]);

    return successResponse({
      recommendations: recommendationsResult.recommendations,
      hasActionableSignals: recommendationsResult.hasActionableSignals,
      emptyReason: recommendationsResult.emptyReason,
      actionPlan,
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/actions GET] Error:', error);
    return errorResponse('Failed to fetch action navigator data', 'ACTIONS_FETCH_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = SaveActionSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid action payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const saved = await ActionPlanService.saveActionItem(session.userId, parseResult.data);
    return successResponse(saved, 201);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/actions POST] Error:', error);
    return errorResponse('Failed to save action plan item', 'ACTION_SAVE_ERROR', 500);
  }
}
