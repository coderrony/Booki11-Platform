import { Router, Response, Request } from 'express';
import prisma from '../config/database';
import { getIO } from '../realtime/io';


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
 * Get all P2P orders with filters
 */
const getAllP2POrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, orderType, limit = 50, offset = 0 } = req.query;

    const where: any = {};
    if (status) where.status = status;
    if (orderType) where.orderType = orderType;

    const [orders, total] = await Promise.all([
      prisma.p2POrder.findMany({
        where,
        include: {
          creator: {
            select: { id: true, firstName: true, lastName: true, email: true }
          },
          trades: {
            where: { status: { not: 'CANCELLED' } }
          }
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      }),
      prisma.p2POrder.count({ where })
    ]);

    const ordersData = orders.map(order => ({
      ...order,
      coinAmount: order.coinAmount.toNumber(),
      pricePerCoin: order.pricePerCoin.toNumber(),
      totalAmount: order.totalAmount.toNumber(),
      minLimit: order.minLimit?.toNumber(),
      maxLimit: order.maxLimit?.toNumber(),
      paymentMethods: JSON.parse(order.paymentMethods),
      activeTrades: order.trades.length
    }));

    res.json({
      success: true,
      data: {
        orders: ordersData,
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch P2P orders'
    });
  }
};

/**
 * Get all P2P trades with filters
 */
const getAllP2PTrades = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;

    const where: any = {};
    if (status) where.status = status;

    const [trades, total] = await Promise.all([
      prisma.p2PTrade.findMany({
        where,
        include: {
          buyer: { select: { id: true, firstName: true, lastName: true, email: true } },
          seller: { select: { id: true, firstName: true, lastName: true, email: true } },
          order: true
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit as string),
        skip: parseInt(offset as string)
      }),
      prisma.p2PTrade.count({ where })
    ]);

    const tradesData = trades.map(trade => ({
      ...trade,
      coinAmount: trade.coinAmount.toNumber(),
      pricePerCoin: trade.pricePerCoin.toNumber(),
      totalAmount: trade.totalAmount.toNumber(),
      paymentDetails: JSON.parse(trade.paymentDetails)
    }));

    res.json({
      success: true,
      data: {
        trades: tradesData,
        total,
        limit: parseInt(limit as string),
        offset: parseInt(offset as string)
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch P2P trades'
    });
  }
};

/**
 * Cancel P2P order and refund locked balance (Admin action)
 */
const cancelOrderAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    const order = await prisma.p2POrder.findUnique({
      where: { id: orderId },
      include: { 
        trades: true,
        creator: { select: { firstName: true, lastName: true, email: true } }
      }
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    // Cancel all active trades first
    const activeTrades = order.trades.filter(t => t.status !== 'CANCELLED' && t.status !== 'COMPLETED');
    for (const trade of activeTrades) {
      await prisma.p2PTrade.update({
        where: { id: trade.id },
        data: { status: 'CANCELLED' }
      });
    }

    // Refund locked balance for SELL orders
    if (order.orderType === 'SELL') {
      const userWallet = await prisma.wallet.findUnique({
        where: { userId: order.creatorId }
      });

      if (userWallet) {
        // Extract charge from description
        const chargeMatch = order.description?.match(/CHARGE:([\d.]+)/);
        const chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
        const coinAmount = order.coinAmount.toNumber();
        const totalLocked = coinAmount + chargeAmount;

        const newBalance = userWallet.balance.toNumber() + totalLocked;
        const newLockedBalance = Math.max(0, userWallet.lockedBalance.toNumber() - totalLocked);

        await prisma.wallet.update({
          where: { userId: order.creatorId },
          data: {
            balance: newBalance,
            lockedBalance: newLockedBalance
          }
        });

        // Record transaction
        await prisma.transaction.create({
          data: {
            userId: order.creatorId,
            walletId: userWallet.id,
            type: 'ESCROW_RELEASE',
            amount: totalLocked,
            balanceBefore: userWallet.balance.toNumber(),
            balanceAfter: newBalance,
            referenceId: order.id,
            referenceType: 'admin_cancel_p2p',
            description: `Admin cancelled P2P order: ${coinAmount} coins + ${chargeAmount} charge refunded. Reason: ${reason || 'Admin action'}`,
            status: 'COMPLETED'
          }
        });

        // Emit balance update
        try {
          const io = getIO();
          io.to(`user_${order.creatorId}`).emit('balance_updated', {
            balance: newBalance,
            lockedBalance: newLockedBalance
          });
        } catch {}
      }
    }

    // Update order status
    await prisma.p2POrder.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' }
    });

    // Send notification to user
    await prisma.userMessage.create({
      data: {
        userId: order.creatorId,
        title: 'P2P Order Cancelled by Admin',
        content: `Your P2P ${order.orderType} order for ${order.coinAmount.toNumber()} coins has been cancelled by admin. ${reason ? `Reason: ${reason}` : ''} Your locked balance has been refunded.`,
        type: 'WARNING',
        sentBy: 'admin'
      }
    });

    res.json({
      success: true,
      message: 'Order cancelled and balance refunded',
      data: {
        orderId,
        refundedAmount: order.coinAmount.toNumber()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order'
    });
  }
};

