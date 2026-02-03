import { Router, Response, Request } from 'express';
import prisma from '../config/database';
import { authenticateToken } from '../middleware/auth';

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

/**
 * Get bank statistics for the last 7 days
 * Returns: Total transfers, P2P trades, coins traded, success rate
 */
const getBankStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Calculate date for 7 days ago
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Get completed transfers (sent + received) in last 7 days
    const transfers = await prisma.coinTransfer.findMany({
      where: {
        OR: [
          { senderId: userId },
          { recipientId: userId }
        ],
        status: 'COMPLETED',
        completedAt: {
          gte: sevenDaysAgo
        }
      }
    });

    const totalTransfers = transfers.length;
    const coinsTransferred = transfers.reduce((sum, t) => sum + t.coinAmount.toNumber(), 0);

    // Get P2P trades (as buyer or seller) in last 7 days
    const p2pTrades = await prisma.p2PTrade.findMany({
      where: {
        OR: [
          { buyerId: userId },
          { sellerId: userId }
        ],
        createdAt: {
          gte: sevenDaysAgo
        }
      }
    });

    const totalP2PTrades = p2pTrades.length;
    const completedP2PTrades = p2pTrades.filter(t => t.status === 'COMPLETED').length;
    const coinsTraded = p2pTrades
      .filter(t => t.status === 'COMPLETED')
      .reduce((sum, t) => sum + t.coinAmount.toNumber(), 0);

    // Calculate success rate (completed / total attempts)
    const totalAttempts = totalTransfers + totalP2PTrades;
    const completedAttempts = totalTransfers + completedP2PTrades; // transfers are already filtered by COMPLETED
    const successRate = totalAttempts > 0 
      ? Math.round((completedAttempts / totalAttempts) * 100) 
      : 0;

    res.json({
      success: true,
      data: {
        totalTransfers,
        totalP2PTrades,
        coinsTraded: coinsTransferred + coinsTraded,
        successRate,
        period: '7 days'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch bank statistics'
    });
  }
};

router.get('/stats', authenticateToken, getBankStats);

export default router;

