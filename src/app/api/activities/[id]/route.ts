import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ActivityService } from '@/services/activity.service';
import { successResponse, errorResponse } from '@/lib/api-response';

const UpdateActivitySchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().optional(),
  importance: z.enum(['very_important', 'important', 'somewhat_important']).optional(),
  currentlyRegular: z.enum(['yes', 'sometimes', 'rarely']).optional(),
  currentlyEasy: z.enum(['yes', 'sometimes_difficult', 'often_difficult']).optional(),
  notes: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(request);
    const activityId = params.id;
    const json = await request.json();
    const parseResult = UpdateActivitySchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid update payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const updated = await ActivityService.updateActivity(
      session.userId,
      activityId,
      parseResult.data
    );

    if (!updated) {
      return errorResponse('Activity not found or unauthorized', 'NOT_FOUND', 404);
    }

    return successResponse(updated);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/activities/[id] PATCH] Error:', error);
    return errorResponse('Failed to update activity', 'ACTIVITY_UPDATE_ERROR', 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await requireAuth(request);
    const activityId = params.id;

    const deleted = await ActivityService.deleteActivity(session.userId, activityId);

    if (!deleted) {
      return errorResponse('Activity not found or unauthorized', 'NOT_FOUND', 404);
    }

    return successResponse({ message: 'Activity deleted successfully' });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/activities/[id] DELETE] Error:', error);
    return errorResponse('Failed to delete activity', 'ACTIVITY_DELETE_ERROR', 500);
  }
}
