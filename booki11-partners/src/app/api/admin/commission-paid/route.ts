/**
 * Admin Commission Paid Statistics API
 * Returns total commissions paid to partners
 */

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { getCurrentMonthStart } from '@/utils/dateUtils';

export async function GET() {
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

    // Get current month start date
    const monthStart = getCurrentMonthStart();

    // Get all completed withdrawals for partners (not admin)
    const partners = await prisma.user.findMany({
      where: { role: 'PARTNER' },
      select: { id: true },
    });

    const partnerIds = partners.map(p => p.id);

    // Current month paid commissions
    const currentMonthPaid = await prisma.withdrawal.aggregate({
      where: {
        userId: { in: partnerIds },
        status: 'COMPLETED',
        processedAt: {
          gte: monthStart,
        },
      },
      _sum: {
        amount: true,
      },
    });

    // Total paid commissions (all time)
    const totalPaid = await prisma.withdrawal.aggregate({
      where: {
        userId: { in: partnerIds },
        status: 'COMPLETED',
      },
      _sum: {
        amount: true,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        currentMonthPaid: Math.round((currentMonthPaid._sum.amount || 0) * 100) / 100,
        totalPaid: Math.round((totalPaid._sum.amount || 0) * 100) / 100,
        currency: 'USD',
      },
    });
  } catch (error: any) {
    console.error('[Admin Commission Paid] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch commission data' },
      { status: 500 }
    );
  }
}

