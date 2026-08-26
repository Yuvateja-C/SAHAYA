import { prisma } from '@/lib/db/prisma';
import { TimelineEntry, LifeChangeSignal } from '@/types';
import {
  analyzeUserTimeline,
  LongitudinalAnalysisResult,
  TimeWindow,
} from '@/lib/longitudinal';

/**
 * ============================================================================
 * Timeline Service (PostgreSQL + Prisma)
 * ============================================================================
 * Strictly enforces user ownership boundary: WHERE userId = authenticatedUserId
 */

export class TimelineService {
  /**
   * Deterministically analyzes and derives the longitudinal personal timeline
   * for the authenticated user using only real PostgreSQL records.
   */
  static async getLongitudinalAnalysis(
    userId: string,
    timeWindow: TimeWindow = 'ALL_TIME'
  ): Promise<LongitudinalAnalysisResult> {
    // 1. Fetch authenticated user's real LifeChangeSignals (indexed by userId, createdAt)
    const rawSignals = await prisma.lifeChangeSignal.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    const domainSignals: LifeChangeSignal[] = rawSignals.map((s: any) => ({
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

    // 2. Run deterministic Longitudinal Change Engine
    return analyzeUserTimeline(domainSignals, {
      timeWindow,
      userId,
      now: new Date(),
    });
  }

  /**
   * Get all explicit timeline entries for authenticated user
   */
  static async getTimeline(userId: string): Promise<TimelineEntry[]> {
    const entries = await prisma.timelineEntry.findMany({
      where: { userId },
      orderBy: { eventDate: 'desc' },
    });

    return entries.map((e: any) => ({
      id: e.id,
      userId: e.userId,
      eventType: e.eventType as any,
      eventDate: e.eventDate.toISOString(),
      title: e.title,
      description: e.description,
      relatedActivityId: e.relatedActivityId || undefined,
      relatedSignalId: e.relatedSignalId || undefined,
      metadata: (e.metadata as Record<string, any>) || undefined,
      createdAt: e.createdAt.toISOString(),
    }));
  }

  /**
   * Add a new timeline entry
   */
  static async addTimelineEntry(
    userId: string,
    entry: {
      id?: string;
      eventType: string;
      eventDate?: string;
      title: string;
      description: string;
      relatedActivityId?: string;
      relatedSignalId?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<TimelineEntry> {
    const created = await prisma.timelineEntry.create({
      data: {
        ...(entry.id ? { id: entry.id } : {}),
        userId,
        eventType: entry.eventType,
        eventDate: entry.eventDate ? new Date(entry.eventDate) : new Date(),
        title: entry.title,
        description: entry.description,
        relatedActivityId: entry.relatedActivityId || null,
        relatedSignalId: entry.relatedSignalId || null,
        metadata: entry.metadata || {},
      },
    });

    return {
      id: created.id,
      userId: created.userId,
      eventType: created.eventType as any,
      eventDate: created.eventDate.toISOString(),
      title: created.title,
      description: created.description,
      relatedActivityId: created.relatedActivityId || undefined,
      relatedSignalId: created.relatedSignalId || undefined,
      metadata: (created.metadata as Record<string, any>) || undefined,
      createdAt: created.createdAt.toISOString(),
    };
  }
}
