import { Router } from 'express';
import { P2PService } from '../services/p2pService';
import { authenticateToken } from '../middleware/auth';
import { validateP2POrder, validateTradeCreation, validatePaymentAction } from '../middleware/p2pValidation';
import { Request, Response } from 'express';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    emailVerified: boolean;
    isActive: boolean;
  };
}

const router = Router();

const createOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if user account is active and email is verified
    const user = req.user;
    if (!user?.emailVerified) {
      res.status(403).json({ 
        success: false, 
        message: 'Please verify your email address before creating P2P orders. Logout and login to verify.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    if (!user?.isActive) {
      res.status(403).json({ 
        success: false, 
        message: 'Your account is currently inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const { orderType, coinAmount, pricePerCoin, minLimit, maxLimit, paymentMethods, description } = req.body;

    if (!orderType || !coinAmount || !pricePerCoin || !paymentMethods) {
      res.status(400).json({ success: false, message: 'Missing required fields' });
      return;
    }

    const order = await P2PService.createOrder(userId, {
      orderType,
      coinAmount,
      pricePerCoin,
      minLimit,
      maxLimit,
      paymentMethods,
      description
    });

    res.json({ success: true, data: order });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to create order'
    });
  }
};

const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderType, limit = 20, offset = 0 } = req.query;

    const orders = await P2PService.getOrders({
      orderType: orderType as 'BUY' | 'SELL',
      limit: parseInt(limit as string),
      offset: parseInt(offset as string)
    });

    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
};

const createTrade = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if user account is active and email is verified
    const user = req.user;
    if (!user?.emailVerified) {
      res.status(403).json({ 
        success: false, 
        message: 'Please verify your email address before creating P2P trades. Logout and login to verify.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    if (!user?.isActive) {
      res.status(403).json({ 
        success: false, 
        message: 'Your account is currently inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const { orderId } = req.params;
    const { tradeAmount, paymentMethod } = req.body;

    if (!orderId || !tradeAmount || !paymentMethod) {
      res.status(400).json({ success: false, message: 'Order ID, trade amount and payment method required' });
      return;
    }

    const trade = await P2PService.createTrade(orderId, userId, tradeAmount, paymentMethod);
    res.json({ success: true, data: trade });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to create trade'
    });
  }
};

const confirmPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { tradeId } = req.params;
    
    if (!tradeId) {
      res.status(400).json({ success: false, message: 'Trade ID required' });
      return;
    }

    await P2PService.confirmPayment(tradeId, userId);
    res.json({ success: true, message: 'Payment confirmation sent' });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to confirm payment'
    });
  }
};

const acceptPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { tradeId } = req.params;
    
    if (!tradeId) {
      res.status(400).json({ success: false, message: 'Trade ID required' });
      return;
    }

    await P2PService.acceptPayment(tradeId, userId);
    res.json({ success: true, message: 'Payment accepted, trade completed' });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to accept payment'
    });
  }
};

const getMyTrades = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { limit = 20, offset = 0 } = req.query;
    const trades = await P2PService.getMyTrades(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ success: true, data: trades });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch trades'
    });
  }
};

const deleteOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { orderId } = req.params;
    
    if (!orderId) {
      res.status(400).json({ success: false, message: 'Order ID required' });
      return;
    }

    await P2PService.deleteOrder(orderId, userId);
    res.json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to delete order'
    });
  }
};

const getMyOrders = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { limit = 20, offset = 0 } = req.query;
    const orders = await P2PService.getMyOrders(
      userId,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ success: true, data: orders });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders'
    });
  }
};

const sendMessage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { tradeId } = req.params;
    const { content, messageType = 'CHAT' } = req.body;
    
    if (!tradeId || !content) {
      res.status(400).json({ success: false, message: 'Trade ID and content required' });
      return;
    }

    const message = await P2PService.sendMessage(tradeId, userId, content, messageType);
    res.json({ success: true, data: message });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to send message'
    });
  }
};

const getTradeMessages = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const { tradeId } = req.params;
    
    if (!tradeId) {
      res.status(400).json({ success: false, message: 'Trade ID required' });
      return;
    }

    const messages = await P2PService.getTradeMessages(tradeId, userId);
    res.json({ success: true, data: messages });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error instanceof Error ? error.message : 'Failed to fetch messages'
    });
  }
};

// CRITICAL: Rate limiting for security
const { rateLimit } = require('../middleware/rateLimit');

router.get('/orders', getOrders);

router.post('/create-order', 
  rateLimit({ keyPrefix: 'p2p:create', limit: 10, windowSec: 3600 }), // Max 10 orders/hour
  authenticateToken, 
  validateP2POrder, 
  createOrder
);

router.post('/:orderId/trade', 
  rateLimit({ keyPrefix: 'p2p:trade', limit: 20, windowSec: 3600 }), // Max 20 trades/hour
  authenticateToken, 
  validateTradeCreation, 
  createTrade
);

router.post('/trades/:tradeId/confirm-payment', 
  rateLimit({ keyPrefix: 'p2p:confirm', limit: 10, windowSec: 600 }), // Max 10/10min
  authenticateToken, 
  validatePaymentAction, 
  confirmPayment
);

router.post('/trades/:tradeId/accept-payment', 
  rateLimit({ keyPrefix: 'p2p:accept', limit: 10, windowSec: 600 }), // Max 10/10min
  authenticateToken, 
  validatePaymentAction, 
  acceptPayment
);

router.get('/my-trades', authenticateToken, getMyTrades);
router.delete('/orders/:orderId', authenticateToken, deleteOrder);
router.get('/my-orders', authenticateToken, getMyOrders);
router.post('/trades/:tradeId/messages', authenticateToken, sendMessage);
router.get('/trades/:tradeId/messages', authenticateToken, getTradeMessages);

export default router;
