import { prisma } from '@/lib/db/prisma';
import { ValuedActivity } from '@/types';

/**
 * ============================================================================
 * Valued Activities Server-Side Service (PostgreSQL + Prisma)
 * ============================================================================
 * Strictly enforces user ownership boundary: WHERE userId = authenticatedUserId
 */

export class ActivityService {
  /**
   * Get all valued activities for the authenticated user
   */
  static async getActivities(userId: string): Promise<ValuedActivity[]> {
    const activities = await prisma.valuedActivity.findMany({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });

    return activities.map((a: any) => ({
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
  }

  /**
   * Create a new valued activity for user
   */
  static async createActivity(
    userId: string,
    data: {
      id?: string;
      name: string;
      category?: string;
      isCustom?: boolean;
      importance?: string;
      currentlyRegular?: string;
      currentlyEasy?: string;
      notes?: string;
    }
  ): Promise<ValuedActivity> {
    const created = await prisma.valuedActivity.create({
      data: {
        ...(data.id ? { id: data.id } : {}),
        userId,
        name: data.name.trim(),
        category: data.category || 'Everyday Routine',
        isCustom: data.isCustom ?? false,
        importance: data.importance || 'very_important',
        currentlyRegular: data.currentlyRegular || 'yes',
        currentlyEasy: data.currentlyEasy || 'yes',
        notes: data.notes || null,
      },
    });

    return {
      id: created.id,
      name: created.name,
      category: created.category,
      isCustom: created.isCustom,
      importance: created.importance as any,
      currentlyRegular: created.currentlyRegular as any,
      currentlyEasy: created.currentlyEasy as any,
      notes: created.notes || undefined,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  }

  /**
   * Update an existing activity (strictly enforces ownership)
   */
  static async updateActivity(
    userId: string,
    activityId: string,
    data: Partial<{
      name: string;
      category: string;
      importance: string;
      currentlyRegular: string;
      currentlyEasy: string;
      notes: string;
    }>
  ): Promise<ValuedActivity | null> {
    // Check ownership
    const existing = await prisma.valuedActivity.findFirst({
      where: { id: activityId, userId },
    });

    if (!existing) return null;

    const updated = await prisma.valuedActivity.update({
      where: { id: activityId },
      data: {
        ...(data.name && { name: data.name.trim() }),
        ...(data.category && { category: data.category }),
        ...(data.importance && { importance: data.importance }),
        ...(data.currentlyRegular && { currentlyRegular: data.currentlyRegular }),
        ...(data.currentlyEasy && { currentlyEasy: data.currentlyEasy }),
        ...(typeof data.notes !== 'undefined' && { notes: data.notes }),
      },
    });

    return {
      id: updated.id,
      name: updated.name,
      category: updated.category,
      isCustom: updated.isCustom,
      importance: updated.importance as any,
      currentlyRegular: updated.currentlyRegular as any,
      currentlyEasy: updated.currentlyEasy as any,
      notes: updated.notes || undefined,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  /**
   * Delete an activity (strictly enforces ownership)
   */
  static async deleteActivity(userId: string, activityId: string): Promise<boolean> {
    const existing = await prisma.valuedActivity.findFirst({
      where: { id: activityId, userId },
    });

    if (!existing) return false;

    await prisma.valuedActivity.delete({
      where: { id: activityId },
    });

    return true;
  }
}
