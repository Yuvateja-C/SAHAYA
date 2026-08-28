import { NextRequest } from 'next/server';
import { requireAuth } from '@/lib/auth/session';
import { SignalService } from '@/services/signal.service';
import { getAIService } from '@/services/ai';
import { successResponse, errorResponse } from '@/lib/api-response';
import { ConversationMessage } from '@/types';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const signalId = searchParams.get('id');

    if (signalId) {
      const signal = await SignalService.getSignalById(session.userId, signalId);
      if (!signal) {
        return errorResponse('Life change signal not found or unauthorized', 'NOT_FOUND', 404);
      }
      return successResponse(signal);
    }

    const signals = await SignalService.getSignals(session.userId);
    return successResponse(signals);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/signals GET] Error:', error);
    return errorResponse('Failed to fetch signals', 'SIGNALS_FETCH_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);
    const body = await request.json();
    const { statement } = body;

    if (!statement || typeof statement !== 'string') {
      return errorResponse('Statement string is required', 'INVALID_INPUT', 400);
    }

    const aiService = getAIService();
    const singleTurn: ConversationMessage[] = [
      {
        id: `msg-${Date.now()}`,
        sessionId: 'direct-statement',
        role: 'user',
        content: statement.trim(),
        timestamp: new Date().toISOString(),
      },
    ];

    const extractionResponse = await aiService.processConversationTurn(singleTurn);
    return successResponse(extractionResponse);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/signals POST] Error:', error);
    if (
      error.message?.includes('GROQ_UNAVAILABLE') ||
      error.message?.includes('GEMINI_UNAVAILABLE') ||
      error.message?.includes('AI_UNAVAILABLE')
    ) {
      return errorResponse(
        'SAHAYA is unable to connect to the AI service right now. Please ensure your GROQ_API_KEY is configured in your server environment.',
        'AI_UNAVAILABLE',
        503
      );
    }
    return errorResponse(
      error.message || 'Internal Server Error during signal extraction',
      'SIGNAL_EXTRACTION_ERROR',
      500
    );
  }
}
