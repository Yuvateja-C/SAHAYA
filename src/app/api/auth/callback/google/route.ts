import { NextRequest, NextResponse } from 'next/server';
import { env } from '@/config/env';
import { UserService } from '@/services/user.service';
import { createSessionToken, setSessionCookie } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
const OAUTH_STATE_COOKIE = 'sahaya_oauth_state';

interface GoogleTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope: string;
  id_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfo {
  sub: string;
  email: string;
  email_verified: boolean;
  name?: string;
  picture?: string;
  given_name?: string;
  family_name?: string;
}

function getBaseUrl(request: NextRequest): string {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, '');
  }
  const proto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host;
  return `${proto}://${host}`.replace(/\/$/, '');
}

export async function GET(request: NextRequest) {
  const appUrl = getBaseUrl(request);

  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const error = searchParams.get('error');

  // Handle user cancellation or denial
  if (error) {
    console.warn('[API /api/auth/callback/google] Google returned error:', error);
    const redirectUrl = new URL('/login?error=cancelled', appUrl);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set({ name: OAUTH_STATE_COOKIE, value: '', maxAge: 0, path: '/' });
    return response;
  }

  // Validate state token against cookie (CSRF protection)
  const savedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  if (!state || !savedState || state !== savedState) {
    console.error('[API /api/auth/callback/google] State mismatch or missing.');
    const redirectUrl = new URL('/login?error=state_mismatch', appUrl);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set({ name: OAUTH_STATE_COOKIE, value: '', maxAge: 0, path: '/' });
    return response;
  }

  if (!code) {
    console.error('[API /api/auth/callback/google] Missing authorization code.');
    const redirectUrl = new URL('/login?error=missing_code', appUrl);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set({ name: OAUTH_STATE_COOKIE, value: '', maxAge: 0, path: '/' });
    return response;
  }

  const clientId = env.GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET || process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('[API /api/auth/callback/google] Missing Google OAuth credentials.');
    return NextResponse.redirect(new URL('/login?error=google_not_configured', appUrl));
  }

  const redirectUri = `${appUrl}/api/auth/callback/google`;

  try {
    // 1. Exchange code for access token
    const tokenRes = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData: GoogleTokenResponse = await tokenRes.json();

    if (!tokenRes.ok || tokenData.error || !tokenData.access_token) {
      console.error('[API /api/auth/callback/google] Token exchange failed:', tokenData);
      return NextResponse.redirect(new URL('/login?error=oauth_failed', appUrl));
    }

    // 2. Fetch User Profile from Google OpenID UserInfo endpoint
    const userInfoRes = await fetch(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    const userInfo: GoogleUserInfo = await userInfoRes.json();

    if (!userInfoRes.ok || !userInfo.sub || !userInfo.email) {
      console.error('[API /api/auth/callback/google] User info retrieval failed:', userInfo);
      return NextResponse.redirect(new URL('/login?error=oauth_failed', appUrl));
    }

    if (!userInfo.email_verified) {
      console.warn('[API /api/auth/callback/google] Unverified Google email address rejected.');
      return NextResponse.redirect(new URL('/login?error=unverified_email', appUrl));
    }

    const email = userInfo.email.toLowerCase().trim();
    const googleId = userInfo.sub;
    const displayName = userInfo.name || userInfo.given_name || 'Friend';

    // 3. PostgreSQL User Integration & Single Identity Resolution:
    let user = await UserService.getUserByGoogleId(googleId);

    if (!user) {
      // Check if user exists with matching verified email (Secure Account Linking)
      const existingUserByEmail = await UserService.getUserByEmail(email);

      if (existingUserByEmail) {
        // Link Google ID to existing SAHAYA user
        user = await UserService.linkGoogleAccount(existingUserByEmail.id, googleId);
      } else {
        // Create new SAHAYA User from Google sign-in
        user = await UserService.createGoogleUser({
          email,
          googleId,
          displayName,
        });
      }
    }

    // 4. Generate secure session JWT
    const sessionToken = await createSessionToken({
      userId: user.id,
      email: user.email,
    });

    // Determine target redirect destination based on onboarding status
    const destinationPath = user.onboardingCompleted ? '/today' : '/onboarding';
    const redirectUrl = new URL(destinationPath, appUrl);
    const response = NextResponse.redirect(redirectUrl);

    // 5. Set session cookie & clear state cookie
    setSessionCookie(response, sessionToken);
    response.cookies.set({
      name: OAUTH_STATE_COOKIE,
      value: '',
      maxAge: 0,
      path: '/',
    });

    return response;
  } catch (err: any) {
    console.error('[API /api/auth/callback/google] OAuth callback exception:', err);
    return NextResponse.redirect(new URL('/login?error=oauth_failed', appUrl));
  }
}
