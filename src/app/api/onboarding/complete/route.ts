import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { OnboardingService } from '@/services/onboarding.service';
import { UserService } from '@/services/user.service';
import { successResponse, errorResponse } from '@/lib/api-response';

const OnboardingCompleteSchema = z.object({
  profile: z.object({
    preferredName: z.string().min(1, 'Preferred name is required'),
    communicationPreference: z.enum(['mostly_speaking', 'mostly_typing', 'both']).default('both'),
    largeTextEnabled: z.boolean().default(true),
  }),
  activities: z.array(
    z.object({
      id: z.string().optional(),
      name: z.string().min(1, 'Activity name is required'),
      category: z.string().optional(),
      isCustom: z.boolean().optional(),
      importance: z.enum(['very_important', 'important', 'somewhat_important']).default('very_important'),
      currentlyRegular: z.enum(['yes', 'sometimes', 'rarely']).default('yes'),
      currentlyEasy: z.enum(['yes', 'sometimes_difficult', 'often_difficult']).default('yes'),
      notes: z.string().optional(),
    })
  ).min(1, 'At least one valued activity is required'),
  consent: z.object({
    consentType: z.literal('data_processing_and_ai_analysis'),
    accepted: z.literal(true),
    policyVersion: z.string().default('1.0'),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = OnboardingCompleteSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid onboarding payload',
        'VALIDATION_ERROR',
        400
      );
    }

    const { profile, activities, consent } = parseResult.data;

    // Run atomic transaction in PostgreSQL
    await OnboardingService.completeOnboarding(
      session.userId,
      profile,
      activities,
      consent
    );

    // Fetch updated user & profile state
    const userDoc = await UserService.getUserById(session.userId);
    const updatedProfile = await UserService.getUserProfile(session.userId);

    return successResponse({
      user: userDoc,
      profile: updatedProfile,
    });
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/onboarding/complete] Error:', error);
    return errorResponse(
      'We could not save your onboarding baseline. Please try again.',
      'ONBOARDING_FAILED',
      500
    );
  }
}
