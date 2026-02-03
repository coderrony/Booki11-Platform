import prisma from '../../config/database';
import { TransactionType, TransactionStatus } from '../../types';

export class WalletService {
  static async createWallet(userId: string): Promise<void> {
    await prisma.wallet.create({ data: { userId, balance: 0, lockedBalance: 0 } });
  }

  static async getWalletBalance(userId: string): Promise<{ balance: number; lockedBalance: number }> {
    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) throw new Error('Wallet not found');
    return { balance: wallet.balance.toNumber(), lockedBalance: wallet.lockedBalance.toNumber() };
  }

  static async getTransactionHistory(userId: string, limit: number = 50, offset: number = 0) {
    const transactions = await prisma.transaction.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: limit, skip: offset });
    const total = await prisma.transaction.count({ where: { userId } });
    return {
      transactions: transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount.toNumber(),
        balanceBefore: tx.balanceBefore.toNumber(),
        balanceAfter: tx.balanceAfter.toNumber(),
        description: tx.description,
        status: tx.status,
        createdAt: tx.createdAt
      })),
      total,
      limit,
      offset
    };
  }

  static async addFunds(userId: string, amount: number, description: string = 'Funds added'): Promise<void> {
    await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) throw new Error('Wallet not found');
      const newBalance = wallet.balance.toNumber() + amount;
      await tx.wallet.update({ where: { userId }, data: { balance: newBalance } });
      await tx.transaction.create({
        data: {
          userId,
          walletId: wallet.id,
          type: TransactionType.DEPOSIT,
          amount: amount,
          balanceBefore: wallet.balance.toNumber(),
          balanceAfter: newBalance,
          description,
          status: TransactionStatus.COMPLETED
        }
      });
    });
  }
}


