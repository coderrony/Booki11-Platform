import { Router, Request, Response } from 'express';
import prisma from '../config/database';
import { getIO } from '../realtime/io';
import logger from '../utils/logger';

const router = Router();

/**
 * Get all wallets with stuck locked balances
 * (locked balance > 0 but no active bets/trades)
 */
router.get('/stuck-locked-balances', async (req: Request, res: Response): Promise<void> => {
  try {
    const walletsWithLockedBalance = await prisma.wallet.findMany({
      where: { 
        lockedBalance: { gt: 0 } 
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } }
      }
    });

    const stuckBalances: Array<{
      userId: string;
      userName: string;
      email: string;
      balance: number;
      lockedBalance: number;
      activeLegs: number;
      activeP2POrders: number;
      activeP2PTrades: number;
      isStuck: boolean;
    }> = [];

    for (const wallet of walletsWithLockedBalance) {
      const locked = wallet.lockedBalance?.toNumber() || 0;
      const balance = wallet.balance?.toNumber() || 0;

      // Check if user has active matched legs
      const activeLegs = await prisma.betAcceptLeg.count({
        where: {
          OR: [
            { makerUserId: wallet.userId },
            { takerUserId: wallet.userId }
          ],
          status: 'matched'
        }
      });

      // Check if user has active P2P orders (SELL orders lock balance)
      const activeP2POrders = await prisma.p2POrder.count({
        where: {
          creatorId: wallet.userId,
          status: 'OPEN',
          orderType: 'SELL'
        }
      });

      // Check if user has active P2P trades (sellers have locked funds)
      const activeP2PTrades = await prisma.p2PTrade.count({
        where: {
          sellerId: wallet.userId,
          status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] }
        }
      });

      const isStuck = locked > 0 && activeLegs === 0 && activeP2POrders === 0 && activeP2PTrades === 0;

      stuckBalances.push({
        userId: wallet.userId,
        userName: `${wallet.user.firstName} ${wallet.user.lastName}`,
        email: wallet.user.email,
        balance,
        lockedBalance: locked,
        activeLegs,
        activeP2POrders,
        activeP2PTrades,
        isStuck
      });
    }

    // Separate stuck and justified locked balances
    const stuck = stuckBalances.filter(w => w.isStuck);
    const justified = stuckBalances.filter(w => !w.isStuck);

    res.json({
      success: true,
      data: {
        stuckCount: stuck.length,
        justifiedCount: justified.length,
        totalLockedAmount: stuckBalances.reduce((sum, w) => sum + w.lockedBalance, 0),
        stuckLockedAmount: stuck.reduce((sum, w) => sum + w.lockedBalance, 0),
        stuck,
        justified
      }
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to check stuck locked balances'
    });
  }
});

/**
 * Release stuck locked balance for a specific user
 */
router.post('/release-stuck-balance', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, adminId, reason } = req.body;

    if (!userId || !adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: userId, adminId'
      });
      return;
    }

    // Verify user has stuck locked balance
    const wallet = await prisma.wallet.findUnique({
      where: { userId },
      include: { user: true }
    });

    if (!wallet) {
      res.status(404).json({
        success: false,
        message: 'Wallet not found'
      });
      return;
    }

    const lockedAmount = wallet.lockedBalance.toNumber();

    if (lockedAmount <= 0) {
      res.status(400).json({
        success: false,
        message: 'No locked balance to release'
      });
      return;
    }

    // Check if locked balance is justified
    const [activeLegs, activeOrders, activeTrades] = await Promise.all([
      prisma.betAcceptLeg.count({
        where: {
          OR: [{ makerUserId: userId }, { takerUserId: userId }],
          status: 'matched'
        }
      }),
      prisma.p2POrder.count({
        where: { creatorId: userId, status: 'OPEN', orderType: 'SELL' }
      }),
      prisma.p2PTrade.count({
        where: {
          sellerId: userId,
          status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] }
        }
      })
    ]);

    if (activeLegs > 0 || activeOrders > 0 || activeTrades > 0) {
      res.status(400).json({
        success: false,
        message: 'Cannot release locked balance - user has active bets/trades',
        data: {
          activeLegs,
          activeOrders,
          activeTrades
        }
      });
      return;
    }

    // Release locked balance
    await prisma.$transaction(async (tx) => {
      const currentBalance = wallet.balance.toNumber();
      const newBalance = currentBalance + lockedAmount;

      await tx.wallet.update({
        where: { userId },
        data: {
          balance: newBalance,
          lockedBalance: 0
        }
      });

      await tx.transaction.create({
        data: {
          userId,
          walletId: wallet.id,
          type: 'ESCROW_RELEASE',
          amount: lockedAmount,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          referenceId: adminId,
          referenceType: 'admin_stuck_balance_release',
          description: `Admin released stuck locked balance: ${lockedAmount} coins. Reason: ${reason || 'No active bets/trades found'}`,
          status: 'COMPLETED'
        }
      });
    });

    // Broadcast balance update
    try {
      const io = getIO();
      const updatedWallet = await prisma.wallet.findUnique({ where: { userId } });
      if (updatedWallet) {
        io.to(`user_${userId}`).emit('balance_updated', {
          balance: updatedWallet.balance.toNumber(),
          lockedBalance: updatedWallet.lockedBalance.toNumber()
        });
      }
    } catch (socketErr) {
    }

    res.json({
      success: true,
      message: 'Stuck locked balance released successfully',
      data: {
        userId,
        userName: `${wallet.user.firstName} ${wallet.user.lastName}`,
        amountReleased: lockedAmount
      }
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to release stuck locked balance'
    });
  }
});

