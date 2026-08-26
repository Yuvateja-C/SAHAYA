import { NextResponse } from 'next/server';
import { clearSessionCookie } from '@/lib/auth/session';

export async function POST() {
  const response = NextResponse.json({
    success: true,
    data: { message: 'Signed out successfully' },
  });

  clearSessionCookie(response);
  return response;
}
