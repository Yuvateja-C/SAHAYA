import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ActivityService } from '@/services/activity.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

const CreateActivitySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1, 'Activity name is required'),
  category: z.string().optional(),
  isCustom: z.boolean().optional(),
  importance: z.enum(['very_important', 'important', 'somewhat_important']).optional(),
  currentlyRegular: z.enum(['yes', 'sometimes', 'rarely']).optional(),
  currentlyEasy: z.enum(['yes', 'sometimes_difficult', 'often_difficult']).optional(),
  notes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const activities = await ActivityService.getActivities(session.userId);
    return successResponse(activities);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/activities GET] Error:', error);
    return errorResponse('Failed to fetch activities', 'ACTIVITIES_FETCH_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = CreateActivitySchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid activity payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const created = await ActivityService.createActivity(session.userId, parseResult.data);
    return successResponse(created, 201);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/activities POST] Error:', error);
    return errorResponse('Failed to create activity', 'ACTIVITY_CREATE_ERROR', 500);
  }
}
