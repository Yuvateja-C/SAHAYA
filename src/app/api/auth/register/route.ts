import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { UserService } from '@/services/user.service';
import { hashPassword, createSessionToken, setSessionCookie } from '@/lib/auth/session';
import { successResponse, errorResponse } from '@/lib/api-response';

const RegisterSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  displayName: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const json = await request.json();
    const parseResult = RegisterSchema.safeParse(json);

    if (!parseResult.success) {
      return errorResponse(
        parseResult.error.issues[0]?.message || 'Invalid input data',
        'VALIDATION_ERROR',
        400
      );
    }

    const { email, password, displayName } = parseResult.data;

    // Check if user already exists
    const existing = await UserService.getUserByEmail(email);
    if (existing) {
      return errorResponse(
        'An account with this email address already exists. Please sign in.',
        'EMAIL_ALREADY_EXISTS',
        409
      );
    }

    // Hash password & create user
    const passwordHash = await hashPassword(password);
    const userDoc = await UserService.createUser({
      email,
      passwordHash,
      displayName: displayName || email.split('@')[0],
    });

    // Create session token and set HTTP-only cookie
    const token = await createSessionToken({
      userId: userDoc.uid,
      email: userDoc.email!,
    });

    const response = NextResponse.json({
      success: true,
      data: {
        user: userDoc,
        profile: null,
      },
    });

    setSessionCookie(response, token);
    return response;
  } catch (error: any) {
    console.error('[API /api/auth/register] Error:', error);
    return errorResponse(
      'An unexpected error occurred during account registration. Please try again.',
      'REGISTRATION_FAILED',
      500
    );
  }
}
