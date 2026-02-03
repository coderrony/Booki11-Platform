import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ orderId: string }> }
) {
  const params = await context.params;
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
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    const backendUrl = process.env.BACKEND_API_BASE || 'http://localhost:8000';
    const apiKey = process.env.BACKEND_API_KEY || '';

    const response = await fetch(`${backendUrl}/api/v1/admin/p2p/orders/${params.orderId}/search`, {
      headers: {
        'X-API-Key': apiKey
      }
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[P2P Search Order] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to search order' },
      { status: 500 }
    );
  }
}

