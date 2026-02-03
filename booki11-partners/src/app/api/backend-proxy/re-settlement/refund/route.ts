/**
 * Re-settlement Refund Proxy
 * Forwards refund request to booki11-backend with authentication
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Only ADMIN can execute refunds (more restrictive than re-settlement)
    if (session.user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, message: 'Admin access required for refunds' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

    // Forward to backend with authentication
    const response = await fetch(
      `${backendUrl}/api/v1/re-settlement/refund`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.user.id}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      }
    );

    const data = await response.json();
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[Re-settlement Refund Proxy] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to execute refund' },
      { status: 500 }
    );
  }
}

