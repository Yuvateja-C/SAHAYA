import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ConversationService } from '@/services/conversation.service';
import { successResponse, errorResponse } from '@/lib/api-response';

const SessionInitSchema = z.object({
  sessionId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = SessionInitSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse('Valid sessionId is required', 'VALIDATION_ERROR', 400);
    }

    const conversationSession = await ConversationService.getOrCreateSession(
      session.userId,
      parseResult.data.sessionId
    );

    return successResponse(conversationSession);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/conversation/sessions] Error:', error);
    return errorResponse('Failed to initialize session', 'SESSION_INIT_ERROR', 500);
  }
}
