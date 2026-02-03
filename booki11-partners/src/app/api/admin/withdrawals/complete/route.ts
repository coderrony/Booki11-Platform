/**
 * Complete withdrawal - mark commissions as withdrawn
 * Admin can process withdrawals and mark them as completed
 */

import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { z } from 'zod';

const CompleteWithdrawalSchema = z.object({
  userId: z.string(),
  weekStartDate: z.string(), // ISO date string
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Allow both ADMIN and SUPPORT roles
    if (session.user.role !== 'ADMIN' && session.user.role !== 'SUPPORT') {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Admin or Support access required' },
        { status: 403 }
      );
    }

    const json = await req.json();
    const payload = CompleteWithdrawalSchema.parse(json);

    const weekStartDate = new Date(payload.weekStartDate);
    const weekEndDate = new Date(weekStartDate);
    weekEndDate.setDate(weekEndDate.getDate() + 7);

    // Get all pending commissions for this user and week
    const commissions = await prisma.commission.findMany({
      where: {
        userId: payload.userId,
        status: 'PENDING',
        weekStartDate: weekStartDate,
      },
    });

    if (commissions.length === 0) {
      return NextResponse.json(
        { success: false, message: 'No pending commissions found for this period' },
        { status: 404 }
      );
    }

    const totalAmount = commissions.reduce((sum, c) => sum + c.amount, 0);

    // Create withdrawal record, update commissions, and send message in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create withdrawal record
      const withdrawal = await tx.withdrawal.create({
        data: {
          userId: payload.userId,
          amount: totalAmount,
          currency: 'USD',
          status: 'COMPLETED',
          weekStartDate,
          weekEndDate,
          requestedAt: new Date(),
          processedAt: new Date(),
          processedBy: session.user.id,
          notes: payload.notes,
        },
      });

      // Update all commissions to WITHDRAWN status
      await tx.commission.updateMany({
        where: {
          id: { in: commissions.map(c => c.id) },
        },
        data: {
          status: 'WITHDRAWN',
          withdrawalId: withdrawal.id,
        },
      });

      // Send message to partner about withdrawal completion
      await tx.message.create({
        data: {
          userId: payload.userId,
          type: 'WITHDRAWAL_COMPLETED',
          title: 'Withdrawal Completed',
          content: `Your withdrawal of $${totalAmount.toFixed(2)} USD has been completed successfully and sent to your Booki11 account.`,
          amount: totalAmount,
          metadata: {
            withdrawalId: withdrawal.id,
            commissionCount: commissions.length,
            processedBy: session.user.email,
            processedAt: new Date().toISOString(),
          } as any,
        },
      });

      return withdrawal;
    });

    return NextResponse.json({
      success: true,
      data: {
        withdrawalId: result.id,
        amount: totalAmount,
        commissionCount: commissions.length,
      },
      message: 'Withdrawal completed successfully',
    });
  } catch (error: any) {
    console.error('[Complete Withdrawal] Error:', error);
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Invalid request data' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, message: 'Failed to complete withdrawal' },
      { status: 500 }
    );
  }
}

