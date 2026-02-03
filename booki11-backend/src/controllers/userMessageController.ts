import { Request, Response } from 'express';
import * as userMessageService from '../services/userMessageService';

/**
 * Get messages for the authenticated user
 */
export async function getUserMessages(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const days = parseInt(req.query.days as string) || 7;
    const messages = await userMessageService.getUserMessages(userId, days);

    res.json({
      success: true,
      data: { messages },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
    });
  }
}

/**
 * Get unread message count
 */
export async function getUnreadCount(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    const count = await userMessageService.getUnreadCount(userId);

    res.json({
      success: true,
      data: { count },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch unread count',
    });
  }
}

/**
 * Mark a message as read
 */
export async function markAsRead(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;
    const { messageId } = req.params;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    if (!messageId) {
      return res.status(400).json({
        success: false,
        message: 'Message ID is required',
      });
    }

    await userMessageService.markMessageAsRead(messageId, userId);

    res.json({
      success: true,
      message: 'Message marked as read',
    });
  } catch (error: any) {
    
    if (error.message === 'Unauthorized') {
      return res.status(403).json({
        success: false,
        message: 'You do not have access to this message',
      });
    }

    res.status(500).json({
      success: false,
      message: 'Failed to mark message as read',
    });
  }
}

/**
 * Mark all messages as read
 */
export async function markAllAsRead(req: Request, res: Response) {
  try {
    const userId = (req as any).user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized',
      });
    }

    await userMessageService.markAllAsRead(userId);

    res.json({
      success: true,
      message: 'All messages marked as read',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to mark all messages as read',
    });
  }
}

/**
 * Create a new message (Admin only)
 */
export async function createMessage(req: Request, res: Response) {
  try {
    const { userId, userEmail, title, content, type, expiresAt } = req.body;
    const sentBy = (req as any).user?.id;

    if (!title || !content) {
      return res.status(400).json({
        success: false,
        message: 'Title and content are required',
      });
    }

    // If userEmail is provided, find the user by email
    let targetUserId = userId || null;
    if (userEmail && !userId) {
      const user = await userMessageService.getUserByEmail(userEmail);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found with the provided email address',
        });
      }
      targetUserId = user.id;
    }

    const message = await userMessageService.createMessage({
      userId: targetUserId,
      title,
      content,
      type: type || 'INFO',
      sentBy,
      expiresAt: expiresAt ? new Date(expiresAt) : undefined,
    });

    res.json({
      success: true,
      message: 'Message created successfully',
      data: { message },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create message',
    });
  }
}

/**
 * Delete a message (Admin only)
 */
export async function deleteMessage(req: Request, res: Response) {
  try {
    const { messageId } = req.params;

    if (!messageId) {
      return res.status(400).json({
        success: false,
        message: 'Message ID is required',
      });
    }

    await userMessageService.deleteMessage(messageId);

    res.json({
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
    });
  }
}

/**
 * Get all messages (Admin only)
 */
export async function getAllMessages(req: Request, res: Response) {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const messages = await userMessageService.getAllMessages(limit);

    res.json({
      success: true,
      data: { messages },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
    });
  }
}

