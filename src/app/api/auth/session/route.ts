import { NextRequest } from 'next/server';
import { getSessionUser } from '@/lib/auth/session';
import { UserService } from '@/services/user.service';
import { successResponse, errorResponse } from '@/lib/api-response';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionUser(request);

    if (!session) {
      return successResponse({
        user: null,
        profile: null,
      });
    }

    const userDoc = await UserService.getUserById(session.userId);
    if (!userDoc) {
      return successResponse({
        user: null,
        profile: null,
      });
    }

    const profile = await UserService.getUserProfile(session.userId);

    return successResponse({
      user: userDoc,
      profile,
    });
  } catch (error: any) {
    console.error('[API /api/auth/session] Error:', error);
    return errorResponse('Failed to retrieve session', 'SESSION_ERROR', 500);
  }
}
