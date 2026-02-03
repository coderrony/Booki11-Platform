import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { Logger } from '@/utils/logger';
import { z } from 'zod';

/**
 * User update schema for validation
 */
// Extend update schema to include promoCode with nullable support
const UpdateUserSchema = z.object({
  name: z.string().min(2).optional(),
  status: z.enum(['PENDING', 'APPROVED', 'RESTRICTED']).optional(),
  role: z.enum(['PARTNER', 'ADMIN', 'SUPPORT']).optional(),
  contact: z.string().optional(),
  contactUrl: z.string().optional(),
  website: z.string().optional(),
  phone: z.string().optional(),
  // promoCode can be string, empty string to clear, or null
  promoCode: z.string().trim().min(3).max(20).regex(/^[A-Z0-9]+$/).optional().or(z.literal('')).or(z.null()),
});

/**
 * PUT /api/admin/users/[id]
 * Updates user information and status
 * Requires ADMIN role authentication
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const logger = new Logger('AdminAPI');
  
  try {
    // Authenticate and authorize admin access
    const session = await auth();
    
    if (!session || !session.user) {
      logger.warn('Unauthorized access attempt to admin user update API');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      logger.warn(`Non-admin user attempted to update user: ${session.user.email}`);
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { id: userId } = await params;
    const body = await request.json();

    // Validate input data
    const parsed = UpdateUserSchema.safeParse(body);
    if (!parsed.success) {
      logger.warn(`Invalid user update data for user ${userId}: ${JSON.stringify(parsed.error.flatten())}`);
      return NextResponse.json(
        { error: 'Invalid input data', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!existingUser) {
      logger.warn(`Admin attempted to update non-existent user: ${userId}`);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prevent admins from changing their own role/status to avoid lockout
    if (existingUser.id === session.user.id && (parsed.data.role || parsed.data.status)) {
      logger.warn(`Admin ${session.user.email} attempted to change their own role/status`);
      return NextResponse.json(
        { error: 'Cannot modify your own role or status' },
        { status: 403 }
      );
    }

    // Update user with provided data
    // Compute sanitized promoCode: allow admin to clear by sending null/empty string
    const sanitizedData: any = { ...parsed.data };
    if ('promoCode' in sanitizedData) {
      const val = sanitizedData.promoCode;
      if (val === '' || val === null) {
        sanitizedData.promoCode = null;
      } else if (typeof val === 'string') {
        sanitizedData.promoCode = val.toUpperCase();
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...sanitizedData,
        updatedAt: new Date(),
      },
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
      }
    });

    logger.info(`Admin ${session.user.email} updated user ${existingUser.email} - UserId: ${userId}, Changes: ${JSON.stringify(parsed.data)}, PreviousStatus: ${existingUser.status}, NewStatus: ${updatedUser.status}`);

    return NextResponse.json({
      success: true,
      message: 'User updated successfully',
      user: updatedUser
    });

  } catch (error) {
    const { id: userId } = await params;
    logger.error(`Error updating user ${userId}: ${error}`);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/admin/users/[id]
 * Retrieves specific user details
 * Requires ADMIN role authentication
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const logger = new Logger('AdminAPI');
  
  try {
    // Authenticate and authorize admin access
    const session = await auth();
    
    if (!session || !session.user) {
      logger.warn('Unauthorized access attempt to admin user details API');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      logger.warn(`Non-admin user attempted to access user details: ${session.user.email}`);
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { id: userId } = await params;

    // Fetch user details
    const user = await prisma.user.findUnique({
      where: { id: userId },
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
      }
    });

    if (!user) {
      logger.warn(`Admin requested non-existent user: ${userId}`);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    logger.info(`Admin ${session.user.email} retrieved user details for ${user.email}`);

    return NextResponse.json({
      success: true,
      user
    });

  } catch (error) {
    const { id: userId } = await params;
    logger.error(`Error fetching user ${userId}: ${error}`);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/users/[id]
 * Permanently deletes a user from the database (hard delete)
 * This allows the user to re-register with the same email
 * Requires ADMIN role authentication
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const logger = new Logger('AdminAPI');
  
  try {
    // Authenticate and authorize admin access
    const session = await auth();
    
    if (!session || !session.user) {
      logger.warn('Unauthorized access attempt to admin user delete API');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (session.user.role !== 'ADMIN') {
      logger.warn(`Non-admin user attempted to delete user: ${session.user.email}`);
      return NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 });
    }

    const { id: userId } = await params;

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        accounts: true, // Include related accounts for deletion
      }
    });

    if (!existingUser) {
      logger.warn(`Admin attempted to delete non-existent user: ${userId}`);
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prevent admins from deleting themselves
    if (existingUser.id === session.user.id) {
      logger.warn(`Admin ${session.user.email} attempted to delete their own account`);
      return NextResponse.json(
        { error: 'Cannot delete your own account' },
        { status: 403 }
      );
    }

    // Prevent deletion of other admin accounts
    if (existingUser.role === 'ADMIN') {
      logger.warn(`Admin ${session.user.email} attempted to delete another admin: ${existingUser.email}`);
      return NextResponse.json(
        { error: 'Cannot delete admin accounts' },
        { status: 403 }
      );
    }

    // Hard delete - permanently remove user from database
    // This will cascade delete related accounts due to onDelete: Cascade in schema
    await prisma.user.delete({
      where: { id: userId }
    });

    logger.info(`Admin ${session.user.email} permanently deleted user ${existingUser.email} (hard delete)`);

    return NextResponse.json({
      success: true,
      message: 'User account has been permanently deleted. They can now re-register with the same email.'
    });

  } catch (error) {
    const { id: userId } = await params;
    logger.error(`Error permanently deleting user ${userId}: ${error}`);
    return NextResponse.json(
      { error: 'Failed to permanently delete user' },
      { status: 500 }
    );
  }
}
