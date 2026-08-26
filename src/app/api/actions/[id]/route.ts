import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ActionPlanService } from '@/services/action-plan.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

const UpdateActionStatusSchema = z.object({
  status: z.enum(['SUGGESTED', 'SAVED', 'IN_PROGRESS', 'COMPLETED', 'DISMISSED']),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(request);
    const itemId = params.id;

    if (!itemId) {
      return errorResponse('Action item ID is required', 'INVALID_ID', 400);
    }

    const json = await request.json();
    const parseResult = UpdateActionStatusSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid status payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const updated = await ActionPlanService.updateActionStatus(
      session.userId,
      itemId,
      parseResult.data.status
    );

    if (!updated) {
      return errorResponse('Action plan item not found or unauthorized', 'NOT_FOUND', 404);
    }

    return successResponse(updated);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/actions/[id] PATCH] Error:', error);
    return errorResponse('Failed to update action status', 'ACTION_UPDATE_ERROR', 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(request);
    const itemId = params.id;

    if (!itemId) {
      return errorResponse('Action item ID is required', 'INVALID_ID', 400);
    }

    const deleted = await ActionPlanService.deleteActionItem(session.userId, itemId);

    if (!deleted) {
      return errorResponse('Action plan item not found or unauthorized', 'NOT_FOUND', 404);
    }

    return successResponse({ message: 'Action item removed successfully' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/actions/[id] DELETE] Error:', error);
    return errorResponse('Failed to delete action item', 'ACTION_DELETE_ERROR', 500);
  }
}
