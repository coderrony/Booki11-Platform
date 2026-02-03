/**
 * Monthly Earnings API
 * Returns earnings data for last 6 months for chart visualization
 */

import { NextResponse } from 'next/server';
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

    const userId = session.user.id;

    // Get last 6 months
    const months = [];
    const now = new Date();
    
    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        year: date.getFullYear(),
        month: date.getMonth() + 1,
        monthName: date.toLocaleString('en-US', { month: 'short' }),
        startDate: new Date(date.getFullYear(), date.getMonth(), 1),
        endDate: new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59),
      });
    }

    // Get earnings for each month
    const monthlyData = await Promise.all(
      months.map(async (month) => {
        const earnings = await prisma.commission.aggregate({
          where: {
            userId,
            createdAt: {
              gte: month.startDate,
              lte: month.endDate,
            },
          },
          _sum: {
            amount: true,
          },
          _count: true,
        });

        return {
          month: month.monthName,
          year: month.year,
          earnings: Math.round((earnings._sum.amount || 0) * 100) / 100,
          transactionCount: earnings._count,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: monthlyData,
    });
  } catch (error: any) {
    console.error('[Monthly Earnings] Error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch monthly earnings' },
      { status: 500 }
    );
  }
}

