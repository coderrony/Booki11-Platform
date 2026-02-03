/**
 * Dashboard statistics API
 * Provides earnings data for partner and admin dashboards
 * 
 * For Partners:
 * - Shows their commission earnings and withdrawal status
 * 
 * For Admins:
 * - Shows total platform commission earnings (Admin's share)
 * - Yesterday, Current Month, 30 Days, Total EARNED (not just withdrawn)
 */

import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import prisma from '@/lib/prisma';
import {
  getWeekStartDate,
  getWeekEndDate,
  isWednesday,
  getYesterdayStart,
  getYesterdayEnd,
  getCurrentMonthStart,
  get30DaysAgoStart,
} from '@/utils/dateUtils';

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const userRole = session.user.role;
    const isAdmin = userRole === 'ADMIN' || userRole === 'SUPPORT';

    // Calculate date ranges
    const now = new Date();
    const weekStart = getWeekStartDate(now);
    const weekEnd = getWeekEndDate(now);
    const yesterdayStart = getYesterdayStart();
    const yesterdayEnd = getYesterdayEnd();
    const monthStart = getCurrentMonthStart();
    const thirtyDaysAgo = get30DaysAgoStart();

    // For Admin: Query all commissions where userId is admin (admin's share)
    // For Partner: Query their own commissions
    const commissionFilter = { userId };

    // Get ALL pending commissions (accumulate across all weeks)
    const allPendingCommissions = await prisma.commission.findMany({
      where: {
        ...commissionFilter,
        status: 'PENDING',
      },
      select: {
        amount: true,
      },
    });

    const totalPending = allPendingCommissions.reduce((sum, c) => sum + c.amount, 0);
    
    // Get current week's commissions
    const currentWeekCommissions = await prisma.commission.findMany({
      where: {
        ...commissionFilter,
        status: 'PENDING',
        createdAt: {
          gte: weekStart,
          lt: weekEnd,
        },
      },
      select: {
        amount: true,
      },
    });

    const currentWeekTotal = currentWeekCommissions.reduce((sum, c) => sum + c.amount, 0);
    
    // Available to withdraw calculation
    // Show on Wednesday if total pending >= $10
    let availableToWithdraw = 0;
    if (isWednesday(now) && totalPending >= 10) {
      availableToWithdraw = totalPending;
    }

    // Yesterday's earnings (ALL commissions, not just pending)
    const yesterdayCommissions = await prisma.commission.aggregate({
      where: {
        ...commissionFilter,
        createdAt: {
          gte: yesterdayStart,
          lte: yesterdayEnd,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const yesterday = yesterdayCommissions._sum.amount || 0;

    // Current month's earnings (ALL commissions)
    const monthCommissions = await prisma.commission.aggregate({
      where: {
        ...commissionFilter,
        createdAt: {
          gte: monthStart,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const currentMonth = monthCommissions._sum.amount || 0;

    // Last 30 days earnings (ALL commissions)
    const last30DaysCommissions = await prisma.commission.aggregate({
      where: {
        ...commissionFilter,
        createdAt: {
          gte: thirtyDaysAgo,
        },
      },
      _sum: {
        amount: true,
      },
    });

    const last30Days = last30DaysCommissions._sum.amount || 0;

    // Total - Different for Admin vs Partner
    let total = 0;
    
    if (isAdmin) {
      // For Admin: Show TOTAL EARNED (all commissions ever received)
      const totalEarned = await prisma.commission.aggregate({
        where: commissionFilter,
        _sum: {
          amount: true,
        },
      });
      total = totalEarned._sum.amount || 0;
    } else {
      // For Partner: Show total withdrawn amount
      const totalWithdrawals = await prisma.withdrawal.aggregate({
        where: {
          userId,
          status: 'COMPLETED',
        },
        _sum: {
          amount: true,
        },
      });
      total = totalWithdrawals._sum.amount || 0;
    }

    // Return statistics
    return NextResponse.json({
      success: true,
      data: {
        availableToWithdraw: Math.round(availableToWithdraw * 100) / 100,
        yesterday: Math.round(yesterday * 100) / 100,
        currentMonth: Math.round(currentMonth * 100) / 100,
        last30Days: Math.round(last30Days * 100) / 100,
        total: Math.round(total * 100) / 100,
        currency: 'USD',
        isWednesday: isWednesday(now),
        currentWeekTotal: Math.round(currentWeekTotal * 100) / 100,
        totalPending: Math.round(totalPending * 100) / 100,
        canWithdraw: isWednesday(now) && totalPending >= 10,
        // ✅ Additional info for debugging
        userRole,
        isAdmin,
      },
    });
  } catch (error: any) {
    console.error('[Dashboard Stats] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch dashboard statistics' },
      { status: 500 }
    );
  }
}

