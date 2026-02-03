import { NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if user is admin or support
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      return NextResponse.json(
        { success: false, message: 'Access denied' },
        { status: 403 }
      );
    }

    const backendUrl = process.env.BACKEND_API_BASE || 'http://localhost:8000';
    const apiKey = process.env.BACKEND_API_KEY || '';

    const response = await fetch(`${backendUrl}/api/v1/admin/p2p/stats`, {
      headers: {
        'X-API-Key': apiKey
      }
    });

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[P2P Stats] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch P2P stats' },
      { status: 500 }
    );
  }
}