/**
 * Bulk release all stuck locked balances
 */
router.post('/bulk-release-stuck-balances', async (req: Request, res: Response): Promise<void> => {
  try {
    const { adminId, reason } = req.body;

    if (!adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required field: adminId'
      });
      return;
    }

    // Find all stuck locked balances
    const walletsWithLockedBalance = await prisma.wallet.findMany({
      where: { lockedBalance: { gt: 0 } },
      include: { user: true }
    });

    const usersToFix: Array<{
      userId: string;
      userName: string;
      lockedAmount: number;
    }> = [];

    for (const wallet of walletsWithLockedBalance) {
      const locked = wallet.lockedBalance.toNumber();

      const [activeLegs, activeOrders, activeTrades] = await Promise.all([
        prisma.betAcceptLeg.count({
          where: {
            OR: [{ makerUserId: wallet.userId }, { takerUserId: wallet.userId }],
            status: 'matched'
          }
        }),
        prisma.p2POrder.count({
          where: { creatorId: wallet.userId, status: 'OPEN', orderType: 'SELL' }
        }),
        prisma.p2PTrade.count({
          where: {
            sellerId: wallet.userId,
            status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] }
          }
        })
      ]);

      if (locked > 0 && activeLegs === 0 && activeOrders === 0 && activeTrades === 0) {
        usersToFix.push({
          userId: wallet.userId,
          userName: `${wallet.user.firstName} ${wallet.user.lastName}`,
          lockedAmount: locked
        });
      }
    }

    if (usersToFix.length === 0) {
      res.json({
        success: true,
        message: 'No stuck locked balances found',
        data: {
          count: 0,
          totalReleased: 0
        }
      });
      return;
    }

    // Release all stuck balances
    let successCount = 0;
    let totalReleased = 0;
    const errors: any[] = [];

    for (const user of usersToFix) {
      try {
        await prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUnique({ where: { userId: user.userId } });
          if (!wallet) throw new Error('Wallet not found');

          const currentBalance = wallet.balance.toNumber();
          const currentLocked = wallet.lockedBalance.toNumber();
          const newBalance = currentBalance + currentLocked;

          await tx.wallet.update({
            where: { userId: user.userId },
            data: {
              balance: newBalance,
              lockedBalance: 0
            }
          });

          await tx.transaction.create({
            data: {
              userId: user.userId,
              walletId: wallet.id,
              type: 'ESCROW_RELEASE',
              amount: currentLocked,
              balanceBefore: currentBalance,
              balanceAfter: newBalance,
              referenceId: adminId,
              referenceType: 'admin_bulk_stuck_balance_release',
              description: `Admin bulk released stuck locked balance: ${currentLocked} coins. Reason: ${reason || 'No active bets/trades found'}`,
              status: 'COMPLETED'
            }
          });
        });

        successCount++;
        totalReleased += user.lockedAmount;

        // Broadcast balance update
        try {
          const io = getIO();
          const updatedWallet = await prisma.wallet.findUnique({ where: { userId: user.userId } });
          if (updatedWallet) {
            io.to(`user_${user.userId}`).emit('balance_updated', {
              balance: updatedWallet.balance.toNumber(),
              lockedBalance: updatedWallet.lockedBalance.toNumber()
            });
          }
        } catch {}

      } catch (error: any) {
        errors.push({
          userId: user.userId,
          userName: user.userName,
          error: error?.message
        });
      }
    }

    res.json({
      success: true,
      message: `Released ${successCount} stuck locked balances`,
      data: {
        totalFound: usersToFix.length,
        successCount,
        errorCount: errors.length,
        totalReleased,
        errors: errors.length > 0 ? errors : undefined
      }
    });

  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to bulk release stuck locked balances'
    });
  }
});

export default router;

