import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserService } from '@/services/user.service';
import { verifyPassword, createSessionToken, setSessionCookie } from '@/lib/auth/session';
import { errorResponse } from '@/lib/api-response';
import { UserDocument, UserProfile } from '@/types';

const LoginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parseResult = LoginSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid email or password format',
        'VALIDATION_ERROR',
        400
      );
    }

    const { email, password } = parseResult.data;

    // Retrieve user by email
    const userRecord = await UserService.getUserByEmail(email);
    if (!userRecord) {
      return errorResponse(
        'Invalid email address or password. Please check your credentials.',
        'INVALID_CREDENTIALS',
        401
      );
    }

    // If user created account via Google without setting a password
    if (!userRecord.passwordHash) {
      return errorResponse(
        'This account was created with Google Sign-In. Please click "Continue with Google" to sign in.',
        'GOOGLE_AUTH_REQUIRED',
        400
      );
    }

    // Verify password hash
    const isValid = await verifyPassword(password, userRecord.passwordHash);
    if (!isValid) {
      return errorResponse(
        'Invalid email address or password. Please check your credentials.',
        'INVALID_CREDENTIALS',
        401
      );
    }

    // Generate session JWT
    const token = await createSessionToken({
      userId: userRecord.id,
      email: userRecord.email,
    });

    const userDoc: UserDocument = {
      uid: userRecord.id,
      displayName: userRecord.displayName,
      email: userRecord.email,
      createdAt: userRecord.createdAt.toISOString(),
      updatedAt: userRecord.updatedAt.toISOString(),
      onboardingCompleted: userRecord.onboardingCompleted,
      onboardingCompletedAt: userRecord.onboardingCompletedAt
        ? userRecord.onboardingCompletedAt.toISOString()
        : null,
    };

    let userProfile: UserProfile | null = null;
    if (userRecord.profile) {
      userProfile = {
        preferredName: userRecord.profile.preferredName,
        communicationPreference: userRecord.profile.communicationPreference as any,
        largeTextEnabled: userRecord.profile.largeTextEnabled,
        createdAt: userRecord.profile.createdAt.toISOString(),
        updatedAt: userRecord.profile.updatedAt.toISOString(),
      };
    }

    const response = NextResponse.json({
      success: true,
      data: {
        user: userDoc,
        profile: userProfile,
      },
    });

    setSessionCookie(response, token);
    return response;
  } catch (error: any) {
    console.error('[API /api/auth/login] Error:', error);
    return errorResponse(
      'An unexpected error occurred during sign-in. Please try again.',
      'LOGIN_FAILED',
      500
    );
  }
}
