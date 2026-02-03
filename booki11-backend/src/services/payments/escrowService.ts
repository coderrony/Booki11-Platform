/**
 * ESCROW SERVICE - Upgraded with Atomic Operations
 * 
 * This service now delegates to AtomicEscrowService for thread-safe
 * balance operations to prevent race conditions.
 * 
 * CRITICAL CHANGES:
 * - Uses Prisma's atomic increment/decrement operations
 * - Implements retry logic for concurrent modification errors
 * - Maintains backward compatibility with existing API
 */

import prisma from '../../config/database';
import { TransactionType, TransactionStatus } from '../../types';
import { AtomicEscrowService } from './atomicEscrowService';
import logger from '../../utils/logger';

export class EscrowService {
  /**
   * Lock coins in escrow for betting
   * Uses atomic operations to prevent race conditions
   */
  static async lockCoinsInEscrow(
    userId: string, 
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<void> {
    // Delegate to atomic service
    await AtomicEscrowService.lockCoinsInEscrow(
      userId, 
      amount,
      referenceId,
      referenceType || 'BET_ESCROW'
    );
  }

  /**
   * Release coins from escrow to another user
   * Used for bet settlement payouts
   */
  static async releaseEscrowCoins(
    fromUserId: string,
    toUserId: string,
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<void> {
    // Delegate to atomic service
    await AtomicEscrowService.releaseEscrowCoins(
      fromUserId,
      toUserId,
      amount,
      referenceId,
      referenceType
    );
  }

  /**
   * Refund locked coins back to available balance
   * Used when cancelling bets or orders
   */
  static async refundLockedCoins(
    userId: string,
    amount: number,
    referenceId?: string,
    referenceType?: string
  ): Promise<void> {
    await AtomicEscrowService.refundLockedCoins(
      userId,
      amount,
      referenceId,
      referenceType || 'ESCROW_REFUND'
    );
  }

  /**
   * Execute a direct transfer between users (not from escrow)
   * Uses atomic operations for thread-safety
   */
  static async executeTransfer(
    fromUserId: string,
    toUserId: string,
    amount: number,
    type: TransactionType,
    referenceId?: string,
    referenceType?: string,
    description?: string
  ): Promise<void> {
    // Validate amount
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error('Invalid amount: must be a positive number');
    }

    // Round to 2 decimal places
    amount = Math.round(amount * 100) / 100;

    await prisma.$transaction(async (tx) => {
      // Get both wallets
      const fromWallet = await tx.wallet.findUnique({ where: { userId: fromUserId } });
      const toWallet = await tx.wallet.findUnique({ where: { userId: toUserId } });
      
      if (!fromWallet || !toWallet) {
        throw new Error('Wallet not found');
      }

      const fromBalance = fromWallet.balance.toNumber();
      
      if (fromBalance < amount) {
        throw new Error(`Insufficient balance. Required: ${amount}, Available: ${fromBalance}`);
      }

      // ATOMIC: Decrement from sender
      const updatedFromWallet = await tx.wallet.update({
        where: { userId: fromUserId },
        data: { balance: { decrement: amount } },
      });

      // Safety check
      if (updatedFromWallet.balance.toNumber() < 0) {
        throw new Error('Balance went negative - concurrent modification detected');
      }

      // ATOMIC: Increment to receiver
      const updatedToWallet = await tx.wallet.update({
        where: { userId: toUserId },
        data: { balance: { increment: amount } },
      });

      // Record sender transaction
      await tx.transaction.create({
        data: {
          userId: fromUserId,
          walletId: fromWallet.id,
          type,
          amount: -amount,
          balanceBefore: fromBalance,
          balanceAfter: updatedFromWallet.balance.toNumber(),
          referenceId: referenceId || null,
          referenceType: referenceType || null,
          description: description || 'Transfer sent',
          status: TransactionStatus.COMPLETED,
        },
      });

      // Record receiver transaction
      await tx.transaction.create({
        data: {
          userId: toUserId,
          walletId: toWallet.id,
          type,
          amount: amount,
          balanceBefore: toWallet.balance.toNumber(),
          balanceAfter: updatedToWallet.balance.toNumber(),
          referenceId: referenceId || null,
          referenceType: referenceType || null,
          description: description || 'Transfer received',
          status: TransactionStatus.COMPLETED,
        },
      });
    }, {
      isolationLevel: 'Serializable',
      maxWait: 5000,
      timeout: 10000,
    });
  }

  /**
   * Get user balance (available and locked)
   */
  static async getUserBalance(userId: string): Promise<{ balance: number; lockedBalance: number }> {
    return AtomicEscrowService.getUserBalance(userId);
  }

  /**
   * Calculate expected locked balance based on active bets and orders
   */
  static async calculateExpectedLockedBalance(userId: string) {
    return AtomicEscrowService.calculateExpectedLockedBalance(userId);
  }

  /**
   * Reconcile locked balance for a user
   */
  static async reconcileLockedBalance(userId: string, dryRun: boolean = false) {
    return AtomicEscrowService.reconcileLockedBalance(userId, dryRun);
  }
}
