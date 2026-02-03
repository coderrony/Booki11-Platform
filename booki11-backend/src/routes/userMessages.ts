import express from 'express';
import * as userMessageController from '../controllers/userMessageController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

/**
 * Middleware to verify API key from admin panel
 */
const verifyAdminApiKey = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const apiKey = req.headers['x-api-key'];
  const expectedKey = process.env.BACKEND_API_KEY;
  
  if (apiKey && expectedKey && apiKey === expectedKey) {
    return next();
  }
  
  // If no API key or wrong key, fall through to regular auth
  return authenticateToken(req, res, next);
};

/**
 * User endpoints
 */
router.get('/my-messages', authenticateToken, userMessageController.getUserMessages);
router.get('/unread-count', authenticateToken, userMessageController.getUnreadCount);
router.patch('/:messageId/read', authenticateToken, userMessageController.markAsRead);
router.patch('/mark-all-read', authenticateToken, userMessageController.markAllAsRead);

/**
 * Admin endpoints (accepts API key or JWT token)
 */
router.post('/create', verifyAdminApiKey, userMessageController.createMessage);
router.delete('/:messageId', verifyAdminApiKey, userMessageController.deleteMessage);
router.get('/all', verifyAdminApiKey, userMessageController.getAllMessages);

export default router;

