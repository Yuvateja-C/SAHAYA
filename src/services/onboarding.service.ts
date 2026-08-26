import { prisma } from '@/lib/db/prisma';
import { UserProfile, ValuedActivity, ConsentRecord } from '@/types';

/**
 * ============================================================================
 * Onboarding Completion Service (Atomic PostgreSQL Transaction)
 * ============================================================================
 */

export class OnboardingService {
  /**
   * Complete onboarding in a single atomic database transaction:
   * 1. Upserts UserProfile
   * 2. Clears previous baseline activities to prevent duplicates on retry, then bulk creates activities
   * 3. Creates ConsentRecord
   * 4. Updates User document: onboardingCompleted = true, onboardingCompletedAt = now
   */
  static async completeOnboarding(
    userId: string,
    profile: {
      preferredName: string;
      communicationPreference: string;
      largeTextEnabled: boolean;
    },
    activities: Array<{
      id?: string;
      name: string;
      category?: string;
      isCustom?: boolean;
      importance?: string;
      currentlyRegular?: string;
      currentlyEasy?: string;
      notes?: string;
    }>,
    consent: {
      consentType: string;
      accepted: boolean;
      policyVersion: string;
    }
  ) {
    const now = new Date();

    return prisma.$transaction(async (tx: any) => {
      // 1. Upsert Profile
      await tx.userProfile.upsert({
        where: { userId },
        create: {
          userId,
          preferredName: profile.preferredName.trim(),
          communicationPreference: profile.communicationPreference || 'both',
          largeTextEnabled: profile.largeTextEnabled ?? true,
        },
        update: {
          preferredName: profile.preferredName.trim(),
          communicationPreference: profile.communicationPreference || 'both',
          largeTextEnabled: profile.largeTextEnabled ?? true,
        },
      });

      // 2. Clear old onboarding activities to prevent duplication on retry
      await tx.valuedActivity.deleteMany({
        where: { userId },
      });

      // 3. Create Valued Activities
      if (activities.length > 0) {
        await tx.valuedActivity.createMany({
          data: activities.map((act) => ({
            ...(act.id ? { id: act.id } : {}),
            userId,
            name: act.name.trim(),
            category: act.category || 'Everyday Routine',
            isCustom: act.isCustom ?? false,
            importance: act.importance || 'very_important',
            currentlyRegular: act.currentlyRegular || 'yes',
            currentlyEasy: act.currentlyEasy || 'yes',
            notes: act.notes || null,
          })),
        });
      }

      // 4. Create Consent Record
      await tx.consentRecord.create({
        data: {
          userId,
          consentType: consent.consentType || 'data_processing_and_ai_analysis',
          accepted: consent.accepted,
          policyVersion: consent.policyVersion || '1.0',
          acceptedAt: now,
        },
      });

      // 5. Update User: mark onboardingCompleted: true
      const updatedUser = await tx.user.update({
        where: { id: userId },
        data: {
          onboardingCompleted: true,
          onboardingCompletedAt: now,
        },
      });

      return updatedUser;
    });
  }
}
