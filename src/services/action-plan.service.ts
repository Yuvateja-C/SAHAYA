import { prisma } from '@/lib/db/prisma';
import {
  LifeChangeSignal,
  ValuedActivity,
  UserActionPlanItem,
  ActionPlanStatus,
  ActionPriority,
  ActionCategory,
} from '@/types';
import { generateActionRecommendations, GenerateActionsResult } from '@/lib/action-engine';
import { analyzeUserTimeline } from '@/lib/longitudinal';

/**
 * ============================================================================
 * Action Plan Service (PostgreSQL + Prisma)
 * ============================================================================
 * Strictly enforces user ownership boundary: WHERE userId = authenticatedUserId
 */

export class ActionPlanService {
  /**
   * Generates deterministic recommendations for authenticated user
   */
  static async getRecommendations(
    userId: string,
    targetSignalId?: string
  ): Promise<GenerateActionsResult> {
    // 1. Fetch real signals, baseline activities, and saved action plan items
    const [rawSignals, rawActivities, rawSavedItems] = await Promise.all([
      prisma.lifeChangeSignal.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.valuedActivity.findMany({
        where: { userId },
      }),
      prisma.userActionPlanItem.findMany({
        where: { userId },
      }),
    ]);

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

    const domainActivities: ValuedActivity[] = rawActivities.map((a: any) => ({
      id: a.id,
      name: a.name,
      category: a.category,
      isCustom: a.isCustom,
      importance: a.importance as any,
      currentlyRegular: a.currentlyRegular as any,
      currentlyEasy: a.currentlyEasy as any,
      notes: a.notes || undefined,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    }));

    const domainSavedItems: UserActionPlanItem[] = rawSavedItems.map((item: any) => ({
      id: item.id,
      userId: item.userId,
      sourceSignalId: item.sourceSignalId || undefined,
      actionKey: item.actionKey,
      title: item.title,
      category: item.category as ActionCategory,
      priority: item.priority as ActionPriority,
      status: item.status as ActionPlanStatus,
      reason: item.reason,
      suggestedSteps: (item.suggestedSteps as string[]) || [],
      activityName: item.activityName || undefined,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
    }));

    // 2. Compute longitudinal patterns
    const longitudinal = analyzeUserTimeline(domainSignals, { userId });

    // 3. Generate recommendations
    return generateActionRecommendations(
      domainSignals,
      domainActivities,
      domainSavedItems,
      {
        signalId: targetSignalId,
        longitudinalPatterns: longitudinal.patterns,
        userId,
      }
    );
  }

  /**
   * Retrieves saved action plan items for authenticated user
   */
  static async getActionPlan(
    userId: string,
    statusFilter?: string
  ): Promise<UserActionPlanItem[]> {
    const whereClause: any = { userId };
    if (statusFilter && statusFilter !== 'ALL') {
      whereClause.status = statusFilter;
    } else {
      whereClause.status = { not: 'DISMISSED' };
    }

    const items = await prisma.userActionPlanItem.findMany({
      where: whereClause,
      orderBy: { updatedAt: 'desc' },
    });

    return items.map((item: any) => ({
      id: item.id,
      userId: item.userId,
      sourceSignalId: item.sourceSignalId || undefined,
      actionKey: item.actionKey,
      title: item.title,
      category: item.category as ActionCategory,
      priority: item.priority as ActionPriority,
      status: item.status as ActionPlanStatus,
      reason: item.reason,
      suggestedSteps: (item.suggestedSteps as string[]) || [],
      activityName: item.activityName || undefined,
      createdAt: item.createdAt.toISOString(),
      updatedAt: item.updatedAt.toISOString(),
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
    }));
  }

