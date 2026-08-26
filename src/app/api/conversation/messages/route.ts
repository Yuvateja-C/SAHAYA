import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { ConversationService } from '@/services/conversation.service';
import { successResponse, errorResponse } from '@/lib/api-response';

const SaveMessageSchema = z.object({
  sessionId: z.string().min(1),
  message: z.object({
    id: z.string().optional(),
    role: z.enum(['user', 'assistant', 'system']),
    content: z.string().min(1),
    inputMethod: z.enum(['voice', 'text']).optional(),
    timestamp: z.string().optional(),
    safetyFlag: z.enum(['none', 'needs_attention']).optional(),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = SaveMessageSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse('Invalid message payload', 'VALIDATION_ERROR', 400);
    }

    const { sessionId, message } = parseResult.data;
    const saved = await ConversationService.saveMessage(
      session.userId,
      sessionId,
      message
    );

    return successResponse(saved);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/conversation/messages] Error:', error);
    return errorResponse('Failed to persist message', 'MESSAGE_SAVE_ERROR', 500);
  }
}