/**
 * Cancel P2P trade and refund locked balances (Admin action)
 */
const cancelTradeAdmin = async (req: Request, res: Response): Promise<void> => {
  try {
    const { tradeId } = req.params;
    const { reason } = req.body;

    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId },
      include: {
        buyer: { select: { id: true, firstName: true, lastName: true, email: true } },
        seller: { select: { id: true, firstName: true, lastName: true, email: true } },
        order: true
      }
    });

    if (!trade) {
      res.status(404).json({ success: false, message: 'Trade not found' });
      return;
    }

    // Refund locked coins based on order type
    if (trade.order.orderType === 'SELL') {
      // SELL order - Seller had locked coins (no charge for original SELL order creator)
      const sellerWallet = await prisma.wallet.findUnique({
        where: { userId: trade.sellerId }
      });

      if (sellerWallet) {
        // Extract charge from order description
        const chargeMatch = trade.order.description?.match(/CHARGE:([\d.]+)/);
        const chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
        const coinAmount = trade.coinAmount.toNumber();
        const totalLocked = coinAmount + chargeAmount; // Release both coins AND charge

        const newLockedBalance = Math.max(0, sellerWallet.lockedBalance.toNumber() - totalLocked);
        const newBalance = sellerWallet.balance.toNumber() + totalLocked;

        await prisma.wallet.update({
          where: { userId: trade.sellerId },
          data: {
            balance: newBalance,
            lockedBalance: newLockedBalance
          }
        });

        // Emit balance update
        try {
          const io = getIO();
          io.to(`user_${trade.sellerId}`).emit('balance_updated', {
            balance: newBalance,
            lockedBalance: newLockedBalance
          });
        } catch {}
      }
    } else {
      // BUY order - seller (trader) had locked coins + charge
      const sellerWallet = await prisma.wallet.findUnique({
        where: { userId: trade.sellerId }
      });

      if (sellerWallet) {
        const paymentDetails = JSON.parse(trade.paymentDetails);
        const chargeAmount = paymentDetails.chargeAmount || 0;
        const coinAmount = trade.coinAmount.toNumber();
        const totalLocked = coinAmount + chargeAmount;

        const newLockedBalance = Math.max(0, sellerWallet.lockedBalance.toNumber() - totalLocked);
        const newBalance = sellerWallet.balance.toNumber() + totalLocked;

        await prisma.wallet.update({
          where: { userId: trade.sellerId },
          data: {
            balance: newBalance,
            lockedBalance: newLockedBalance
          }
        });

        // Emit balance update
        try {
          const io = getIO();
          io.to(`user_${trade.sellerId}`).emit('balance_updated', {
            balance: newBalance,
            lockedBalance: newLockedBalance
          });
        } catch {}
      }
    }

    // Update trade status
    await prisma.p2PTrade.update({
      where: { id: tradeId },
      data: { status: 'CANCELLED' }
    });

    // CRITICAL: Also update the related order status to prevent double refund
    // If trade is cancelled, mark the original order as CANCELLED too
    await prisma.p2POrder.update({
      where: { id: trade.orderId },
      data: { status: 'CANCELLED' }
    });

    // Send notifications to both users
    await Promise.all([
      prisma.userMessage.create({
        data: {
          userId: trade.buyerId,
          title: 'P2P Trade Cancelled by Admin',
          content: `Your P2P trade has been cancelled by admin. ${reason ? `Reason: ${reason}` : ''} Your locked balance has been refunded if applicable.`,
          type: 'WARNING',
          sentBy: 'admin'
        }
      }),
      prisma.userMessage.create({
        data: {
          userId: trade.sellerId,
          title: 'P2P Trade Cancelled by Admin',
          content: `Your P2P trade has been cancelled by admin. ${reason ? `Reason: ${reason}` : ''} Your locked balance has been refunded.`,
          type: 'WARNING',
          sentBy: 'admin'
        }
      })
    ]);

    // CRITICAL: Emit socket notifications to both users
    try {
      const io = getIO();
      
      // Wait for database sync
      await new Promise(resolve => setTimeout(resolve, 200));
      
      // Notify both users that trade was cancelled by admin
      io.to(`user_${trade.buyerId}`).emit('p2p:trade:cancelled_by_admin', { tradeId: trade.id });
      io.to(`user_${trade.sellerId}`).emit('p2p:trade:cancelled_by_admin', { tradeId: trade.id });
      
      // CRITICAL: Also emit order cancellation (so order disappears from Sell Orders tab)
      io.emit('p2p:order:deleted', { orderId: trade.orderId });
      io.to(`user_${trade.order.creatorId}`).emit('p2p:order:cancelled_by_admin', { orderId: trade.orderId });
      
      // Emit balance updates
      const [buyerWallet, sellerWallet] = await Promise.all([
        prisma.wallet.findUnique({ where: { userId: trade.buyerId } }),
        prisma.wallet.findUnique({ where: { userId: trade.sellerId } })
      ]);

      if (buyerWallet) {
        io.to(`user_${trade.buyerId}`).emit('balance_updated', {
          balance: buyerWallet.balance.toNumber(),
          lockedBalance: buyerWallet.lockedBalance.toNumber()
        });
      }

      if (sellerWallet) {
        io.to(`user_${trade.sellerId}`).emit('balance_updated', {
          balance: sellerWallet.balance.toNumber(),
          lockedBalance: sellerWallet.lockedBalance.toNumber()
        });
      }

    } catch (socketError) {
    }

    res.json({
      success: true,
      message: 'Trade cancelled and balances refunded',
      data: { tradeId }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel trade'
    });
  }
};

