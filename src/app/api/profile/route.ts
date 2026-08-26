import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/auth/session';
import { UserService } from '@/services/user.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

const UpdateProfileSchema = z.object({
  preferredName: z.string().min(1, 'Preferred name is required'),
  communicationPreference: z.enum(['mostly_speaking', 'mostly_typing', 'both']).optional(),
  largeTextEnabled: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const profile = await UserService.getUserProfile(session.userId);
    return successResponse(profile);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/profile GET] Error:', error);
    return errorResponse('Failed to fetch user profile', 'PROFILE_FETCH_ERROR', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const json = await request.json();
    const parseResult = UpdateProfileSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid profile data',
        'VALIDATION_ERROR',
        400
      );
    }

    const updated = await UserService.saveUserProfile(session.userId, parseResult.data);
    return successResponse(updated);
  } catch (error: any) {
    if (error.message === 'UNAUTHORIZED') {
      return errorResponse('Unauthorized. Please sign in.', 'UNAUTHORIZED', 401);
    }
    console.error('[API /api/profile POST] Error:', error);
    return errorResponse('Failed to save profile', 'PROFILE_SAVE_ERROR', 500);
  }
}
