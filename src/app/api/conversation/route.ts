import { NextRequest } from 'next/server';
import { z } from 'zod';
import { getAIService } from '@/services/ai';
import { successResponse, errorResponse } from '@/lib/api-response';
import { ConversationMessage } from '@/types';
import { requireAuth } from '@/lib/auth/session';
import { UserService } from '@/services/user.service';

const ConversationTurnRequestSchema = z.object({
  sessionId: z.string().optional(),
  messages: z.array(
    z.object({
      id: z.string(),
      sessionId: z.string().optional(),
      role: z.enum(['user', 'assistant', 'system']),
      content: z.string(),
      inputMethod: z.enum(['voice', 'text']).optional(),
      timestamp: z.string(),
    })
  ).min(1, 'At least one message is required'),
  userContext: z
    .object({
      preferredName: z.string().optional(),
      communicationPreference: z.enum(['mostly_speaking', 'mostly_typing', 'both']).optional(),
    })
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = ConversationTurnRequestSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        'Invalid conversation payload: ' + parseResult.error.issues.map((i) => i.message).join(', '),
        'INVALID_INPUT',
        400
      );
    }

    const { messages, userContext: inputUserContext } = parseResult.data;

    // Load server-authenticated user context
    let resolvedUserContext = inputUserContext;
    const profile = await UserService.getUserProfile(session.userId);
    if (profile) {
      resolvedUserContext = {
        preferredName: profile.preferredName,
        communicationPreference: profile.communicationPreference,
        ...inputUserContext,
      };
    }

    const aiService = getAIService();

    const response = await aiService.processConversationTurn(
      messages as ConversationMessage[],
      resolvedUserContext
    );

    return successResponse(response);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }

    console.error('[API /api/conversation] Processing error:', error);

    if (
      error.message?.includes('GROQ_UNAVAILABLE') ||
      error.message?.includes('GEMINI_UNAVAILABLE') ||
      error.message?.includes('AI_UNAVAILABLE') ||
      error.message?.includes('API key') ||
      error.message?.includes('401') ||
      error.status === 401
    ) {
      return errorResponse(
        'SAHAYA is unable to authenticate with the AI service. Please ensure GROQ_API_KEY (or GEMINI_API_KEY) is added to your environment variables.',
        'AI_UNAVAILABLE',
        503
      );
    }

    const message = error.message || 'SAHAYA encountered an issue while processing your message. Please try again.';
    return errorResponse(
      message,
      'AI_PROCESSING_ERROR',
      500
    );
  }
}
