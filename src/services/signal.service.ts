import { prisma } from '@/lib/db/prisma';
import { LifeChangeSignal } from '@/types';

/**
 * ============================================================================
 * Life Change Signal Service (PostgreSQL + Prisma)
 * ============================================================================
 * Strictly enforces user ownership boundary: WHERE userId = authenticatedUserId
 */

export class SignalService {
  /**
   * Get all LifeChangeSignals for authenticated user
   */
  static async getSignals(userId: string): Promise<LifeChangeSignal[]> {
    const signals = await prisma.lifeChangeSignal.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return signals.map((s: any) => ({
      id: s.id,
      userId: s.userId,
      sourceSessionId: s.sourceSessionId,
      activity: {
        name: s.activityName,
        changeType: s.changeType as any,
      },
      reportedDifficulty: s.reportedDifficulty,
      wasEasierBefore:
        s.wasEasierBefore === 'true'
          ? (true as const)
          : s.wasEasierBefore === 'false'
          ? (false as const)
          : ('unknown' as const),
      relatedActivities: (s.relatedActivities as string[]) || [],
      possibleBarrierCategories: (s.possibleBarrierCategories as any[]) || [],
      impactAreas: (s.impactAreas as any[]) || [],
      safeSummary: s.safeSummary,
      needsProfessionalConsideration: s.needsProfessionalConsideration,
      safetyFlag: s.safetyFlag as any,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    }));
  }

  /**
   * Get a single LifeChangeSignal by ID (strictly isolated to owner)
   */
  static async getSignalById(userId: string, signalId: string): Promise<LifeChangeSignal | null> {
    const s = await prisma.lifeChangeSignal.findFirst({
      where: { id: signalId, userId },
    });

    if (!s) return null;

    return {
      id: s.id,
      userId: s.userId,
      sourceSessionId: s.sourceSessionId,
      activity: {
        name: s.activityName,
        changeType: s.changeType as any,
      },
      reportedDifficulty: s.reportedDifficulty,
      wasEasierBefore:
        s.wasEasierBefore === 'true'
          ? (true as const)
          : s.wasEasierBefore === 'false'
          ? (false as const)
          : ('unknown' as const),
      relatedActivities: (s.relatedActivities as string[]) || [],
      possibleBarrierCategories: (s.possibleBarrierCategories as any[]) || [],
      impactAreas: (s.impactAreas as any[]) || [],
      safeSummary: s.safeSummary,
      needsProfessionalConsideration: s.needsProfessionalConsideration,
      safetyFlag: s.safetyFlag as any,
      createdAt: s.createdAt.toISOString(),
      updatedAt: s.updatedAt.toISOString(),
    };
  }
}