/**
 * Get P2P statistics for admin dashboard
 */
const getP2PStats = async (req: Request, res: Response): Promise<void> => {
  try {
    const [
      totalOrders,
      activeOrders,
      completedOrders,
      totalTrades,
      activeTrades,
      completedTrades,
      pendingTrades
    ] = await Promise.all([
      prisma.p2POrder.count(),
      prisma.p2POrder.count({ where: { status: 'OPEN' } }),
      prisma.p2POrder.count({ where: { status: 'COMPLETED' } }),
      prisma.p2PTrade.count(),
      prisma.p2PTrade.count({ where: { status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] } } }),
      prisma.p2PTrade.count({ where: { status: 'COMPLETED' } }),
      prisma.p2PTrade.count({ where: { status: 'PENDING_PAYMENT' } })
    ]);

    res.json({
      success: true,
      data: {
        orders: {
          total: totalOrders,
          active: activeOrders,
          completed: completedOrders
        },
        trades: {
          total: totalTrades,
          active: activeTrades,
          completed: completedTrades,
          pending: pendingTrades
        }
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch P2P statistics'
    });
  }
};

/**
 * Manually settle P2P trade - Award coins to correct party
 */
const settleTrade = async (req: Request, res: Response): Promise<void> => {
  try {
    const { tradeId } = req.params;
    const { winnerId, reason } = req.body;

    if (!winnerId || !reason) {
      res.status(400).json({ success: false, message: 'Winner ID and reason required' });
      return;
    }

    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId },
      include: {
        buyer: { select: { id: true, firstName: true, lastName: true, email: true } },
        seller: { select: { id: true, firstName: true, lastName: true, email: true } },
        order: true
      }
    });

    if (!trade) {
      res.status(404).json({ success: false, message: 'Trade not found' });
      return;
    }

    if (trade.status === 'COMPLETED') {
      res.status(400).json({ success: false, message: 'Trade already completed' });
      return;
    }

    // Validate winner
    if (winnerId !== trade.buyerId && winnerId !== trade.sellerId) {
      res.status(400).json({ success: false, message: 'Invalid winner ID' });
      return;
    }

    const coinAmount = trade.coinAmount.toNumber();
    const loserId = winnerId === trade.buyerId ? trade.sellerId : trade.buyerId;
    const winner = winnerId === trade.buyerId ? trade.buyer : trade.seller;
    const loser = winnerId === trade.buyerId ? trade.seller : trade.buyer;

    // Extract charge
    let chargeAmount = 0;
    try {
      const paymentDetails = JSON.parse(trade.paymentDetails);
      chargeAmount = paymentDetails.chargeAmount || 0;
    } catch {
      const chargeMatch = trade.order.description?.match(/CHARGE:([\d.]+)/);
      chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
    }

    await prisma.$transaction(async (tx) => {
      // Release locked coins to winner (from loser's locked balance to winner's balance)
      const [loserWallet, winnerWallet] = await Promise.all([
        tx.wallet.findUnique({ where: { userId: loserId } }),
        tx.wallet.findUnique({ where: { userId: winnerId } })
      ]);

      if (!loserWallet || !winnerWallet) {
        throw new Error('Wallet not found');
      }

      // Release from locked balance
      const newLoserLocked = Math.max(0, loserWallet.lockedBalance.toNumber() - coinAmount);
      const newWinnerBalance = winnerWallet.balance.toNumber() + coinAmount;

      await tx.wallet.update({
        where: { userId: loserId },
        data: { lockedBalance: newLoserLocked }
      });

      await tx.wallet.update({
        where: { userId: winnerId },
        data: { balance: newWinnerBalance }
      });

      // Record transactions
      await tx.transaction.create({
        data: {
          userId: winnerId,
          walletId: winnerWallet.id,
          type: 'BET_PAYOUT',
          amount: coinAmount,
          balanceBefore: winnerWallet.balance.toNumber(),
          balanceAfter: newWinnerBalance,
          referenceId: trade.id,
          referenceType: 'admin_p2p_settlement',
          description: `Admin P2P settlement - ${coinAmount} coins awarded`,
          status: 'COMPLETED'
        }
      });

      // Deduct charge from locked balance (seller always pays charge)
      if (chargeAmount > 0) {
        const sellerWallet = await tx.wallet.findUnique({
          where: { userId: trade.sellerId }
        });

        if (sellerWallet) {
          const newLockedBalance = Math.max(0, sellerWallet.lockedBalance.toNumber() - chargeAmount);

          await tx.wallet.update({
            where: { userId: trade.sellerId },
            data: { lockedBalance: newLockedBalance }
          });

          await tx.transaction.create({
            data: {
              userId: trade.sellerId,
              walletId: sellerWallet.id,
              type: 'COMMISSION',
              amount: -chargeAmount,
              balanceBefore: sellerWallet.lockedBalance.toNumber(),
              balanceAfter: newLockedBalance,
              referenceId: trade.id,
              referenceType: 'admin_p2p_charge',
              description: `Admin P2P settlement - Charge deducted`,
              status: 'COMPLETED'
            }
          });

          // Record in TransferCharge table
          await tx.transferCharge.create({
            data: {
              userId: trade.sellerId,
              referenceId: trade.id,
              referenceType: 'P2P_TRADE',
              chargeAmount,
              chargeRate: chargeAmount / coinAmount,
              transactionAmount: coinAmount
            }
          });
        }
      }

      // Update trade status
      await tx.p2PTrade.update({
        where: { id: tradeId },
        data: {
          status: 'COMPLETED',
          completedAt: new Date()
        }
      });

      // Check if all trades for this order are now completed/cancelled
      const allOrderTrades = await tx.p2PTrade.findMany({
        where: { orderId: trade.orderId }
      });

      const hasActiveTrades = allOrderTrades.some(
        t => t.status !== 'COMPLETED' && t.status !== 'CANCELLED'
      );

      // If no active trades remain, mark order as COMPLETED
      if (!hasActiveTrades) {
        await tx.p2POrder.update({
          where: { id: trade.orderId },
          data: { 
            status: 'COMPLETED'
          }
        });
      }
    });

    // Send notifications
    try {
      const winnerName = winnerId === trade.buyerId 
        ? `${trade.buyer.firstName} ${trade.buyer.lastName}`
        : `${trade.seller.firstName} ${trade.seller.lastName}`;
      
      const loserName = loserId === trade.buyerId
        ? `${trade.buyer.firstName} ${trade.buyer.lastName}`
        : `${trade.seller.firstName} ${trade.seller.lastName}`;

      // Buyer message (green - coins received)
      await prisma.userMessage.create({
        data: {
          userId: trade.buyerId,
          title: 'TRANSFER_RECEIVED',
          content: JSON.stringify({
            amount: coinAmount,
            senderName: 'Admin P2P Settlement',
            senderEmail: loserName,
            timestamp: new Date().toISOString(),
            orderId: trade.orderId,
            reason: reason
          }),
          type: 'INFO',
          sentBy: 'admin'
        }
      });

      // Seller message (red - trade resolved against them)
      await prisma.userMessage.create({
        data: {
          userId: trade.sellerId,
          title: 'TRANSFER_SENT',
          content: JSON.stringify({
            amount: coinAmount,
            charge: chargeAmount,
            total: coinAmount + chargeAmount,
            recipient: winnerName,
            timestamp: new Date().toISOString(),
            orderId: trade.orderId,
            reason: reason,
            adminSettlement: true
          }),
          type: 'ALERT',
          sentBy: 'admin'
        }
      });
    } catch (msgError) {
    }

    // Emit balance updates and order deletion
    try {
      const io = getIO();
      
      // Wait for database sync
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const [winnerWallet, loserWallet] = await Promise.all([
        prisma.wallet.findUnique({ where: { userId: winnerId } }),
        prisma.wallet.findUnique({ where: { userId: loserId } })
      ]);

      if (winnerWallet) {
        io.to(`user_${winnerId}`).emit('balance_updated', {
          balance: winnerWallet.balance.toNumber(),
          lockedBalance: winnerWallet.lockedBalance.toNumber()
        });
      }

      if (loserWallet) {
        io.to(`user_${loserId}`).emit('balance_updated', {
          balance: loserWallet.balance.toNumber(),
          lockedBalance: loserWallet.lockedBalance.toNumber()
        });
      }

      // Check if order was completed (all trades finished)
      const updatedOrder = await prisma.p2POrder.findUnique({
        where: { id: trade.orderId }
      });

      if (updatedOrder?.status === 'COMPLETED') {
        // Emit order deletion event to remove from Buy/Sell Orders tab
        io.emit('p2p:order:deleted', { orderId: trade.orderId });
        io.to(`user_${trade.order.creatorId}`).emit('p2p:order:completed', { orderId: trade.orderId });
      }

      // Emit trade completion event
      io.to(`user_${trade.buyerId}`).emit('p2p:trade:completed', { tradeId: trade.id });
      io.to(`user_${trade.sellerId}`).emit('p2p:trade:completed', { tradeId: trade.id });
      
    } catch (socketError) {
    }

    res.json({
      success: true,
      message: 'Trade settled successfully',
      data: {
        tradeId,
        winnerId,
        coinAmount,
        chargeAmount
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to settle trade'
    });
  }
};

