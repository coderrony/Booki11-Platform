import prisma from '../config/database';

import { TransactionType } from '../types';
import { getIO } from '../realtime/io';

export class P2PService {
  static async createOrder(
    userId: string,
    orderData: {
      orderType: 'BUY' | 'SELL';
      coinAmount: number;
      pricePerCoin: number;
      minLimit?: number;
      maxLimit?: number;
      paymentMethods: Record<string, string>;
      description?: string;
    }
  ) {
    const { orderType, coinAmount, pricePerCoin, minLimit, maxLimit, paymentMethods, description } = orderData;

    // CRITICAL: Input validation
    if (!Number.isFinite(coinAmount) || coinAmount <= 0 || coinAmount > 1000000) {
      throw new Error('Invalid coin amount');
    }

    if (!Number.isFinite(pricePerCoin) || pricePerCoin <= 0 || pricePerCoin > 1000000) {
      throw new Error('Invalid price per coin');
    }

    // Validate minimum sell amount
    const MIN_SELL_AMOUNT = parseFloat(process.env.MIN_TRANSFER_AMOUNT || '3');
    if (orderType === 'SELL' && coinAmount < MIN_SELL_AMOUNT) {
      throw new Error(`Minimum sell amount is ${MIN_SELL_AMOUNT} coins`);
    }

    // Calculate charge for SELL orders (same as transfer charge)
    const chargeRate = parseFloat(process.env.TRANSFER_CHARGE_RATE || '0.20');
    const chargeAmount = orderType === 'SELL' ? Math.round((coinAmount / 10) * chargeRate * 100) / 100 : 0;
    const totalRequired = orderType === 'SELL' ? coinAmount + chargeAmount : coinAmount;

    if (orderType === 'SELL') {
      // Check balance for coins + charge
      const userWallet = await prisma.wallet.findUnique({ where: { userId } });
      if (!userWallet || userWallet.balance.toNumber() < totalRequired) {
        throw new Error(`Insufficient balance. You need ${totalRequired} coins (${coinAmount} for order + ${chargeAmount} charge) but have ${userWallet?.balance.toNumber() || 0} coins.`);
      }

      // ✅ CRITICAL FIX: Use atomic increment/decrement operations to prevent race conditions
      await prisma.$transaction(async (tx) => {
        const wallet = await tx.wallet.findUnique({ where: { userId } });
        if (!wallet) throw new Error('Wallet not found');
        
        const currentBalance = wallet.balance.toNumber();
        if (currentBalance < totalRequired) throw new Error('Insufficient balance');

        // ATOMIC: Lock coins using increment/decrement
        const updatedWallet = await tx.wallet.update({
          where: { userId },
          data: {
            balance: { decrement: totalRequired },
            lockedBalance: { increment: totalRequired },
          }
        });
        
        // Safety check: balance should not go negative
        if (updatedWallet.balance.toNumber() < 0) {
          throw new Error('Insufficient balance - concurrent modification detected');
        }

        // Record escrow lock transaction (coins + charge)
        await tx.transaction.create({
          data: {
            userId,
            walletId: wallet.id,
            type: TransactionType.ESCROW_LOCK,
            amount: -totalRequired,
            balanceBefore: currentBalance,
            balanceAfter: updatedWallet.balance.toNumber(),
            referenceId: null, // Will be updated after order creation
            referenceType: 'P2P_SELL_ORDER',
            description: `P2P sell order: ${coinAmount} coins + ${chargeAmount} charge locked`,
            status: 'COMPLETED'
          }
        });
      }, {
        isolationLevel: 'Serializable',
        maxWait: 5000,
        timeout: 10000,
      });
    }

    const order = await prisma.p2POrder.create({
      data: {
        creatorId: userId,
        orderType,
        coinAmount,
        minLimit: coinAmount,
        maxLimit: coinAmount,
        pricePerCoin,
        totalAmount: coinAmount * pricePerCoin,
        paymentMethods: JSON.stringify(paymentMethods),
        description,
        status: 'OPEN'
      },
      include: {
        creator: {
          select: { firstName: true, lastName: true, email: true }
        }
      }
    });

    // Store charge amount in order description for later use (on completion)
    if (orderType === 'SELL' && chargeAmount > 0) {
      await prisma.p2POrder.update({
        where: { id: order.id },
        data: {
          description: order.description 
            ? `${order.description}|CHARGE:${chargeAmount}` 
            : `CHARGE:${chargeAmount}`
        }
      });
    }

    // Emit socket event for new order and balance update
    // IMPORTANT: Fetch wallet AFTER all database operations complete
    try {
      const io = getIO();
      
      // Wait a moment for database to sync (SQLite)
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Fetch fresh wallet state
      const creatorWallet = await prisma.wallet.findUnique({
        where: { userId }
      });

      const orderPayload = {
        id: order.id,
        creatorId: order.creatorId,
        orderType: order.orderType,
        coinAmount: order.coinAmount.toNumber(),
        pricePerCoin: order.pricePerCoin.toNumber(),
        totalAmount: order.totalAmount.toNumber(),
        minLimit: order.minLimit?.toNumber(),
        maxLimit: order.maxLimit?.toNumber(),
        paymentMethods: JSON.parse(order.paymentMethods),
        status: order.status,
        creator: order.creator,
        createdAt: order.createdAt.toISOString(),
        hasActiveTrades: false
      };
      
      // Broadcast to all users viewing this order type
      io.emit('p2p:order:new', orderPayload);
      
      // CRITICAL: Emit balance update to creator
      if (creatorWallet) {
        const balanceData = {
          balance: creatorWallet.balance.toNumber(),
          lockedBalance: creatorWallet.lockedBalance.toNumber()
        };
        
        io.to(`user_${userId}`).emit('balance_updated', balanceData);
      }
      
    } catch (socketError) {
    }

    return order;
  }

