import prisma from '../config/database';

interface CreateMessageInput {
  userId?: string | null;
  title: string;
  content: string;
  type: 'INFO' | 'PROMOTION' | 'WARNING' | 'ALERT';
  sentBy?: string;
  expiresAt?: Date;
}

/**
 * Get messages for a specific user (including broadcast messages)
 * @param userId - User ID
 * @param days - Number of days to look back (default: 7)
 */
export async function getUserMessages(userId: string, days: number = 7) {
  const dateLimit = new Date();
  dateLimit.setDate(dateLimit.getDate() - days);

  const messages = await prisma.userMessage.findMany({
    where: {
      AND: [
        {
          OR: [
            { userId: userId }, // Messages for specific user
            { userId: null },   // Broadcast messages for all users
          ],
        },
        {
          createdAt: {
            gte: dateLimit,
          },
        },
        {
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
        },
      ],
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

  return messages;
}

/**
 * Get unread message count for a user
 * @param userId - User ID
 */
export async function getUnreadCount(userId: string) {
  const count = await prisma.userMessage.count({
    where: {
      AND: [
        {
          OR: [
            { userId: userId },
            { userId: null },
          ],
        },
        {
          isRead: false,
        },
        {
          OR: [
            { expiresAt: null },
            { expiresAt: { gt: new Date() } },
          ],
        },
      ],
    },
  });

  return count;
}

/**
 * Mark a message as read
 * @param messageId - Message ID
 * @param userId - User ID (for verification)
 */
export async function markMessageAsRead(messageId: string, userId: string) {
  const message = await prisma.userMessage.findUnique({
    where: { id: messageId },
  });

  if (!message) {
    throw new Error('Message not found');
  }

  // Verify user has access to this message
  if (message.userId && message.userId !== userId) {
    throw new Error('Unauthorized');
  }

  await prisma.userMessage.update({
    where: { id: messageId },
    data: { isRead: true },
  });

  return true;
}

/**
 * Mark all messages as read for a user
 * @param userId - User ID
 */
export async function markAllAsRead(userId: string) {
  await prisma.userMessage.updateMany({
    where: {
      OR: [
        { userId: userId },
        { userId: null },
      ],
      isRead: false,
    },
    data: {
      isRead: true,
    },
  });

  return true;
}

/**
 * Create a new message (Admin only)
 * @param data - Message data
 */
export async function createMessage(data: CreateMessageInput) {
  const message = await prisma.userMessage.create({
    data: {
      userId: data.userId || null,
      title: data.title,
      content: data.content,
      type: data.type,
      sentBy: data.sentBy,
      expiresAt: data.expiresAt,
    },
  });

  return message;
}

/**
 * Delete a message (Admin only)
 * @param messageId - Message ID
 */
export async function deleteMessage(messageId: string) {
  await prisma.userMessage.delete({
    where: { id: messageId },
  });

  return true;
}

/**
 * Get all messages (Admin only)
 */
export async function getAllMessages(limit: number = 50) {
  const messages = await prisma.userMessage.findMany({
    take: limit,
    orderBy: {
      createdAt: 'desc',
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return messages;
}

/**
 * Get user by email
 * @param email - User email
 */
export async function getUserByEmail(email: string) {
  const user = await prisma.user.findUnique({
    where: {
      email: email.toLowerCase(),
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  });

  return user;
}

