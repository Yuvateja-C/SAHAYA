import { NextResponse } from 'next/server';
import { successResponse } from '@/lib/api-response';

export async function GET() {
  return successResponse({
    status: 'healthy',
    service: 'SAHAYA Life Navigator Core API',
    safetyBoundary: 'NON_DIAGNOSTIC_VERIFIED',
    version: '0.1.0',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
