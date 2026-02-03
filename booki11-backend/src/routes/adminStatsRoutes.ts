import { Router, Response, Request } from 'express';
import prisma from '../config/database';

const router = Router();

/**
 * Middleware to verify admin API key from partners platform
 */
const verifyAdminApiKey = (req: Request, res: Response, next: Function) => {
  const apiKey = req.headers['x-api-key'];
  const expectedApiKey = process.env.BACKEND_API_KEY;

  if (!apiKey || !expectedApiKey || apiKey !== expectedApiKey) {
    res.status(401).json({ success: false, message: 'Unauthorized' });
    return;
  }

  next();
};

/**
 * Get transfer charge statistics for admin dashboard
 * Returns: Current month charges, total charges
 */
const getTransferChargeStats = async (req: Request, res: Response): Promise<void> => {
  try {
    // Calculate date for current month start
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    // Get current month transfer charges
    const currentMonthCharges = await prisma.transferCharge.aggregate({
      where: {
        createdAt: {
          gte: monthStart
        }
      },
      _sum: {
        chargeAmount: true
      }
    });

    // Get total transfer charges (all time)
    const totalCharges = await prisma.transferCharge.aggregate({
      _sum: {
        chargeAmount: true
      }
    });

    res.json({
      success: true,
      data: {
        currentMonthCharges: currentMonthCharges._sum.chargeAmount?.toNumber() || 0,
        totalCharges: totalCharges._sum.chargeAmount?.toNumber() || 0,
        currency: 'coins'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch transfer charge statistics'
    });
  }
};

router.get('/transfer-charges/stats', verifyAdminApiKey, getTransferChargeStats);

export default router;

