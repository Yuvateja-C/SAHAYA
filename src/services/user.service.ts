import { prisma } from '@/lib/db/prisma';
import { UserDocument, UserProfile } from '@/types';

/**
 * ============================================================================
 * User & Profile Server-Side Service (PostgreSQL + Prisma)
 * ============================================================================
 */

export class UserService {
  /**
   * Find user by unique email address
   */
  static async getUserByEmail(email: string) {
    return prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { profile: true },
    });
  }

  /**
   * Find user by Google OpenID subject identifier
   */
  static async getUserByGoogleId(googleId: string) {
    return prisma.user.findUnique({
      where: { googleId },
      include: { profile: true },
    });
  }

  /**
   * Link Google identity to existing user account
   */
  static async linkGoogleAccount(userId: string, googleId: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { googleId },
      include: { profile: true },
    });
  }

  /**
   * Create new user from Google OAuth sign-in
   */
  static async createGoogleUser(data: {
    email: string;
    googleId: string;
    displayName?: string | null;
  }) {
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase().trim(),
        googleId: data.googleId,
        displayName: data.displayName || null,
        passwordHash: null,
        onboardingCompleted: false,
      },
      include: { profile: true },
    });

    return user;
  }

  /**
   * Find user by ID
   */
  static async getUserById(userId: string): Promise<UserDocument | null> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) return null;

    return {
      uid: user.id,
      displayName: user.displayName,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      onboardingCompleted: user.onboardingCompleted,
      onboardingCompletedAt: user.onboardingCompletedAt ? user.onboardingCompletedAt.toISOString() : null,
    };
  }

  /**
   * Create new user account with hashed password
   */
  static async createUser(data: {
    email: string;
    passwordHash: string;
    displayName?: string | null;
  }): Promise<UserDocument> {
    const user = await prisma.user.create({
      data: {
        email: data.email.toLowerCase().trim(),
        passwordHash: data.passwordHash,
        displayName: data.displayName || null,
        onboardingCompleted: false,
      },
    });

    return {
      uid: user.id,
      displayName: user.displayName,
      email: user.email,
      createdAt: user.createdAt.toISOString(),
      updatedAt: user.updatedAt.toISOString(),
      onboardingCompleted: user.onboardingCompleted,
      onboardingCompletedAt: null,
    };
  }

  /**
   * Get user profile
   */
  static async getUserProfile(userId: string): Promise<UserProfile | null> {
    const profile = await prisma.userProfile.findUnique({
      where: { userId },
    });

    if (!profile) return null;

    return {
      preferredName: profile.preferredName,
      communicationPreference: profile.communicationPreference as any,
      largeTextEnabled: profile.largeTextEnabled,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    };
  }

  /**
   * Upsert user profile
   */
  static async saveUserProfile(
    userId: string,
    profileData: {
      preferredName: string;
      communicationPreference?: string;
      largeTextEnabled?: boolean;
    }
  ): Promise<UserProfile> {
    const profile = await prisma.userProfile.upsert({
      where: { userId },
      create: {
        userId,
        preferredName: profileData.preferredName,
        communicationPreference: profileData.communicationPreference || 'both',
        largeTextEnabled: profileData.largeTextEnabled ?? true,
      },
      update: {
        preferredName: profileData.preferredName,
        ...(profileData.communicationPreference && { communicationPreference: profileData.communicationPreference }),
        ...(typeof profileData.largeTextEnabled === 'boolean' && { largeTextEnabled: profileData.largeTextEnabled }),
      },
    });

    return {
      preferredName: profile.preferredName,
      communicationPreference: profile.communicationPreference as any,
      largeTextEnabled: profile.largeTextEnabled,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    };
  }
}