  /**
   * Saves or updates an action plan item (guaranteeing no duplicate active saves)
   */
  static async saveActionItem(
    userId: string,
    data: {
      actionKey: string;
      title: string;
      category: string;
      priority: string;
      status?: ActionPlanStatus;
      reason: string;
      suggestedSteps?: string[];
      activityName?: string;
      sourceSignalId?: string;
    }
  ): Promise<UserActionPlanItem> {
    const now = new Date();
    const targetStatus = data.status || 'SAVED';

    // Check if an item with same actionKey & sourceSignalId already exists for this user
    const existing = await prisma.userActionPlanItem.findFirst({
      where: {
        userId,
        actionKey: data.actionKey,
        ...(data.sourceSignalId ? { sourceSignalId: data.sourceSignalId } : {}),
      },
    });

    if (existing) {
      const updated = await prisma.userActionPlanItem.update({
        where: { id: existing.id },
        data: {
          status: targetStatus,
          reason: data.reason || existing.reason,
          suggestedSteps: (data.suggestedSteps as any) ?? (existing.suggestedSteps as any),
          completedAt: targetStatus === 'COMPLETED' ? now : null,
          updatedAt: now,
        },
      });

      return {
        id: updated.id,
        userId: updated.userId,
        sourceSignalId: updated.sourceSignalId || undefined,
        actionKey: updated.actionKey,
        title: updated.title,
        category: updated.category as ActionCategory,
        priority: updated.priority as ActionPriority,
        status: updated.status as ActionPlanStatus,
        reason: updated.reason,
        suggestedSteps: (updated.suggestedSteps as string[]) || [],
        activityName: updated.activityName || undefined,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
        completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
      };
    }

    const created = await prisma.userActionPlanItem.create({
      data: {
        userId,
        sourceSignalId: data.sourceSignalId || null,
        actionKey: data.actionKey,
        title: data.title,
        category: data.category,
        priority: data.priority || 'MEDIUM',
        status: targetStatus,
        reason: data.reason,
        suggestedSteps: data.suggestedSteps || [],
        activityName: data.activityName || null,
        createdAt: now,
        updatedAt: now,
        completedAt: targetStatus === 'COMPLETED' ? now : null,
      },
    });

    return {
      id: created.id,
      userId: created.userId,
      sourceSignalId: created.sourceSignalId || undefined,
      actionKey: created.actionKey,
      title: created.title,
      category: created.category as ActionCategory,
      priority: created.priority as ActionPriority,
      status: created.status as ActionPlanStatus,
      reason: created.reason,
      suggestedSteps: (created.suggestedSteps as string[]) || [],
      activityName: created.activityName || undefined,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
      completedAt: created.completedAt ? created.completedAt.toISOString() : null,
    };
  }

  /**
   * Updates status of an action plan item (e.g. SAVED -> IN_PROGRESS -> COMPLETED)
   */
  static async updateActionStatus(
    userId: string,
    itemId: string,
    status: ActionPlanStatus
  ): Promise<UserActionPlanItem | null> {
    const existing = await prisma.userActionPlanItem.findFirst({
      where: { id: itemId, userId },
    });

    if (!existing) return null;

    const now = new Date();
    const updated = await prisma.userActionPlanItem.update({
      where: { id: itemId },
      data: {
        status,
        completedAt: status === 'COMPLETED' ? now : null,
        updatedAt: now,
      },
    });

    return {
      id: updated.id,
      userId: updated.userId,
      sourceSignalId: updated.sourceSignalId || undefined,
      actionKey: updated.actionKey,
      title: updated.title,
      category: updated.category as ActionCategory,
      priority: updated.priority as ActionPriority,
      status: updated.status as ActionPlanStatus,
      reason: updated.reason,
      suggestedSteps: (updated.suggestedSteps as string[]) || [],
      activityName: updated.activityName || undefined,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
    };
  }

  /**
   * Deletes an action plan item (scoped strictly to owner)
   */
  static async deleteActionItem(userId: string, itemId: string): Promise<boolean> {
    const deleted = await prisma.userActionPlanItem.deleteMany({
      where: { id: itemId, userId },
    });
    return deleted.count > 0;
  }
}
