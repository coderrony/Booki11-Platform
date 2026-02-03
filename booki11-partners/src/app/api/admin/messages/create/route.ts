import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { Logger } from '@/utils/logger';

const logger = new Logger('AdminMessagesAPI');

/**
 * POST /api/admin/messages/create
 * Creates a new message for users
 * Requires ADMIN or SUPPORT role authentication
 */
export async function POST(req: NextRequest) {
  try {
    // Authenticate and authorize admin/support access
    const session = await auth();
    
    if (!session || !session.user) {
      logger.warn('Unauthorized access attempt to create message API');
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      logger.warn(`Non-admin user attempted to create message: ${session.user.email}`);
      return NextResponse.json(
        { success: false, error: 'Forbidden - Admin/Support access required' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { userEmail, title, content, type, expiresAt } = body;

    if (!title || !content) {
      return NextResponse.json(
        { success: false, message: 'Title and content are required' },
        { status: 400 }
      );
    }

    // Forward request to backend API with API key authentication
    const BACKEND_API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000';
    const BACKEND_API_KEY = process.env.BACKEND_API_KEY || '';
    
    const response = await fetch(`${BACKEND_API_URL}/api/v1/messages/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': BACKEND_API_KEY,
      },
      body: JSON.stringify({
        userEmail,
        title,
        content,
        type: type || 'INFO',
        expiresAt,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to create message');
    }

    logger.info(`Message created by ${session.user.email} for ${userEmail || 'all users'}`);

    return NextResponse.json(data);
  } catch (error: any) {
    logger.error('Error creating message:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'Failed to create message' },
      { status: 500 }
    );
  }
}

