/**
 * Balance Reconciliation Routes
 * 
 * Admin-only routes for checking and fixing locked balance discrepancies
 */

import { Router, Request, Response } from 'express';
import prisma from '../config/database';
import { AtomicEscrowService } from '../services/payments/atomicEscrowService';
import logger from '../utils/logger';

const router = Router();

/**
 * GET /api/admin/balance/check/:userId
 * Check if a user's locked balance matches expected value
 */
router.get('/check/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      res.status(400).json({ success: false, message: 'User ID is required' });
      return;
    }

    const result = await AtomicEscrowService.reconcileLockedBalance(userId, true); // dry run
    
    res.json({
      success: true,
      data: {
        userId: result.userId,
        actualLockedBalance: result.actualLockedBalance,
        expectedLockedBalance: result.expectedLockedBalance,
        discrepancy: result.discrepancy,
        hasDiscrepancy: Math.abs(result.discrepancy) > 0.01,
        breakdown: result.breakdown,
      }
    });
  } catch (error: any) {
    logger.error(`[BalanceReconciliation] Check failed: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/admin/balance/fix/:userId
 * Fix a user's locked balance discrepancy
 */
router.post('/fix/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      res.status(400).json({ success: false, message: 'User ID is required' });
      return;
    }

    const result = await AtomicEscrowService.reconcileLockedBalance(userId, false); // actual fix
    
    res.json({
      success: true,
      message: result.wasFixed 
        ? `Fixed locked balance from ${result.actualLockedBalance} to ${result.expectedLockedBalance}`
        : 'No fix needed - balance is already correct',
      data: {
        userId: result.userId,
        previousBalance: result.actualLockedBalance,
        newBalance: result.expectedLockedBalance,
        discrepancy: result.discrepancy,
        wasFixed: result.wasFixed,
        breakdown: result.breakdown,
      }
    });
  } catch (error: any) {
    logger.error(`[BalanceReconciliation] Fix failed: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/admin/balance/check-all
 * Check all users for locked balance discrepancies
 */
router.get('/check-all', async (req: Request, res: Response) => {
  try {
    const { limit = 100 } = req.query;
    
    // Get all users with wallets
    const wallets = await prisma.wallet.findMany({
      take: Number(limit),
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true }
        }
      }
    });

    const results: any[] = [];
    let totalDiscrepancy = 0;
    let usersWithDiscrepancy = 0;

    for (const wallet of wallets) {
      try {
        const result = await AtomicEscrowService.reconcileLockedBalance(wallet.userId, true);
        
        if (Math.abs(result.discrepancy) > 0.01) {
          usersWithDiscrepancy++;
          totalDiscrepancy += result.discrepancy;
          
          results.push({
            userId: wallet.userId,
            email: wallet.user?.email,
            name: `${wallet.user?.firstName || ''} ${wallet.user?.lastName || ''}`.trim(),
            actualLockedBalance: result.actualLockedBalance,
            expectedLockedBalance: result.expectedLockedBalance,
            discrepancy: result.discrepancy,
            breakdown: result.breakdown,
          });
        }
      } catch (err: any) {
        logger.warn(`[BalanceReconciliation] Failed to check user ${wallet.userId}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      data: {
        totalUsersChecked: wallets.length,
        usersWithDiscrepancy,
        totalDiscrepancy: Math.round(totalDiscrepancy * 100) / 100,
        discrepancies: results.sort((a, b) => Math.abs(b.discrepancy) - Math.abs(a.discrepancy)),
      }
    });
  } catch (error: any) {
    logger.error(`[BalanceReconciliation] Check-all failed: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * POST /api/admin/balance/fix-all
 * Fix all users with locked balance discrepancies
 */
router.post('/fix-all', async (req: Request, res: Response) => {
  try {
    const { limit = 100 } = req.query;
    
    // Get all users with wallets
    const wallets = await prisma.wallet.findMany({
      take: Number(limit),
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true }
        }
      }
    });

    const fixedUsers: any[] = [];
    let totalFixed = 0;

    for (const wallet of wallets) {
      try {
        const result = await AtomicEscrowService.reconcileLockedBalance(wallet.userId, false);
        
        if (result.wasFixed) {
          totalFixed++;
          fixedUsers.push({
            userId: wallet.userId,
            email: wallet.user?.email,
            name: `${wallet.user?.firstName || ''} ${wallet.user?.lastName || ''}`.trim(),
            previousBalance: result.actualLockedBalance,
            newBalance: result.expectedLockedBalance,
            discrepancy: result.discrepancy,
          });
        }
      } catch (err: any) {
        logger.warn(`[BalanceReconciliation] Failed to fix user ${wallet.userId}: ${err.message}`);
      }
    }

    res.json({
      success: true,
      message: `Fixed ${totalFixed} users with locked balance discrepancies`,
      data: {
        totalUsersChecked: wallets.length,
        totalFixed,
        fixedUsers,
      }
    });
  } catch (error: any) {
    logger.error(`[BalanceReconciliation] Fix-all failed: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
});

/**
 * GET /api/admin/balance/details/:userId
 * Get detailed breakdown of what's contributing to locked balance
 */
router.get('/details/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    if (!userId) {
      res.status(400).json({ success: false, message: 'User ID is required' });
      return;
    }

    // Get user info
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, firstName: true, lastName: true }
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    // Get wallet
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      res.status(404).json({ success: false, message: 'Wallet not found' });
      return;
    }

    // Get expected breakdown
    const expected = await AtomicEscrowService.calculateExpectedLockedBalance(userId);

    // Get all open bet offers
    const betOffers = await prisma.betOffer.findMany({
      where: {
        userId,
        status: { in: ['open', 'partially_filled'] },
        amountOpen: { gt: 0 },
      },
      select: { 
        id: true, 
        publicId: true, 
        optionKey: true, 
        amountOpen: true, 
        amountTotal: true,
        status: true,
        createdAt: true,
      },
    });

    // Get all active bet legs
    const betLegs = await prisma.betAcceptLeg.findMany({
      where: {
        OR: [
          { makerUserId: userId },
          { takerUserId: userId },
        ],
        status: { in: ['live', 'matched'] },
      },
      select: {
        id: true,
        amount: true,
        status: true,
        termsSnapshot: true,
        makerUserId: true,
        takerUserId: true,
        createdAt: true,
        offer: {
          select: { publicId: true, optionKey: true }
        }
      },
    });

    // Get open P2P orders
    const p2pOrders = await prisma.p2POrder.findMany({
      where: {
        creatorId: userId,
        status: 'OPEN',
        orderType: 'SELL',
      },
      select: {
        id: true,
        coinAmount: true,
        description: true,
        createdAt: true,
      },
    });

    // Get active P2P trades
    const p2pTrades = await prisma.p2PTrade.findMany({
      where: {
        sellerId: userId,
        status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] },
      },
      select: {
        id: true,
        coinAmount: true,
        status: true,
        paymentDetails: true,
        createdAt: true,
      },
    });

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          name: `${user.firstName || ''} ${user.lastName || ''}`.trim(),
        },
        wallet: {
          balance: wallet.balance.toNumber(),
          lockedBalance: wallet.lockedBalance.toNumber(),
          total: wallet.balance.toNumber() + wallet.lockedBalance.toNumber(),
        },
        expected: {
          expectedLockedBalance: expected.expectedLockedBalance,
          breakdown: expected.breakdown,
        },
        discrepancy: Math.round((wallet.lockedBalance.toNumber() - expected.expectedLockedBalance) * 100) / 100,
        details: {
          betOffers: betOffers.map(o => ({
            id: o.id,
            publicId: o.publicId,
            optionKey: o.optionKey,
            amountOpen: (o.amountOpen as any).toNumber ? (o.amountOpen as any).toNumber() : Number(o.amountOpen),
            amountTotal: (o.amountTotal as any).toNumber ? (o.amountTotal as any).toNumber() : Number(o.amountTotal),
            status: o.status,
            createdAt: o.createdAt,
          })),
          betLegs: betLegs.map(l => {
            let userStake = 0;
            try {
              const snap = JSON.parse(l.termsSnapshot || '{}');
              if (l.makerUserId === userId) {
                userStake = Number(snap.makerStake || 0);
              } else {
                userStake = Number(snap.takerStake || l.amount);
              }
            } catch {
              userStake = (l.amount as any).toNumber ? (l.amount as any).toNumber() : Number(l.amount);
            }
            return {
              id: l.id,
              offerPublicId: l.offer?.publicId,
              optionKey: l.offer?.optionKey,
              role: l.makerUserId === userId ? 'maker' : 'taker',
              userStake,
              status: l.status,
              createdAt: l.createdAt,
            };
          }),
          p2pOrders: p2pOrders.map(o => {
            const chargeMatch = o.description?.match(/CHARGE:([\d.]+)/);
            const chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
            const coinAmount = (o.coinAmount as any).toNumber ? (o.coinAmount as any).toNumber() : Number(o.coinAmount);
            return {
              id: o.id,
              coinAmount,
              chargeAmount,
              totalLocked: coinAmount + chargeAmount,
              createdAt: o.createdAt,
            };
          }),
          p2pTrades: p2pTrades.map(t => {
            let chargeAmount = 0;
            try {
              const details = JSON.parse(t.paymentDetails || '{}');
              chargeAmount = details.chargeAmount || 0;
            } catch {}
            const coinAmount = (t.coinAmount as any).toNumber ? (t.coinAmount as any).toNumber() : Number(t.coinAmount);
            return {
              id: t.id,
              coinAmount,
              chargeAmount,
              totalLocked: coinAmount + chargeAmount,
              status: t.status,
              createdAt: t.createdAt,
            };
          }),
        },
      }
    });
  } catch (error: any) {
    logger.error(`[BalanceReconciliation] Details failed: ${error.message}`);
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;