  static async getOrders(filters: {
    orderType?: 'BUY' | 'SELL';
    limit?: number;
    offset?: number;
  } = {}) {
    const { orderType, limit = 20, offset = 0 } = filters;

    const where: any = { status: 'OPEN' };
    if (orderType) {
      where.orderType = orderType;
    }

    const orders = await prisma.p2POrder.findMany({
      where,
      include: {
        creator: {
          select: { firstName: true, lastName: true }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    });

    return orders.map(order => ({
      ...order,
      paymentMethods: JSON.parse(order.paymentMethods),
      coinAmount: order.coinAmount.toNumber(),
      pricePerCoin: order.pricePerCoin.toNumber(),
      totalAmount: order.totalAmount.toNumber(),
      minLimit: order.minLimit?.toNumber(),
      maxLimit: order.maxLimit?.toNumber()
    }));
  }

  static async createTrade(
    orderId: string,
    traderId: string,
    tradeAmount: number,
    paymentMethod: string
  ) {
    // CRITICAL: Input validation
    if (!Number.isFinite(tradeAmount) || tradeAmount <= 0 || tradeAmount > 1000000) {
      throw new Error('Invalid trade amount');
    }

    // Use transaction to prevent race conditions
    return await prisma.$transaction(async (tx) => {
      const order = await tx.p2POrder.findUnique({
        where: { id: orderId },
        include: { 
          creator: true,
          trades: {
            where: {
              status: { not: 'CANCELLED' }
            }
          }
        }
      });

      if (!order || order.status !== 'OPEN') {
        throw new Error('Order not available');
      }

      if (order.creatorId === traderId) {
        throw new Error('Cannot trade with your own order');
      }

    const existingTrade = order.trades.find(trade => 
      (trade.buyerId === traderId || trade.sellerId === traderId) &&
      trade.status !== 'CANCELLED'
    );
    
    if (existingTrade) {
      throw new Error('You already have an active trade for this order');
    }

    // Check if order already has any active trade (prevent multiple accepts)
    if (order.trades.length > 0) {
      throw new Error('This order is already being traded by another user. Please choose a different order.');
    }

    const minLimit = order.minLimit?.toNumber() || order.coinAmount.toNumber();
    const maxLimit = order.maxLimit?.toNumber() || order.coinAmount.toNumber();

    if (tradeAmount < minLimit || tradeAmount > maxLimit) {
      throw new Error(`Trade amount must be between ${minLimit} and ${maxLimit} coins`);
    }

    const buyerId = order.orderType === 'SELL' ? traderId : order.creatorId;
    const sellerId = order.orderType === 'SELL' ? order.creatorId : traderId;

    // Calculate charge for sellers
    const chargeRate = parseFloat(process.env.TRANSFER_CHARGE_RATE || '0.20');
    const MIN_SELL_AMOUNT = parseFloat(process.env.MIN_TRANSFER_AMOUNT || '3');

    if (order.orderType === 'BUY') {
      // User is selling to BUY order - lock coins + charge
      if (tradeAmount < MIN_SELL_AMOUNT) {
        throw new Error(`Minimum sell amount is ${MIN_SELL_AMOUNT} coins`);
      }

      const chargeAmount = Math.round((tradeAmount / 10) * chargeRate * 100) / 100;
      const totalRequired = tradeAmount + chargeAmount;

      // ✅ CRITICAL FIX: Use atomic increment/decrement operations
      const sellerWallet = await tx.wallet.findUnique({ where: { userId: sellerId } });
      if (!sellerWallet) {
        throw new Error('Seller wallet not found');
      }
      
      const currentBalance = sellerWallet.balance.toNumber();
      if (currentBalance < totalRequired) {
        throw new Error(`Insufficient balance. You need ${totalRequired} coins (${tradeAmount} for trade + ${chargeAmount} charge) but have ${currentBalance} coins.`);
      }

      // ATOMIC: Lock coins using increment/decrement
      const updatedSellerWallet = await tx.wallet.update({
        where: { userId: sellerId },
        data: {
          balance: { decrement: totalRequired },
          lockedBalance: { increment: totalRequired },
        }
      });
      
      // Safety check: balance should not go negative
      if (updatedSellerWallet.balance.toNumber() < 0) {
        throw new Error('Insufficient balance - concurrent modification detected');
      }

      await tx.transaction.create({
        data: {
          userId: sellerId,
          walletId: sellerWallet.id,
          type: TransactionType.ESCROW_LOCK,
          amount: -totalRequired,
          balanceBefore: currentBalance,
          balanceAfter: updatedSellerWallet.balance.toNumber(),
          referenceId: null, // Will be set after trade creation
          referenceType: 'P2P_SELL_TRADE',
          description: `P2P sell trade: ${tradeAmount} coins + ${chargeAmount} charge locked`,
          status: 'COMPLETED'
        }
      });
    }

      const transactionToken = this.generateTransactionToken();

      const sellerPaymentMethod = await tx.userPaymentMethod.findUnique({
        where: { id: paymentMethod }
      });

      if (!sellerPaymentMethod) {
        throw new Error('Selected payment method not found');
      }

      // Calculate and store charge for this trade (reuse chargeRate from above)
      const tradeChargeAmount = Math.round((tradeAmount / 10) * chargeRate * 100) / 100;

      const trade = await tx.p2PTrade.create({
      data: {
        orderId,
        buyerId,
        sellerId,
        coinAmount: tradeAmount,
        pricePerCoin: order.pricePerCoin,
        totalAmount: tradeAmount * order.pricePerCoin.toNumber(),
        paymentMethod: sellerPaymentMethod.methodName,
        paymentDetails: JSON.stringify({
          methodName: sellerPaymentMethod.methodName,
          accountNumber: sellerPaymentMethod.accountNumber,
          paymentDetails: sellerPaymentMethod.paymentDetails,
          chargeAmount: tradeChargeAmount // Store charge in payment details
        }),
        status: 'PENDING_PAYMENT',
        transactionToken
      },
      include: {
        buyer: { select: { firstName: true, lastName: true, email: true } },
        seller: { select: { firstName: true, lastName: true, email: true } },
        order: true
      }
    });

    // Emit socket event for new trade and balance update
    try {
      const io = getIO();
      
      // Wait for database sync - increased delay
      await new Promise(resolve => setTimeout(resolve, 300));

      const tradePayload = {
        id: trade.id,
        orderId: trade.orderId,
        buyerId: trade.buyerId,
        sellerId: trade.sellerId,
        coinAmount: trade.coinAmount.toNumber(),
        pricePerCoin: trade.pricePerCoin.toNumber(),
        totalAmount: trade.totalAmount.toNumber(),
        paymentMethod: trade.paymentMethod,
        paymentDetails: JSON.parse(trade.paymentDetails),
        status: trade.status,
        buyer: trade.buyer,
        seller: trade.seller,
        order: trade.order,
        createdAt: trade.createdAt.toISOString(),
        role: trade.buyerId === trade.buyerId ? 'buyer' : 'seller'
      };
      
      // Notify both buyer and seller
      io.to(`user_${trade.sellerId}`).emit('p2p:trade:new', tradePayload);
      io.to(`user_${trade.buyerId}`).emit('p2p:trade:new', tradePayload);
      
      // CRITICAL: Hide order from marketplace (broadcast order deletion to all)
      // Since order is now being traded, remove from available orders
      io.emit('p2p:order:deleted', { orderId: trade.orderId });
      
      // CRITICAL: Emit balance updates for both buyer and seller
      // Fetch fresh wallet data MULTIPLE times to ensure database sync
      let sellerWallet, buyerWallet;
      
      for (let i = 0; i < 3; i++) {
        [sellerWallet, buyerWallet] = await Promise.all([
          prisma.wallet.findUnique({ where: { userId: trade.sellerId } }),
          prisma.wallet.findUnique({ where: { userId: trade.buyerId } })
        ]);
        
        // Break if we have data
        if (sellerWallet && buyerWallet) break;
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 100));
      }

      // Emit to seller (always - could have locked coins for SELL order OR BUY order accept)
      if (sellerWallet) {
        const balanceData = {
          balance: sellerWallet.balance.toNumber(),
          lockedBalance: sellerWallet.lockedBalance.toNumber()
        };
        io.to(`user_${trade.sellerId}`).emit('balance_updated', balanceData);
      }

      // Emit to buyer (for BUY orders where buyer = order creator, they might have locked coins)
      if (buyerWallet) {
        const balanceData = {
          balance: buyerWallet.balance.toNumber(),
          lockedBalance: buyerWallet.lockedBalance.toNumber()
        };
        io.to(`user_${trade.buyerId}`).emit('balance_updated', balanceData);
      }
      
    } catch (socketError) {
    }

      return trade;
    });
  }

