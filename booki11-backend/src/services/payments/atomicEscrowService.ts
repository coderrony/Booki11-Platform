/**
 * ATOMIC ESCROW SERVICE - Production Grade with Race Condition Prevention
 * 
 * CRITICAL: This service uses Prisma's atomic increment/decrement operations
 * to prevent race conditions when multiple transactions modify balance simultaneously.
 * 
 * Key features:
 * - Atomic balance updates using increment/decrement
 * - Pre-validation of balance before operations
 * - Transaction-level isolation
 * - Comprehensive audit trail
 * - SQLite-compatible locking strategy
 */

import prisma from '../../config/database';
import { TransactionType, TransactionStatus } from '../../types';
import logger from '../../utils/logger';

// Configuration
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 100;

/**
 * Utility function to add delay for retries
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Generate a unique lock key for a user's wallet
 */
function getWalletLockKey(userId: string): string {
  return `wallet_lock:${userId}`;
}

export class AtomicEscrowService {
  /**
   * ATOMIC: Lock coins in escrow
   * Uses increment/decrement for thread-safe balance updates
   * 
   * @param userId - User whose coins to lock
   * @param amount - Amount to lock
   * @param referenceId - Optional reference ID for tracking
   * @param referenceType - Optional reference type (BET_OFFER, P2P_ORDER, etc.)
   */
  static async lockCoinsInEscrow(
    userId: string,
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<{ success: boolean; newBalance: number; newLockedBalance: number }> {
    // Validate amount
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid amount: must be a positive number');
    }

    // Round to 2 decimal places to avoid floating point issues
    amount = Math.round(amount * 100) / 100;

    let lastError: Error | null = null;
    
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          // Step 1: Read current wallet state with fresh data
          const wallet = await tx.wallet.findUnique({
            where: { userId },
          });

          if (!wallet) {
            throw new Error('Wallet not found');
          }

          const currentBalance = wallet.balance.toNumber();
          const currentLockedBalance = wallet.lockedBalance.toNumber();

          // Step 2: Validate sufficient balance BEFORE atomic update
          if (currentBalance < amount) {
            throw new Error(`Insufficient balance. Required: ${amount}, Available: ${currentBalance}`);
          }

          // Step 3: ATOMIC update using increment/decrement
          // This is the key to preventing race conditions!
          const updatedWallet = await tx.wallet.update({
            where: { userId },
            data: {
              balance: { decrement: amount },
              lockedBalance: { increment: amount },
            },
          });

          // Step 4: Verify the update was successful (double-check)
          const newBalance = updatedWallet.balance.toNumber();
          const newLockedBalance = updatedWallet.lockedBalance.toNumber();

          // Safety check: balance should not go negative
          if (newBalance < 0) {
            logger.error(`[AtomicEscrow] CRITICAL: Balance went negative for user ${userId}. Rolling back.`);
            throw new Error('Balance went negative - concurrent modification detected');
          }

          // Step 5: Record the transaction for audit trail
          await tx.transaction.create({
            data: {
              userId,
              walletId: wallet.id,
              type: TransactionType.ESCROW_LOCK,
              amount: -amount,
              balanceBefore: currentBalance,
              balanceAfter: newBalance,
              referenceId: referenceId || null,
              referenceType: referenceType || 'ESCROW_LOCK',
              description: `Escrow lock: ${amount} coins${referenceType ? ` for ${referenceType}` : ''}`,
              status: TransactionStatus.COMPLETED,
            },
          });

          logger.debug(`[AtomicEscrow] Lock successful: userId=${userId}, amount=${amount}, newBalance=${newBalance}, newLockedBalance=${newLockedBalance}`);

          return {
            success: true,
            newBalance,
            newLockedBalance,
          };
        }, {
          // SQLite transaction options for better isolation
          isolationLevel: 'Serializable',
          maxWait: 5000, // Max time to wait for transaction slot
          timeout: 10000, // Transaction timeout
        });

        return result;
      } catch (error: any) {
        lastError = error;
        
        // Check if it's a retryable error (deadlock, busy, locked)
        const isRetryable = error?.message?.includes('SQLITE_BUSY') ||
                           error?.message?.includes('SQLITE_LOCKED') ||
                           error?.message?.includes('deadlock') ||
                           error?.message?.includes('concurrent modification');

        if (isRetryable && attempt < MAX_RETRIES) {
          logger.warn(`[AtomicEscrow] Retry ${attempt}/${MAX_RETRIES} for user ${userId}: ${error.message}`);
          await delay(RETRY_DELAY_MS * attempt); // Exponential backoff
          continue;
        }

        // Non-retryable error or max retries reached
        throw error;
      }
    }

    throw lastError || new Error('Lock operation failed after max retries');
  }

  /**
   * ATOMIC: Release coins from escrow to another user (for settlements)
   * 
   * @param fromUserId - User whose locked coins to release
   * @param toUserId - User who receives the coins
   * @param amount - Amount to release and transfer
   * @param referenceId - Optional reference ID
   * @param referenceType - Optional reference type
   */
  static async releaseEscrowCoins(
    fromUserId: string,
    toUserId: string,
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<{ success: boolean }> {
    // Validate amount
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid amount: must be a positive number');
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        await prisma.$transaction(async (tx) => {
          // Step 1: Get both wallets
          const fromWallet = await tx.wallet.findUnique({ where: { userId: fromUserId } });
          const toWallet = await tx.wallet.findUnique({ where: { userId: toUserId } });

          if (!fromWallet) {
            throw new Error(`Source wallet not found for user ${fromUserId}`);
          }
          if (!toWallet) {
            throw new Error(`Destination wallet not found for user ${toUserId}`);
          }

          const currentLockedBalance = fromWallet.lockedBalance.toNumber();

          // Step 2: Validate sufficient locked balance
          if (currentLockedBalance < amount) {
            // Log detailed error for debugging
            logger.error(`[AtomicEscrow] Insufficient locked balance for user ${fromUserId}. Required: ${amount}, Available: ${currentLockedBalance}`);
            throw new Error(`Insufficient locked balance. Required: ${amount}, Available: ${currentLockedBalance}`);
          }

          // Step 3: ATOMIC decrement from source's locked balance
          const updatedFromWallet = await tx.wallet.update({
            where: { userId: fromUserId },
            data: {
              lockedBalance: { decrement: amount },
            },
          });

          // Safety check
          if (updatedFromWallet.lockedBalance.toNumber() < 0) {
            throw new Error('Locked balance went negative - concurrent modification detected');
          }

          // Step 4: ATOMIC increment destination's balance
          const updatedToWallet = await tx.wallet.update({
            where: { userId: toUserId },
            data: {
              balance: { increment: amount },
            },
          });

          // Step 5: Record transactions for audit trail
          await tx.transaction.create({
            data: {
              userId: fromUserId,
              walletId: fromWallet.id,
              type: TransactionType.ESCROW_RELEASE,
              amount: -amount,
              balanceBefore: currentLockedBalance,
              balanceAfter: updatedFromWallet.lockedBalance.toNumber(),
              referenceId: referenceId || null,
              referenceType: referenceType || 'ESCROW_RELEASE',
              description: `Escrow release: ${amount} coins${referenceType ? ` for ${referenceType}` : ''}`,
              status: TransactionStatus.COMPLETED,
            },
          });

          // Only create payout transaction if transferring to different user
          if (fromUserId !== toUserId) {
            await tx.transaction.create({
              data: {
                userId: toUserId,
                walletId: toWallet.id,
                type: TransactionType.BET_PAYOUT,
                amount: amount,
                balanceBefore: toWallet.balance.toNumber(),
                balanceAfter: updatedToWallet.balance.toNumber(),
                referenceId: referenceId || null,
                referenceType: referenceType || 'PAYOUT',
                description: `Payout received: ${amount} coins`,
                status: TransactionStatus.COMPLETED,
              },
            });
          }

          logger.debug(`[AtomicEscrow] Release successful: from=${fromUserId}, to=${toUserId}, amount=${amount}`);
        }, {
          isolationLevel: 'Serializable',
          maxWait: 5000,
          timeout: 10000,
        });

        return { success: true };
      } catch (error: any) {
        lastError = error;

        const isRetryable = error?.message?.includes('SQLITE_BUSY') ||
                           error?.message?.includes('SQLITE_LOCKED') ||
                           error?.message?.includes('deadlock') ||
                           error?.message?.includes('concurrent modification');

        if (isRetryable && attempt < MAX_RETRIES) {
          logger.warn(`[AtomicEscrow] Retry ${attempt}/${MAX_RETRIES} for release: ${error.message}`);
          await delay(RETRY_DELAY_MS * attempt);
          continue;
        }

        throw error;
      }
    }

    throw lastError || new Error('Release operation failed after max retries');
  }

  /**
   * ATOMIC: Refund locked coins back to available balance
   * Used when cancelling bets or orders
   * 
   * @param userId - User whose locked coins to refund
   * @param amount - Amount to refund
   * @param referenceId - Optional reference ID
   * @param referenceType - Optional reference type
   */
  static async refundLockedCoins(
    userId: string,
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<{ success: boolean; newBalance: number; newLockedBalance: number }> {
    // Validate amount
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid amount: must be a positive number');
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          // Step 1: Get current wallet state
          const wallet = await tx.wallet.findUnique({
            where: { userId },
          });

          if (!wallet) {
            throw new Error('Wallet not found');
          }

          const currentBalance = wallet.balance.toNumber();
          const currentLockedBalance = wallet.lockedBalance.toNumber();

          // Step 2: Validate sufficient locked balance
          // IMPORTANT: Only refund what's actually locked to prevent exploits
          const actualRefundAmount = Math.min(amount, currentLockedBalance);
          
          if (actualRefundAmount <= 0) {
            logger.warn(`[AtomicEscrow] No locked balance to refund for user ${userId}`);
            return {
              success: true,
              newBalance: currentBalance,
              newLockedBalance: currentLockedBalance,
            };
          }

          // Step 3: ATOMIC update
          const updatedWallet = await tx.wallet.update({
            where: { userId },
            data: {
              balance: { increment: actualRefundAmount },
              lockedBalance: { decrement: actualRefundAmount },
            },
          });

          const newBalance = updatedWallet.balance.toNumber();
          const newLockedBalance = updatedWallet.lockedBalance.toNumber();

          // Safety check
          if (newLockedBalance < 0) {
            throw new Error('Locked balance went negative - concurrent modification detected');
          }

          // Step 4: Record transaction
          await tx.transaction.create({
            data: {
              userId,
              walletId: wallet.id,
              type: TransactionType.ESCROW_RELEASE,
              amount: actualRefundAmount,
              balanceBefore: currentBalance,
              balanceAfter: newBalance,
              referenceId: referenceId || null,
              referenceType: referenceType || 'ESCROW_REFUND',
              description: `Escrow refund: ${actualRefundAmount} coins${referenceType ? ` from ${referenceType}` : ''}`,
              status: TransactionStatus.COMPLETED,
            },
          });

          logger.debug(`[AtomicEscrow] Refund successful: userId=${userId}, amount=${actualRefundAmount}`);

          return {
            success: true,
            newBalance,
            newLockedBalance,
          };
        }, {
          isolationLevel: 'Serializable',
          maxWait: 5000,
          timeout: 10000,
        });

        return result;
      } catch (error: any) {
        lastError = error;

        const isRetryable = error?.message?.includes('SQLITE_BUSY') ||
                           error?.message?.includes('SQLITE_LOCKED') ||
                           error?.message?.includes('deadlock') ||
                           error?.message?.includes('concurrent modification');

        if (isRetryable && attempt < MAX_RETRIES) {
          logger.warn(`[AtomicEscrow] Retry ${attempt}/${MAX_RETRIES} for refund: ${error.message}`);
          await delay(RETRY_DELAY_MS * attempt);
          continue;
        }

        throw error;
      }
    }

    throw lastError || new Error('Refund operation failed after max retries');
  }

  /**
   * Get user balance (available and locked)
   */
  static async getUserBalance(userId: string): Promise<{
    balance: number;
    lockedBalance: number;
    total: number;
  }> {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    
    if (!wallet) {
      throw new Error('Wallet not found');
    }

    const balance = wallet.balance.toNumber();
    const lockedBalance = wallet.lockedBalance.toNumber();

    return {
      balance,
      lockedBalance,
      total: balance + lockedBalance,
    };
  }

  /**
   * CRITICAL: Calculate expected locked balance based on active bets and P2P orders
   * This is used for reconciliation to detect and fix discrepancies
   */
  static async calculateExpectedLockedBalance(userId: string): Promise<{
    expectedLockedBalance: number;
    breakdown: {
      betOffers: number;
      betAcceptLegs: number;
      p2pOrders: number;
      p2pTrades: number;
    };
    details: {
      betOffers: Array<{ id: string; amount: number }>;
      betAcceptLegs: Array<{ id: string; amount: number }>;
      p2pOrders: Array<{ id: string; amount: number }>;
      p2pTrades: Array<{ id: string; amount: number }>;
    };
  }> {
    // Get all unsettled bet offers created by user
    const betOffers = await prisma.betOffer.findMany({
      where: {
        userId,
        status: { in: ['open', 'partially_filled'] },
        amountOpen: { gt: 0 },
      },
      select: { id: true, amountOpen: true },
    });

    // Get all active bet accept legs where user is maker or taker
    const betAcceptLegs = await prisma.betAcceptLeg.findMany({
      where: {
        OR: [
          { makerUserId: userId },
          { takerUserId: userId },
        ],
        status: { in: ['live', 'matched'] },
      },
      select: { id: true, amount: true, termsSnapshot: true, makerUserId: true, takerUserId: true },
    });

    // Get all open P2P SELL orders created by user
    const p2pOrders = await prisma.p2POrder.findMany({
      where: {
        creatorId: userId,
        status: 'OPEN',
        orderType: 'SELL',
      },
      select: { id: true, coinAmount: true, description: true },
    });

    // Get all active P2P trades where user is seller
    const p2pTrades = await prisma.p2PTrade.findMany({
      where: {
        sellerId: userId,
        status: { in: ['PENDING_PAYMENT', 'PAYMENT_SENT'] },
      },
      select: { id: true, coinAmount: true, paymentDetails: true },
    });

    // Calculate amounts
    let betOffersTotal = 0;
    const betOfferDetails: Array<{ id: string; amount: number }> = [];
    for (const offer of betOffers) {
      const amount = (offer.amountOpen as any).toNumber ? (offer.amountOpen as any).toNumber() : Number(offer.amountOpen);
      betOffersTotal += amount;
      betOfferDetails.push({ id: offer.id, amount });
    }

    let betAcceptLegsTotal = 0;
    const betAcceptLegDetails: Array<{ id: string; amount: number }> = [];
    for (const leg of betAcceptLegs) {
      try {
        const snap = JSON.parse(leg.termsSnapshot || '{}');
        // User's stake depends on whether they're maker or taker
        let userStake = 0;
        if (leg.makerUserId === userId) {
          userStake = Number(snap.makerStake || 0);
        } else if (leg.takerUserId === userId) {
          userStake = Number(snap.takerStake || leg.amount);
        }
        if (userStake > 0) {
          betAcceptLegsTotal += userStake;
          betAcceptLegDetails.push({ id: leg.id, amount: userStake });
        }
      } catch {
        // Fallback to leg amount
        const amount = (leg.amount as any).toNumber ? (leg.amount as any).toNumber() : Number(leg.amount);
        betAcceptLegsTotal += amount;
        betAcceptLegDetails.push({ id: leg.id, amount });
      }
    }

    let p2pOrdersTotal = 0;
    const p2pOrderDetails: Array<{ id: string; amount: number }> = [];
    for (const order of p2pOrders) {
      const coinAmount = (order.coinAmount as any).toNumber ? (order.coinAmount as any).toNumber() : Number(order.coinAmount);
      // Extract charge from description
      const chargeMatch = order.description?.match(/CHARGE:([\d.]+)/);
      const chargeAmount = chargeMatch && chargeMatch[1] ? parseFloat(chargeMatch[1]) : 0;
      const totalLocked = coinAmount + chargeAmount;
      p2pOrdersTotal += totalLocked;
      p2pOrderDetails.push({ id: order.id, amount: totalLocked });
    }

    let p2pTradesTotal = 0;
    const p2pTradeDetails: Array<{ id: string; amount: number }> = [];
    for (const trade of p2pTrades) {
      const coinAmount = (trade.coinAmount as any).toNumber ? (trade.coinAmount as any).toNumber() : Number(trade.coinAmount);
      // Extract charge from paymentDetails
      let chargeAmount = 0;
      try {
        const details = JSON.parse(trade.paymentDetails || '{}');
        chargeAmount = details.chargeAmount || 0;
      } catch {}
      const totalLocked = coinAmount + chargeAmount;
      p2pTradesTotal += totalLocked;
      p2pTradeDetails.push({ id: trade.id, amount: totalLocked });
    }

    const expectedLockedBalance = betOffersTotal + betAcceptLegsTotal + p2pOrdersTotal + p2pTradesTotal;

    return {
      expectedLockedBalance: Math.round(expectedLockedBalance * 100) / 100,
      breakdown: {
        betOffers: Math.round(betOffersTotal * 100) / 100,
        betAcceptLegs: Math.round(betAcceptLegsTotal * 100) / 100,
        p2pOrders: Math.round(p2pOrdersTotal * 100) / 100,
        p2pTrades: Math.round(p2pTradesTotal * 100) / 100,
      },
      details: {
        betOffers: betOfferDetails,
        betAcceptLegs: betAcceptLegDetails,
        p2pOrders: p2pOrderDetails,
        p2pTrades: p2pTradeDetails,
      },
    };
  }

  /**
   * CRITICAL: Reconcile locked balance for a user
   * Compares actual locked balance with expected and fixes discrepancies
   * 
   * @param userId - User ID to reconcile
   * @param dryRun - If true, only report discrepancies without fixing
   */
  static async reconcileLockedBalance(
    userId: string,
    dryRun: boolean = false
  ): Promise<{
    userId: string;
    actualLockedBalance: number;
    expectedLockedBalance: number;
    discrepancy: number;
    wasFixed: boolean;
    breakdown: {
      betOffers: number;
      betAcceptLegs: number;
      p2pOrders: number;
      p2pTrades: number;
    };
  }> {
    // Get actual wallet state
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) {
      throw new Error('Wallet not found');
    }

    const actualLockedBalance = wallet.lockedBalance.toNumber();

    // Calculate expected locked balance
    const expected = await this.calculateExpectedLockedBalance(userId);
    const expectedLockedBalance = expected.expectedLockedBalance;

    const discrepancy = actualLockedBalance - expectedLockedBalance;

    let wasFixed = false;

    // If there's a significant discrepancy (more than 0.01 coins)
    if (Math.abs(discrepancy) > 0.01 && !dryRun) {
      logger.warn(`[AtomicEscrow] Reconciling user ${userId}: actual=${actualLockedBalance}, expected=${expectedLockedBalance}, discrepancy=${discrepancy}`);

      // Fix the locked balance
      await prisma.$transaction(async (tx) => {
        await tx.wallet.update({
          where: { userId },
          data: {
            lockedBalance: expectedLockedBalance,
          },
        });

        // Record the reconciliation transaction
        await tx.transaction.create({
          data: {
            userId,
            walletId: wallet.id,
            type: TransactionType.ESCROW_RELEASE,
            amount: -discrepancy,
            balanceBefore: actualLockedBalance,
            balanceAfter: expectedLockedBalance,
            referenceId: null,
            referenceType: 'BALANCE_RECONCILIATION',
            description: `Balance reconciliation: adjusted locked balance from ${actualLockedBalance} to ${expectedLockedBalance}`,
            status: TransactionStatus.COMPLETED,
          },
        });
      });

      wasFixed = true;
      logger.info(`[AtomicEscrow] Fixed locked balance for user ${userId}: ${actualLockedBalance} -> ${expectedLockedBalance}`);
    }

    return {
      userId,
      actualLockedBalance,
      expectedLockedBalance,
      discrepancy: Math.round(discrepancy * 100) / 100,
      wasFixed,
      breakdown: expected.breakdown,
    };
  }
}

export default AtomicEscrowService;

