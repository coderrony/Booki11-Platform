import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { Logger } from '@/utils/logger';

/**
 * GET /api/admin/users
 * Retrieves all users for admin management
 * Requires ADMIN role authentication
 */
export async function GET() {
  const logger = new Logger('AdminAPI');
  
  try {
    // Authenticate and authorize admin access
    const session = await auth();
    
    if (!session || !session.user) {
      logger.warn('Unauthorized access attempt to admin users API');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      logger.warn(`Non-admin user attempted to access admin API: ${session.user.email}`);
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    // Fetch all users with their details
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        contact: true,
        contactUrl: true,
        website: true,
        phone: true,
        promoCode: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [
        { createdAt: 'desc' }, // Newest first
        { name: 'asc' }
      ]
    });

    // Calculate enhanced statistics
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const stats = {
      pending: users.filter(u => u.status === 'PENDING').length,
      approved: users.filter(u => u.status === 'APPROVED').length,
      restricted: users.filter(u => u.status === 'RESTRICTED').length,
      totalPartners: users.filter(u => u.role === 'PARTNER').length,
      currentMonthPartners: users.filter(u => 
        u.role === 'PARTNER' && new Date(u.createdAt) >= currentMonthStart
      ).length,
      last30DaysApproved: users.filter(u => 
        u.status === 'APPROVED' && new Date(u.updatedAt) >= thirtyDaysAgo
      ).length,
    };

    logger.info(`Admin ${session.user.email} retrieved ${users.length} users with enhanced stats`);

    return NextResponse.json({
      success: true,
      users,
      total: users.length,
      stats
    });

  } catch (error) {
    logger.error('Error fetching users for admin', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}
