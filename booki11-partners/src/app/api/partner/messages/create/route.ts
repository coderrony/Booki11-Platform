/**
 * Create Partner Message API (Internal)
 * Used by system to create messages for partners
 */

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { userId, type, title, content, amount } = body;

    if (!userId || !type || !title || !content) {
      return NextResponse.json(
        { success: false, message: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Create message
    const message = await prisma.message.create({
      data: {
        userId,
        type,
        title,
        content,
        amount: amount || null,
        metadata: {} as Prisma.JsonObject,
        isRead: false,
      },
    });

    return NextResponse.json({
      success: true,
      data: message,
    });
  } catch (error: any) {
    console.error('[Create Message] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create message' },
      { status: 500 }
    );
  }
}

