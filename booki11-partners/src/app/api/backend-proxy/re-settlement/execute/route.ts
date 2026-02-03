/**
 * Re-settlement Execute Proxy
 * Forwards request to booki11-backend with authentication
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

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      return NextResponse.json(
        { success: false, message: 'Admin or Support access required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';

    // Forward to backend with authentication
    const response = await fetch(
      `${backendUrl}/api/v1/re-settlement/execute`,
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
    
    // Messages are already created in booki11-backend transaction
    // No need to send separately
    
    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('[Re-settlement Execute Proxy] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to execute re-settlement' },
      { status: 500 }
    );
  }
}