  static async confirmPayment(tradeId: string, buyerId: string) {
    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId },
      include: { buyer: true, seller: true }
    });

    if (!trade || trade.buyerId !== buyerId) {
      throw new Error('Trade not found or unauthorized');
    }

    if (trade.status !== 'PENDING_PAYMENT') {
      throw new Error('Invalid trade status');
    }

    await prisma.p2PTrade.update({
      where: { id: tradeId },
      data: {
        status: 'PAYMENT_SENT',
        paymentSentAt: new Date()
      }
    });

    await prisma.p2PMessage.create({
      data: {
        tradeId,
        senderId: buyerId,
        messageType: 'PAYMENT_CONFIRMATION',
        content: `Payment sent via ${trade.paymentMethod}`
      }
    });

    // Emit socket event for trade status update
    try {
      const io = getIO();
      
      // Wait for database sync
      await new Promise(resolve => setTimeout(resolve, 200));
      
      io.to(`user_${trade.sellerId}`).emit('p2p:trade:update', {
        tradeId,
        status: 'PAYMENT_SENT'
      });
      io.to(`user_${buyerId}`).emit('p2p:trade:update', {
        tradeId,
        status: 'PAYMENT_SENT'
      });
    } catch (socketError) {
    }
  }

  static async acceptPayment(tradeId: string, sellerId: string) {
    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId },
      include: { 
        order: true,
        buyer: { select: { firstName: true, lastName: true, email: true } },
        seller: { select: { firstName: true, lastName: true, email: true } }
      }
    });

    if (!trade || trade.sellerId !== sellerId) {
      throw new Error('Trade not found or unauthorized');
    }

    if (trade.status !== 'PAYMENT_SENT') {
      throw new Error('Payment not confirmed by buyer');
    }

    // ✅ CRITICAL FIX: Extract charge amount first
    const coinAmount = trade.coinAmount.toNumber();
    
    // Try to get charge from trade paymentDetails first, then from order description
    let chargeAmount = 0;
    try {
      const paymentDetails = JSON.parse(trade.paymentDetails);
      chargeAmount = paymentDetails.chargeAmount || 0;
    } catch {
      // Fallback to order description
      const chargeMatch = trade.order.description?.match(/CHARGE:([\d.]+)/);
      chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
    }

    // ✅ CRITICAL FIX: Use atomic operations for P2P trade completion
    let sellerWallet: any, buyerWallet: any;

    await prisma.$transaction(async (tx) => {
      sellerWallet = await tx.wallet.findUnique({
        where: { userId: trade.sellerId }
      });
      buyerWallet = await tx.wallet.findUnique({
        where: { userId: trade.buyerId }
      });

      if (!sellerWallet || !buyerWallet) {
        throw new Error('Wallet not found');
      }

      const sellerLockedBalance = sellerWallet.lockedBalance.toNumber();
      const buyerBalance = buyerWallet.balance.toNumber();
      const totalToRelease = coinAmount + chargeAmount;

      // ✅ Calculate actual amounts to release (don't release more than locked)
      const actualTotalRelease = Math.min(totalToRelease, sellerLockedBalance);
      const actualCoinsToTransfer = Math.min(coinAmount, actualTotalRelease);
      const actualChargeToDeduct = Math.max(0, actualTotalRelease - actualCoinsToTransfer);

      if (actualCoinsToTransfer <= 0) {
        throw new Error('No coins available to transfer');
      }

      // ✅ ATOMIC: Release from seller's locked balance
      const updatedSellerWallet = await tx.wallet.update({
        where: { userId: trade.sellerId },
        data: {
          lockedBalance: { decrement: actualTotalRelease },
        }
      });

      // Safety check: locked balance should not go negative
      if (updatedSellerWallet.lockedBalance.toNumber() < 0) {
        throw new Error('Locked balance went negative - concurrent modification detected');
      }

      // ✅ ATOMIC: Add coins to buyer's balance
      const updatedBuyerWallet = await tx.wallet.update({
        where: { userId: trade.buyerId },
        data: {
          balance: { increment: actualCoinsToTransfer },
        }
      });

      // Record seller transaction
      await tx.transaction.create({
        data: {
          userId: trade.sellerId,
          walletId: sellerWallet.id,
          type: TransactionType.ESCROW_RELEASE,
          amount: -actualTotalRelease,
          balanceBefore: sellerLockedBalance,
          balanceAfter: updatedSellerWallet.lockedBalance.toNumber(),
          referenceId: trade.id,
          referenceType: 'P2P_TRADE_COMPLETION',
          description: `P2P trade: ${actualCoinsToTransfer} coins to buyer + ${actualChargeToDeduct} charge deducted`,
          status: 'COMPLETED'
        }
      });

      // Record buyer transaction
      await tx.transaction.create({
        data: {
          userId: trade.buyerId,
          walletId: buyerWallet.id,
          type: TransactionType.BET_PAYOUT,
          amount: actualCoinsToTransfer,
          balanceBefore: buyerBalance,
          balanceAfter: updatedBuyerWallet.balance.toNumber(),
          referenceId: trade.id,
          referenceType: 'P2P_TRADE_RECEIVE',
          description: `P2P purchase: ${actualCoinsToTransfer} coins received`,
          status: 'COMPLETED'
        }
      });

      // Record charge for admin tracking
      if (actualChargeToDeduct > 0) {
        await tx.transferCharge.create({
          data: {
            userId: trade.sellerId,
            referenceId: trade.id,
            referenceType: 'P2P_TRADE',
            chargeAmount: actualChargeToDeduct,
            chargeRate: actualChargeToDeduct / coinAmount,
            transactionAmount: coinAmount
          }
        });
      }
    }, {
      isolationLevel: 'Serializable',
      maxWait: 5000,
      timeout: 10000,
    });

    // Note: Old escrow release code removed - now handled in transaction above

    // Note: Old 1% commission removed, using new charge system instead

    await prisma.p2PTrade.update({
      where: { id: tradeId },
      data: {
        status: 'COMPLETED',
        completedAt: new Date()
      }
    });

    const orderTrades = await prisma.p2PTrade.findMany({
      where: { 
        orderId: trade.orderId,
        status: { not: 'CANCELLED' }
      }
    });

    const completedTrades = orderTrades.filter(t => t.status === 'COMPLETED');
    const totalTradeAmount = completedTrades.reduce((sum, t) => sum + t.coinAmount.toNumber(), 0);

    if (totalTradeAmount >= trade.order.coinAmount.toNumber()) {
      await prisma.p2POrder.update({
        where: { id: trade.orderId },
        data: { status: 'COMPLETED' }
      });
    }

    try {
      const io = getIO();
      
      // Wait for database sync - increased delay for charge deduction
      await new Promise(resolve => setTimeout(resolve, 400));
      
      sellerWallet = sellerWallet || await prisma.wallet.findUnique({
        where: { userId: trade.sellerId }
      });
      buyerWallet = await prisma.wallet.findUnique({
        where: { userId: trade.buyerId }
      });

      // Emit balance updates
      if (sellerWallet) {
        const sellerBalanceData = {
          balance: sellerWallet.balance.toNumber(),
          lockedBalance: sellerWallet.lockedBalance.toNumber()
        };
        io.to(`user_${trade.sellerId}`).emit('balance_updated', sellerBalanceData);
      }

      if (buyerWallet) {
        const buyerBalanceData = {
          balance: buyerWallet.balance.toNumber(),
          lockedBalance: buyerWallet.lockedBalance.toNumber()
        };
        io.to(`user_${trade.buyerId}`).emit('balance_updated', buyerBalanceData);
      }

      // Emit trade status update
      io.to(`user_${trade.sellerId}`).emit('p2p:trade:update', {
        tradeId,
        status: 'COMPLETED'
      });
      io.to(`user_${trade.buyerId}`).emit('p2p:trade:update', {
        tradeId,
        status: 'COMPLETED'
      });

    } catch (error) {
    }

    // Send notification messages to buyer and seller
    try {
      const buyerName = `${trade.buyer?.firstName || ''} ${trade.buyer?.lastName || ''}`.trim();
      const sellerName = `${trade.seller?.firstName || ''} ${trade.seller?.lastName || ''}`.trim();

      // Message for buyer (green - received coins)
      await prisma.userMessage.create({
        data: {
          userId: trade.buyerId,
          title: 'TRANSFER_RECEIVED',
          content: JSON.stringify({
            amount: coinAmount,
            senderName: sellerName,
            senderEmail: 'P2P Seller',
            timestamp: new Date().toISOString(),
            tradeId: trade.id,
            totalPaid: trade.totalAmount.toNumber()
          }),
          type: 'INFO',
          sentBy: 'system'
        }
      });

      // Message for seller (red - coins sent, charge deducted)
      await prisma.userMessage.create({
        data: {
          userId: trade.sellerId,
          title: 'TRANSFER_SENT',
          content: JSON.stringify({
            amount: coinAmount,
            charge: chargeAmount,
            total: coinAmount + chargeAmount,
            recipient: buyerName,
            timestamp: new Date().toISOString(),
            tradeId: trade.id,
            totalReceived: trade.totalAmount.toNumber()
          }),
          type: 'ALERT',
          sentBy: 'system'
        }
      });

    } catch (messageError) {
    }
  }

  static async getMyTrades(userId: string, limit: number = 20, offset: number = 0) {
    const trades = await prisma.p2PTrade.findMany({
      where: {
        OR: [
          { buyerId: userId },
          { sellerId: userId }
        ]
      },
      include: {
        buyer: { select: { firstName: true, lastName: true } },
        seller: { select: { firstName: true, lastName: true } },
        order: true
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    });

    return trades.map(trade => ({
      ...trade,
      coinAmount: trade.coinAmount.toNumber(),
      pricePerCoin: trade.pricePerCoin.toNumber(),
      totalAmount: trade.totalAmount.toNumber(),
      paymentDetails: JSON.parse(trade.paymentDetails),
      role: trade.buyerId === userId ? 'buyer' : 'seller'
    }));
  }

  static async deleteOrder(orderId: string, userId: string) {
    const order = await prisma.p2POrder.findUnique({
      where: { id: orderId },
      include: { trades: true }
    });

    if (!order) {
      throw new Error('Order not found');
    }

    if (order.creatorId !== userId) {
      throw new Error('Unauthorized to delete this order');
    }

    // CRITICAL: Check if already cancelled by admin
    if (order.status === 'CANCELLED') {
      throw new Error('This order has already been cancelled by admin. Your balance has been refunded.');
    }

    // Check for active trades (exclude both CANCELLED and COMPLETED)
    const activeTrades = order.trades.filter(trade => trade.status !== 'CANCELLED' && trade.status !== 'COMPLETED');
    if (activeTrades.length > 0) {
      throw new Error(`Cannot delete order. ${activeTrades.length} active trade(s) in progress. Please complete or cancel them first.`);
    }

    // ✅ CRITICAL FIX: Use atomic operations for order cancellation
    if (order.orderType === 'SELL') {
      await prisma.$transaction(async (tx) => {
        const userWallet = await tx.wallet.findUnique({
          where: { userId }
        });
        
        if (!userWallet) return;

        // Extract charge from order description
        const chargeMatch = order.description?.match(/CHARGE:([\d.]+)/);
        const chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
        const coinAmount = order.coinAmount.toNumber();
        const totalLocked = coinAmount + chargeAmount;

        const currentBalance = userWallet.balance.toNumber();
        const currentLockedBalance = userWallet.lockedBalance.toNumber();
        
        // Only refund what's actually locked
        const actualRefund = Math.min(totalLocked, currentLockedBalance);
        
        if (actualRefund > 0) {
          // ATOMIC: Refund locked coins to available balance
          const updatedWallet = await tx.wallet.update({
            where: { userId },
            data: { 
              balance: { increment: actualRefund },
              lockedBalance: { decrement: actualRefund },
            }
          });
          
          // Safety check
          if (updatedWallet.lockedBalance.toNumber() < 0) {
            throw new Error('Locked balance went negative - concurrent modification detected');
          }

          // Record unlock transaction
          await tx.transaction.create({
            data: {
              userId,
              walletId: userWallet.id,
              type: TransactionType.ESCROW_RELEASE,
              amount: actualRefund,
              balanceBefore: currentBalance,
              balanceAfter: updatedWallet.balance.toNumber(),
              referenceId: order.id,
              referenceType: 'P2P_ORDER_CANCEL',
              description: `P2P order cancelled: ${coinAmount} coins + ${chargeAmount} charge released (no charge deducted)`,
              status: 'COMPLETED'
            }
          });
        }
      }, {
        isolationLevel: 'Serializable',
        maxWait: 5000,
        timeout: 10000,
      });
    }

    await prisma.p2POrder.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' }
    });

    // Emit socket events for order deletion and balance update
    try {
      const io = getIO();
      
      // Broadcast order deletion to all users
      io.emit('p2p:order:deleted', { orderId });
      
      // CRITICAL: Emit balance update to order creator
      const updatedWallet = await prisma.wallet.findUnique({
        where: { userId }
      });

      if (updatedWallet) {
        io.to(`user_${userId}`).emit('balance_updated', {
          balance: updatedWallet.balance.toNumber(),
          lockedBalance: updatedWallet.lockedBalance.toNumber()
        });
      }
      
    } catch (socketError) {
    }
  }

  static async getMyOrders(userId: string, limit: number = 20, offset: number = 0) {
    const orders = await prisma.p2POrder.findMany({
      where: { 
        creatorId: userId,
        status: { not: 'CANCELLED' }
      },
      include: {
        creator: {
          select: { firstName: true, lastName: true }
        },
        trades: {
          where: { status: { not: 'CANCELLED' } }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset
    });

    return orders.map(order => ({
      ...order,
      paymentMethods: JSON.parse(order.paymentMethods),
      coinAmount: order.coinAmount.toNumber(),
      pricePerCoin: order.pricePerCoin.toNumber(),
      totalAmount: order.totalAmount.toNumber(),
      minLimit: order.minLimit?.toNumber(),
      maxLimit: order.maxLimit?.toNumber(),
      hasActiveTrades: order.trades.length > 0
    }));
  }

  static async sendMessage(tradeId: string, senderId: string, content: string, messageType: 'CHAT' | 'PAYMENT_CONFIRMATION' | 'SYSTEM' = 'CHAT') {
    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId }
    });

    if (!trade) {
      throw new Error('Trade not found');
    }

    if (trade.buyerId !== senderId && trade.sellerId !== senderId) {
      throw new Error('Unauthorized to send message');
    }

    const message = await prisma.p2PMessage.create({
      data: {
        tradeId,
        senderId,
        messageType,
        content
      },
      include: {
        sender: {
          select: { firstName: true, lastName: true }
        }
      }
    });

    return message;
  }

  static async getTradeMessages(tradeId: string, userId: string) {
    const trade = await prisma.p2PTrade.findUnique({
      where: { id: tradeId }
    });

    if (!trade) {
      throw new Error('Trade not found');
    }

    if (trade.buyerId !== userId && trade.sellerId !== userId) {
      throw new Error('Unauthorized to view messages');
    }

    const messages = await prisma.p2PMessage.findMany({
      where: { tradeId },
      include: {
        sender: {
          select: { firstName: true, lastName: true }
        }
      },
      orderBy: { createdAt: 'asc' }
    });

    return messages;
  }

  static generateTransactionToken(): string {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 15);
    return `TXN-${timestamp}-${random}`.toUpperCase();
  }
}
