import { prisma } from '@/lib/db/prisma';
import { ConversationMessage, ConversationSession, LifeChangeSignal } from '@/types';

/**
 * ============================================================================
 * Conversation & Message Server-Side Service (PostgreSQL + Prisma)
 * ============================================================================
 * Strictly enforces user session ownership.
 */

export class ConversationService {
  /**
   * Get or create a conversation session for authenticated user
   */
  static async getOrCreateSession(userId: string, sessionId: string): Promise<ConversationSession> {
    const existing = await prisma.conversationSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (existing) {
      return {
        id: existing.id,
        userId: existing.userId,
        status: existing.status as any,
        conversationState: existing.conversationState as any,
        startedAt: existing.startedAt.toISOString(),
        completedAt: existing.completedAt ? existing.completedAt.toISOString() : null,
        turnsCount: existing.turnsCount,
        activityFocus: existing.activityFocus || null,
        safeSummary: existing.safeSummary || null,
        createdAt: existing.createdAt.toISOString(),
        updatedAt: existing.updatedAt.toISOString(),
      };
    }

    // Create new session
    const created = await prisma.conversationSession.create({
      data: {
        id: sessionId,
        userId,
        status: 'in_progress',
        conversationState: 'START',
        startedAt: new Date(),
        turnsCount: 0,
      },
    });

    return {
      id: created.id,
      userId: created.userId,
      status: created.status as any,
      conversationState: created.conversationState as any,
      startedAt: created.startedAt.toISOString(),
      completedAt: null,
      turnsCount: created.turnsCount,
      activityFocus: null,
      safeSummary: null,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  /**
   * Save a message to a session (verifying session ownership)
   */
  static async saveMessage(
    userId: string,
    sessionId: string,
    message: {
      id?: string;
      role: 'user' | 'assistant' | 'system';
      content: string;
      inputMethod?: 'voice' | 'text';
      timestamp?: string;
      safetyFlag?: 'none' | 'needs_attention';
    }
  ): Promise<ConversationMessage> {
    // 1. Verify session ownership
    const session = await prisma.conversationSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) {
      // Create session if it didn't exist yet
      await prisma.conversationSession.create({
        data: {
          id: sessionId,
          userId,
          status: 'in_progress',
          conversationState: 'START',
          startedAt: message.timestamp ? new Date(message.timestamp) : new Date(),
          turnsCount: 0,
        },
      });
    }

    const timestampDate = message.timestamp ? new Date(message.timestamp) : new Date();

    const created = await prisma.conversationMessage.create({
      data: {
        ...(message.id ? { id: message.id } : {}),
        sessionId,
        role: message.role,
        content: message.content,
        inputMethod: message.inputMethod || 'voice',
        timestamp: timestampDate,
        safetyFlag: message.safetyFlag || 'none',
      },
    });

    return {
      id: created.id,
      sessionId: created.sessionId,
      role: created.role as any,
      content: created.content,
      inputMethod: created.inputMethod as any,
      timestamp: created.timestamp.toISOString(),
      safetyFlag: created.safetyFlag as any,
    };
  }

  /**
   * Get all messages for a session (scoped to user's session)
   */
  static async getSessionMessages(userId: string, sessionId: string): Promise<ConversationMessage[]> {
    const session = await prisma.conversationSession.findFirst({
      where: { id: sessionId, userId },
    });

    if (!session) return [];

    const messages = await prisma.conversationMessage.findMany({
      where: { sessionId },
      orderBy: { timestamp: 'asc' },
    });

    return messages.map((m: any) => ({
      id: m.id,
      sessionId: m.sessionId,
      role: m.role as any,
      content: m.content,
      inputMethod: m.inputMethod as any,
      timestamp: m.timestamp.toISOString(),
      safetyFlag: m.safetyFlag as any,
    }));
  }

  /**
   * Atomically complete a session and persist the derived LifeChangeSignal
   */
  static async completeSessionAndSaveSignal(
    userId: string,
    sessionId: string,
    sessionUpdate: {
      status?: string;
      conversationState?: string;
      activityFocus?: string;
      safeSummary?: string | null;
      turnsCount?: number;
    },
    signalData: {
      id?: string;
      activity: { name: string; changeType: string };
      reportedDifficulty?: string | null;
      wasEasierBefore: boolean | string;
      relatedActivities?: string[];
      possibleBarrierCategories?: string[];
      impactAreas?: string[];
      safeSummary?: string | null;
      needsProfessionalConsideration?: boolean;
      safetyFlag?: string;
    }
  ): Promise<LifeChangeSignal> {
    const now = new Date();

    return prisma.$transaction(async (tx: any) => {
      // 1. Update session status
      await tx.conversationSession.updateMany({
        where: { id: sessionId, userId },
        data: {
          status: sessionUpdate.status || 'completed',
          conversationState: sessionUpdate.conversationState || 'COMPLETED',
          completedAt: now,
          activityFocus: sessionUpdate.activityFocus || signalData.activity.name,
          safeSummary: sessionUpdate.safeSummary || signalData.safeSummary || null,
          turnsCount: sessionUpdate.turnsCount,
          updatedAt: now,
        },
      });

      // 2. Persist LifeChangeSignal
      const wasEasierStr =
        typeof signalData.wasEasierBefore === 'boolean'
          ? String(signalData.wasEasierBefore)
          : signalData.wasEasierBefore || 'unknown';

      const signal = await tx.lifeChangeSignal.create({
        data: {
          ...(signalData.id ? { id: signalData.id } : {}),
          userId,
          sourceSessionId: sessionId,
          activityName: signalData.activity.name,
          changeType: signalData.activity.changeType,
          reportedDifficulty: signalData.reportedDifficulty || null,
          wasEasierBefore: wasEasierStr,
          relatedActivities: signalData.relatedActivities || [],
          possibleBarrierCategories: signalData.possibleBarrierCategories || [],
          impactAreas: signalData.impactAreas || [],
          safeSummary: signalData.safeSummary || null,
          needsProfessionalConsideration: signalData.needsProfessionalConsideration ?? false,
          safetyFlag: signalData.safetyFlag || 'none',
          createdAt: now,
          updatedAt: now,
        },
      });

      return {
        id: signal.id,
        userId: signal.userId,
        sourceSessionId: signal.sourceSessionId,
        activity: {
          name: signal.activityName,
          changeType: signal.changeType as any,
        },
        reportedDifficulty: signal.reportedDifficulty,
        wasEasierBefore:
          signal.wasEasierBefore === 'true'
            ? (true as const)
            : signal.wasEasierBefore === 'false'
            ? (false as const)
            : ('unknown' as const),
        relatedActivities: signal.relatedActivities as string[],
        possibleBarrierCategories: signal.possibleBarrierCategories as any[],
        impactAreas: signal.impactAreas as any[],
        safeSummary: signal.safeSummary,
        needsProfessionalConsideration: signal.needsProfessionalConsideration,
        safetyFlag: signal.safetyFlag as any,
        createdAt: signal.createdAt.toISOString(),
        updatedAt: signal.updatedAt.toISOString(),
      };
    });
  }
}
