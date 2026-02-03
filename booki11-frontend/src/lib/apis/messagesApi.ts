import { apiRequest } from './index';

export interface UserMessage {
  id: string;
  userId: string | null;
  title: string;
  content: string;
  type: 'INFO' | 'PROMOTION' | 'WARNING' | 'ALERT';
  isRead: boolean;
  sentBy: string | null;
  createdAt: string;
  expiresAt: string | null;
}

/**
 * Get user messages for last N days
 */
export async function getUserMessages(days: number = 7) {
  return apiRequest(`/api/v1/messages/my-messages?days=${days}`);
}

/**
 * Get unread message count
 */
export async function getUnreadCount() {
  return apiRequest('/api/v1/messages/unread-count');
}

/**
 * Mark a message as read
 */
export async function markAsRead(messageId: string) {
  return apiRequest(`/api/v1/messages/${messageId}/read`, {
    method: 'PATCH',
  });
}

/**
 * Mark all messages as read
 */
export async function markAllAsRead() {
  return apiRequest('/api/v1/messages/mark-all-read', {
    method: 'PATCH',
  });
}

export const messagesApi = {
  getUserMessages,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};

