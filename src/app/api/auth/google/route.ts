import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { env } from '@/config/env';

export const dynamic = 'force-dynamic';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const OAUTH_STATE_COOKIE = 'sahaya_oauth_state';

function getBaseUrl(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  const proto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host;
  return `${proto}://${host}`.replace(/\/$/, '');
}

/**
 * ============================================================================
 * Initiate Google OAuth 2.0 Flow
 * ============================================================================
 * Generates CSRF state and redirects user to Google's consent screen.
 */
export async function GET(request: NextRequest) {
  const appUrl = getBaseUrl(request);

  const clientId = env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret || clientId === 'development_placeholder') {
    console.warn('[API /api/auth/google] Google OAuth credentials are not configured in environment.');
    return NextResponse.redirect(new URL('/login?error=google_not_configured', appUrl));
  }

  const redirectUri = `${appUrl}/api/auth/callback/google`;
  const state = crypto.randomBytes(24).toString('hex');

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state: state,
    prompt: 'select_account',
    access_type: 'online',
  });

  const authUrl = `${GOOGLE_AUTH_URL}?${params.toString()}`;
  const response = NextResponse.redirect(authUrl);

  // Store CSRF state in secure HTTP-only cookie (valid for 10 minutes)
  const isProduction = process.env.NODE_ENV === 'production';
  response.cookies.set({
    name: OAUTH_STATE_COOKIE,
    value: state,
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 10, // 10 minutes
  });

  return response;
}
