/**
 * Get pending withdrawals for admin review
 * Admin can see all pending withdrawals that need processing
 */

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import { getWeekStartDate, getWeekEndDate, formatDate } from '@/utils/dateUtils';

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

    // Get all users with pending commissions that meet withdrawal criteria
    const now = new Date();
    const currentWeekStart = getWeekStartDate(now);

    // Get all partners with their pending commissions from previous weeks
    const partners = await prisma.user.findMany({
      where: {
        role: 'PARTNER',
        status: 'APPROVED',
      },
      select: {
        id: true,
        name: true,
        email: true,
        promoCode: true,
      },
    });

    const pendingWithdrawals = [];

    for (const partner of partners) {
      // Get all pending commissions for this partner from weeks before current week
      const commissions = await prisma.commission.findMany({
        where: {
          userId: partner.id,
          status: 'PENDING',
          weekStartDate: {
            lt: currentWeekStart, // Only from previous weeks
          },
        },
      });

      if (commissions.length === 0) continue;

      // Group by week
      const weeklyGroups = new Map<string, typeof commissions>();
      
      for (const commission of commissions) {
        const weekKey = commission.weekStartDate.toISOString();
        if (!weeklyGroups.has(weekKey)) {
          weeklyGroups.set(weekKey, []);
        }
        weeklyGroups.get(weekKey)!.push(commission);
      }

      // Create withdrawal records for each week with >= $10
      for (const [, weekCommissions] of weeklyGroups) {
        const totalAmount = weekCommissions.reduce((sum, c) => sum + c.amount, 0);
        
        if (totalAmount >= 10) {
          const weekStart = weekCommissions[0].weekStartDate;
          const weekEnd = getWeekEndDate(weekStart);

          pendingWithdrawals.push({
            userId: partner.id,
            userName: partner.name,
            userEmail: partner.email,
            promoCode: partner.promoCode,
            amount: Math.round(totalAmount * 100) / 100,
            weekStartDate: weekStart,
            weekEndDate: weekEnd,
            weekLabel: `${formatDate(weekStart)} - ${formatDate(weekEnd)}`,
            commissionCount: weekCommissions.length,
          });
        }
      }
    }

    // Sort by amount descending
    pendingWithdrawals.sort((a, b) => b.amount - a.amount);

    return NextResponse.json({
      success: true,
      data: pendingWithdrawals,
    });
  } catch (error: any) {
    console.error('[Admin Withdrawals] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch pending withdrawals' },
      { status: 500 }
    );
  }
}

