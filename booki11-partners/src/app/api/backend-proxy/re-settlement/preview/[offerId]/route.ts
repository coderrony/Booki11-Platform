/**
 * Re-settlement Preview Proxy
 * Forwards request to booki11-backend with authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ offerId: string }> }
) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      return NextResponse.json(
        { success: false, message: 'Admin or Support access required' },
        { status: 403 }
      );
    }

    const { offerId } = await params;
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

    // Forward to backend with authentication
    const response = await fetch(
      `${backendUrl}/api/v1/re-settlement/preview/${offerId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${session.user.id}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[Re-settlement Preview Proxy] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch offer preview' },
      { status: 500 }
    );
  }
}

