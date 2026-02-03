import prisma from '../../config/database';
import { bulkRemoveByOption, listOfferIdsByOption } from './redisOfferStore';
import { getIO } from '../../realtime/io';
import logger from '../../utils/logger';

/**
 * Bulk cleanup when an option is deactivated (sliding window).
 * - Removes open offers for the option from Redis
 * - Refunds maker escrow for any remaining open amounts in DB (no commission)
 * - Leaves already accepted legs untouched for later settlement
 * - Broadcasts offer cancellations and balance updates
 */
export async function cleanupOffersForOption(
  fixtureId: number,
  innings: number,
  optionKey: string
): Promise<{ removed: string[] }> {
  // Collect offer IDs from Redis
  const ids = await listOfferIdsByOption(fixtureId, innings, optionKey);

  // Remove Redis keys optimistically
  await bulkRemoveByOption(fixtureId, innings, optionKey);

  const removed: string[] = [];
  
  for (const offerId of ids) {
    try {
      // Fetch canonical offer row
      const offer = await prisma.betOffer.findUnique({ where: { id: offerId } });
      if (!offer) continue;

      const openAmt = (offer.amountOpen as any)?.toNumber ? (offer.amountOpen as any).toNumber() : Number(offer.amountOpen as any);
      if (openAmt > 0 && (offer.status === 'open' || offer.status === 'partially_filled')) {
        // Refund maker: move locked → balance; mark offer cancelled/open=0
        await prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUnique({ where: { userId: offer.userId } });
          if (!wallet) return;
          const newLocked = wallet.lockedBalance.toNumber() - openAmt;
          const newBalance = wallet.balance.toNumber() + openAmt;
          await tx.wallet.update({ where: { userId: offer.userId }, data: { lockedBalance: newLocked, balance: newBalance } });
          await tx.betOffer.update({ where: { id: offer.id }, data: { amountOpen: 0, status: 'cancelled' } });
        });

        removed.push(offerId);

        // Broadcast cancellation and balance update
        try {
          const io = getIO();
          
          // Fetch updated wallet to get latest balance
          const updatedWallet = await prisma.wallet.findUnique({ where: { userId: offer.userId } });
          if (updatedWallet) {
            // Broadcast balance update with actual data to user's room
            io.to(`user_${offer.userId}`).emit('balance_updated', {
              balance: updatedWallet.balance.toNumber(),
              lockedBalance: updatedWallet.lockedBalance.toNumber(),
            });
          }
          
          // Broadcast offer cancellation to option room
          io.to(`match:${fixtureId}:${innings}:${optionKey}`).emit('offer:cancelled', { offerId });
        } catch (broadcastError) {
        }
      }
    } catch (e) {
    }
  }

  return { removed };
}


