/**
 * Partner Messages API
 * Returns messages for last 7 days
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get messages from last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const messages = await prisma.message.findMany({
      where: {
        userId: session.user.id,
        createdAt: {
          gte: sevenDaysAgo,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // Get unread count
    const unreadCount = messages.filter(m => !m.isRead).length;

    return NextResponse.json({
      success: true,
      data: {
        messages,
        unreadCount,
        total: messages.length,
      },
    });
  } catch (error: any) {
    console.error('[Partner Messages] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}

/**
 * Mark message as read
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { messageId } = body;

    if (!messageId) {
      return NextResponse.json(
        { success: false, message: 'Message ID required' },
        { status: 400 }
      );
    }

    // Update message
    await prisma.message.update({
      where: {
        id: messageId,
        userId: session.user.id, // Ensure user owns the message
      },
      data: {
        isRead: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Message marked as read',
    });
  } catch (error: any) {
    console.error('[Mark Message Read] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to mark message as read' },
      { status: 500 }
    );
  }
}

