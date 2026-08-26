import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { TimelineService } from '@/services/timeline.service';
import { successResponse, errorResponse } from '@/lib/api-response';
import { TimeWindow } from '@/lib/longitudinal';

export const dynamic = 'force-dynamic';

const CreateTimelineEntrySchema = z.object({
  id: z.string().optional(),
  eventType: z.enum([
    'activity_stopped',
    'frequency_reduced',
    'barrier_identified',
    'pathway_explored',
    'milestone_celebrated',
  ]),
  eventDate: z.string().optional(),
  title: z.string().min(1),
  description: z.string().min(1),
  relatedActivityId: z.string().optional(),
  relatedSignalId: z.string().optional(),
  metadata: z.record(z.any()).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const windowParam = searchParams.get('window') as TimeWindow | null;
    const mode = searchParams.get('mode');

    if (mode === 'raw_entries') {
      const entries = await TimelineService.getTimeline(session.userId);
      return successResponse(entries);
    }

    const validWindow: TimeWindow =
      windowParam === 'LAST_7_DAYS' || windowParam === 'LAST_30_DAYS' || windowParam === 'ALL_TIME'
        ? windowParam
        : 'ALL_TIME';

    const analysis = await TimelineService.getLongitudinalAnalysis(session.userId, validWindow);
    return successResponse(analysis);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/timeline GET] Error:', error);
    return errorResponse('Failed to fetch timeline analysis', 'TIMELINE_FETCH_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = CreateTimelineEntrySchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid timeline entry payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const created = await TimelineService.addTimelineEntry(session.userId, parseResult.data);
    return successResponse(created, 201);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/timeline POST] Error:', error);
    return errorResponse('Failed to create timeline entry', 'TIMELINE_CREATE_ERROR', 500);
  }
}