/**
 * Search order by ID
 */
const searchOrder = async (req: Request, res: Response): Promise<void> => {
  try {
    const { orderId } = req.params;

    const order = await prisma.p2POrder.findUnique({
      where: { id: orderId },
      include: {
        creator: {
          select: { id: true, firstName: true, lastName: true, email: true }
        },
        trades: {
          include: {
            buyer: { select: { id: true, firstName: true, lastName: true, email: true } },
            seller: { select: { id: true, firstName: true, lastName: true, email: true } }
          }
        }
      }
    });

    if (!order) {
      res.status(404).json({ success: false, message: 'Order not found' });
      return;
    }

    const orderData = {
      ...order,
      coinAmount: order.coinAmount.toNumber(),
      pricePerCoin: order.pricePerCoin.toNumber(),
      totalAmount: order.totalAmount.toNumber(),
      minLimit: order.minLimit?.toNumber(),
      maxLimit: order.maxLimit?.toNumber(),
      paymentMethods: JSON.parse(order.paymentMethods),
      trades: order.trades.map(trade => ({
        ...trade,
        coinAmount: trade.coinAmount.toNumber(),
        pricePerCoin: trade.pricePerCoin.toNumber(),
        totalAmount: trade.totalAmount.toNumber(),
        paymentDetails: JSON.parse(trade.paymentDetails)
      }))
    };

    res.json({ success: true, data: orderData });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to search order'
    });
  }
};

router.get('/orders', verifyAdminApiKey, getAllP2POrders);
router.get('/orders/:orderId/search', verifyAdminApiKey, searchOrder);
router.get('/trades', verifyAdminApiKey, getAllP2PTrades);
router.get('/stats', verifyAdminApiKey, getP2PStats);
router.post('/orders/:orderId/cancel', verifyAdminApiKey, cancelOrderAdmin);
router.post('/trades/:tradeId/cancel', verifyAdminApiKey, cancelTradeAdmin);
router.post('/trades/:tradeId/settle', verifyAdminApiKey, settleTrade);

export default router;


