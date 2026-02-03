import prisma from '../../config/database';
import { EscrowService } from '../payments/escrowService';
import { AtomicEscrowService } from '../payments/atomicEscrowService';
import axios from 'axios';
import logger from '../../utils/logger';

const COMMISSION_RATE = Number(process.env.COMMISSION_RATE || 0.05);
const PARTNERS_API_BASE = process.env.PARTNERS_API_BASE || 'http://localhost:3001';

type SettlementResult = { legId: string; winnerId: string; loserId: string; commission: number };

/**
 * Batch size for settlement processing
 * Process bets in chunks to avoid database connection exhaustion
 */
const BATCH_SIZE = 50;

/**
 * Delay between batches (milliseconds)
 * Prevents overwhelming database and socket server
 */
const BATCH_DELAY_MS = 100;

/**
 * Settlement progress tracking
 * Key: `${fixtureId}-${innings}-${optionKey}`
 */
export interface SettlementProgress {
  fixtureId: number;
  innings: number;
  optionKey: string;
  totalLegs: number;
  processedLegs: number;
  successfulSettlements: number;
  failedSettlements: number;
  status: 'processing' | 'completed' | 'failed';
  startedAt: Date;
  completedAt?: Date;
  currentBatch?: number;
  totalBatches?: number;
}

const settlementProgressMap = new Map<string, SettlementProgress>();

/**
 * Get settlement progress for a specific option
 */
export function getSettlementProgress(fixtureId: number, innings: number, optionKey: string): SettlementProgress | null {
  const key = `${fixtureId}-${innings}-${optionKey}`;
  return settlementProgressMap.get(key) || null;
}

/**
 * Clear old completed progress entries (older than 1 hour)
 */
function cleanupOldProgress(): void {
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  
  for (const [key, progress] of settlementProgressMap.entries()) {
    if (progress.status === 'completed' && progress.completedAt && progress.completedAt < oneHourAgo) {
      settlementProgressMap.delete(key);
    }
  }
}

// Clean up old progress every 10 minutes
setInterval(cleanupOldProgress, 10 * 60 * 1000);

export async function settleOverUnderOption(
  fixtureId: number,
  innings: number,
  optionKey: string,
  actualRuns: number,
  preFilteredLegs?: any[] // ✅ NEW: Accept pre-filtered legs from manual settlement
): Promise<SettlementResult[]> {
  // Validation: Check actualRuns is valid
  if (typeof actualRuns !== 'number' || isNaN(actualRuns) || actualRuns < 0) {
    throw new Error(`Invalid actualRuns value: ${actualRuns}`);
  }

  // ✅ CRITICAL: Settlement Lock to prevent double processing
  const redis = (await import('../../config/redis')).default;
  const settlementLockKey = `settlement:lock:${fixtureId}:${innings}:${optionKey}`;
  
  // Try to acquire lock (expires in 120 seconds to handle long batches)
  const lockAcquired = await redis.set(settlementLockKey, Date.now().toString(), 'EX', 120, 'NX');
  
  if (!lockAcquired) {
    logger.warn(`[Settlement] Lock already held for ${fixtureId}/${innings}/${optionKey} - skipping to prevent double settlement`);
    return [];
  }

  try {
    // ✅ IMPROVED: Use pre-filtered legs if provided (for manual settlement with flexible matching)
    let legs: any[];
    
    if (preFilteredLegs && preFilteredLegs.length > 0) {
      // Manual settlement provided legs already
      legs = preFilteredLegs;
    } else {
      // Auto settlement - fetch legs with exact match
      legs = await prisma.betAcceptLeg.findMany({
      where: {
        status: 'live',
        offer: { fixtureId, innings, optionKey },
      },
      include: { 
        offer: true,
        maker: { select: { id: true, firstName: true, lastName: true } },
        taker: { select: { id: true, firstName: true, lastName: true } }
      },
    });
      
    }

    if (legs.length === 0) {
      await redis.del(settlementLockKey);
      return [];
    }
    
    // ✅ AUDIT LOG: Record settlement attempt
    logger.info(`[Settlement] Starting: ${fixtureId}/${innings}/${optionKey}, actualRuns=${actualRuns}, legs=${legs.length}`);

  const results: SettlementResult[] = [];
  const errors: Array<{ legId: string; error: string }> = [];

  // ✅ BATCH PROCESSING: Process bets in chunks to avoid connection pool exhaustion
  const totalBatches = Math.ceil(legs.length / BATCH_SIZE);
  
  // ✅ Initialize progress tracking
  const progressKey = `${fixtureId}-${innings}-${optionKey}`;
  const progress: SettlementProgress = {
    fixtureId,
    innings,
    optionKey,
    totalLegs: legs.length,
    processedLegs: 0,
    successfulSettlements: 0,
    failedSettlements: 0,
    status: 'processing',
    startedAt: new Date(),
    currentBatch: 0,
    totalBatches
  };
  settlementProgressMap.set(progressKey, progress);

  // Broadcast progress to admin panel
  try {
    const { getIO } = await import('../../realtime/io');
    const io = getIO();
    io.emit('settlement:progress', progress);
  } catch (e) {
    // Non-critical
  }

  for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
    const start = batchIndex * BATCH_SIZE;
    const end = Math.min(start + BATCH_SIZE, legs.length);
    const batch = legs.slice(start, end);
    
    // Process current batch
    for (const leg of batch) {
    try {
      // ✅ CRITICAL: Per-leg lock to prevent double settlement
      const legLockKey = `settlement:leg:${leg.id}`;
      const legLockAcquired = await redis.set(legLockKey, Date.now().toString(), 'EX', 60, 'NX');
      
      if (!legLockAcquired) {
        logger.warn(`[Settlement] Leg ${leg.id} already being processed - skipping`);
        continue;
      }

      // ✅ CRITICAL: Re-fetch leg status from DB to ensure not already settled
      const currentLeg = await prisma.betAcceptLeg.findUnique({
        where: { id: leg.id },
        select: { status: true, settledAt: true }
      });
      
      if (!currentLeg || (currentLeg.status !== 'live' && currentLeg.status !== 'matched')) {
        logger.warn(`[Settlement] Leg ${leg.id} already settled (status: ${currentLeg?.status}) - skipping`);
        await redis.del(legLockKey);
        continue;
      }
      
      // Double-check leg is unsettled (prevent duplicate settlement)
      // Accept both 'live' and 'matched' status
      if (leg.status !== 'live' && leg.status !== 'matched') {
        await redis.del(legLockKey);
        continue;
      }

      const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
      const snap = safeParseSnapshot(leg.termsSnapshot);
      const expected = Number(snap.expectedValue || 0);
      const side = String(snap.side || '').toUpperCase();

      // Validation
      if (!side || (side !== 'OVER' && side !== 'UNDER')) {
        errors.push({ legId: leg.id, error: 'Invalid side value' });
        continue;
      }

      if (isNaN(expected) || expected < 0) {
        errors.push({ legId: leg.id, error: 'Invalid expected value' });
        continue;
      }

      // CORRECTED OVER/UNDER LOGIC
      // Example: User1 creates "8 Runs UNDER", User5 accepts (takes OVER)
      // If actual = 12 → OVER wins (12 >= 8) → User5 wins
      // If actual = 6 → UNDER wins (6 < 8) → User1 wins
      
      const overWins = actualRuns >= expected;  // OVER wins if actual >= expected
      const underWins = actualRuns < expected;  // UNDER wins if actual < expected
      
      // Maker took 'side', Taker took opposite
      let makerWins: boolean;
      if (side === 'OVER') {
        makerWins = overWins;  // Maker wins if OVER wins
      } else {
        makerWins = underWins; // Maker wins if UNDER wins
      }
      
      const winnerId = makerWins ? leg.makerUserId : leg.takerUserId;
      const loserId = makerWins ? leg.takerUserId : leg.makerUserId;

      // ✅ CRITICAL FIX: Use atomic operations for settlement to prevent race conditions
      let escrowSuccess = false;
      
      try {
        // Use atomic escrow service for thread-safe settlement
        await AtomicEscrowService.releaseEscrowCoins(loserId, winnerId, amount, leg.id, 'BET_SETTLEMENT');
        await AtomicEscrowService.releaseEscrowCoins(winnerId, winnerId, amount, leg.id, 'BET_SETTLEMENT');
        escrowSuccess = true;
        
      } catch (escrowError: any) {
        logger.warn(`[Settlement] Escrow release failed for leg ${leg.id}: ${escrowError.message}`);
        
        // ✅ FORCE SETTLEMENT: For manual settlement OR matched bets without proper escrow
        if (preFilteredLegs || leg.status === 'matched') {
          
          try {
            // Direct balance transfer using atomic operations
            await prisma.$transaction(async (tx) => {
              const loserWallet = await tx.wallet.findUnique({ where: { userId: loserId } });
              const winnerWallet = await tx.wallet.findUnique({ where: { userId: winnerId } });
              
              if (!loserWallet || !winnerWallet) {
                throw new Error('Wallet not found');
              }
              
              const winnerLocked = winnerWallet.lockedBalance.toNumber();
              const loserLocked = loserWallet.lockedBalance.toNumber();
              
              // ✅ CHECK: If NEITHER user has locked balance, this is an OLD bet without escrow
              if (winnerLocked < amount && loserLocked < amount) {
                throw new Error('Cannot settle - No escrow funds locked for this bet');
              }
              
              // Calculate amounts to release/transfer
              const winnerStakeRelease = Math.min(amount, winnerLocked);
              const loserStakeFromLocked = Math.min(amount, loserLocked);
              const loserStakeFromBalance = Math.max(0, amount - loserStakeFromLocked);
              const totalPayout = winnerStakeRelease + loserStakeFromLocked + loserStakeFromBalance;
              
              // ✅ ATOMIC: Update loser wallet
              if (loserStakeFromLocked > 0) {
                await tx.wallet.update({
                  where: { userId: loserId },
                  data: {
                    lockedBalance: { decrement: loserStakeFromLocked },
                  }
                });
              }
              
              if (loserStakeFromBalance > 0) {
                await tx.wallet.update({
                  where: { userId: loserId },
                  data: {
                    balance: { decrement: loserStakeFromBalance },
                  }
                });
              }
              
              // ✅ ATOMIC: Update winner wallet
              if (winnerStakeRelease > 0) {
                await tx.wallet.update({
                  where: { userId: winnerId },
                  data: {
                    lockedBalance: { decrement: winnerStakeRelease },
                  }
                });
              }
              
              await tx.wallet.update({
                where: { userId: winnerId },
                data: {
                  balance: { increment: totalPayout },
                }
              });
              
            }, {
              isolationLevel: 'Serializable',
              maxWait: 5000,
              timeout: 10000,
            });
            
            escrowSuccess = true;
            
          } catch (forceError: any) {
            errors.push({ legId: leg.id, error: `Force settlement failed: ${forceError?.message}` });
            continue;
          }
        } else {
          // Not manual settlement - keep in live state for review
          errors.push({ legId: leg.id, error: `Escrow release failed: ${escrowError?.message}` });
          continue;
        }
      }

      // ✅ Only continue if escrow or force settlement succeeded
      if (!escrowSuccess) {
        errors.push({ legId: leg.id, error: 'Settlement failed - no escrow release' });
        continue;
      }

      // ✅ CRITICAL FIX: Calculate commission based on LOSER'S actual stake
      // leg.amount = taker's stake, but maker's stake might be different
      // Extract both stakes from termsSnapshot to calculate correct commission
      const commSnap = safeParseSnapshot(leg.termsSnapshot);
      const makerStake = Number(commSnap.makerStake || amount); // Fallback to amount if not in snapshot
      const takerStake = Number(commSnap.takerStake || amount);
      
      // Determine loser's actual stake
      const loserStake = makerWins ? takerStake : makerStake;
      
      // Commission = 5% of loser's stake (profit)
      const commission = roundTo2(loserStake * COMMISSION_RATE);
      
      
      try {
        await prisma.$transaction(async (tx) => {
          const w = await tx.wallet.findUnique({ where: { userId: winnerId } });
          if (!w) {
            throw new Error('Winner wallet not found');
          }
          
          const currentBalance = w.balance.toNumber();
          
          if (currentBalance < commission) {
            // Cap commission to available balance
            const capped = Math.max(0, currentBalance);
            
            await tx.wallet.update({ where: { userId: winnerId }, data: { balance: 0 } });
            await tx.transaction.create({
              data: {
                userId: winnerId,
                walletId: w.id,
                type: 'COMMISSION',
                amount: -capped,
                balanceBefore: currentBalance,
                balanceAfter: 0,
                referenceId: leg.id,
                referenceType: 'BET_COMMISSION',
                description: `Bet commission (capped from ${commission})`,
                status: 'COMPLETED',
              },
            });
          } else {
            const afterBalance = currentBalance - commission;
            await tx.wallet.update({ where: { userId: winnerId }, data: { balance: afterBalance } });
            await tx.transaction.create({
              data: {
                userId: winnerId,
                walletId: w.id,
                type: 'COMMISSION',
                amount: -commission,
                balanceBefore: currentBalance,
                balanceAfter: afterBalance,
                referenceId: leg.id,
                referenceType: 'BET_COMMISSION',
                description: 'Bet commission (5%)',
                status: 'COMPLETED',
              },
            });
          }

          // Mark leg as settled with complete audit trail
          await tx.betAcceptLeg.update({ 
            where: { id: leg.id }, 
            data: { 
              status: 'settled',
              settledAt: new Date(),
              winnerId,
              loserId,
              actualValue: actualRuns,
              commission
            } 
          });
        });
        
      } catch (txError: any) {
        errors.push({ legId: leg.id, error: `Transaction failed: ${txError?.message}` });
        continue; // Keep in 'live' state for manual resolution
      }

      // Send real-time notifications (fire-and-forget)
      sendSettlementNotifications(leg.id, winnerId, loserId, amount, commission, optionKey, actualRuns).catch(() => {});
      results.push({ legId: leg.id, winnerId, loserId, commission });
      
      // ✅ Update progress - successful settlement
      progress.successfulSettlements++;
      progress.processedLegs++;
      
      // ✅ Release per-leg lock after successful settlement
      await redis.del(legLockKey);
      
      // ✅ AUDIT LOG: Record successful settlement
      logger.info(`[Settlement] ✓ Leg ${leg.id} settled: winner=${winnerId}, actualRuns=${actualRuns}, commission=${commission}`);

    } catch (legError: any) {
      errors.push({ legId: leg.id, error: `Unexpected error: ${legError?.message}` });
      
      // ✅ Update progress - failed settlement
      progress.failedSettlements++;
      progress.processedLegs++;
      
      // ✅ Release per-leg lock on error (will be retried next cycle)
      try { await redis.del(`settlement:leg:${leg.id}`); } catch {}
      
      // ✅ AUDIT LOG: Record failed settlement
      logger.error(`[Settlement] ✗ Leg ${leg.id} FAILED: ${legError?.message}`);
    }
  }
    
    // ✅ Update progress after each batch
    progress.currentBatch = batchIndex + 1;
    settlementProgressMap.set(progressKey, progress);
    
    // ✅ Broadcast progress update
    try {
      const { getIO } = await import('../../realtime/io');
      const io = getIO();
      io.emit('settlement:progress', {
        ...progress,
        percentComplete: Math.round((progress.processedLegs / progress.totalLegs) * 100)
      });
    } catch (e) {
      // Non-critical
    }
    
    // ✅ Log batch completion
    
    // ✅ Add delay between batches to prevent overwhelming database
    if (batchIndex < totalBatches - 1) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
    }
  }

  // ✅ Mark progress as completed
  progress.status = 'completed';
  progress.completedAt = new Date();
  settlementProgressMap.set(progressKey, progress);
  
  // ✅ Broadcast final completion
  try {
    const { getIO } = await import('../../realtime/io');
    const io = getIO();
    io.emit('settlement:progress', {
      ...progress,
      percentComplete: 100
    });
  } catch (e) {
    // Non-critical
  }

  // Log summary
  // If any errors occurred, log them for manual review
  if (errors.length > 0) {
    logger.warn(`[Settlement] ${errors.length} legs failed - require manual review`);
  }

  // Post commission to partners ONCE for all settled legs (fire-and-forget)
  if (results.length > 0) {
    const allUserIds = results.flatMap(r => [r.winnerId, r.loserId]);
    const uniqueUserIds = [...new Set(allUserIds)]; // Remove duplicates
    const totalCommission = results.reduce((sum, r) => {
      const commission = r.commission || 0;
      return sum + commission;
    }, 0);
    
    // ✅ Only post if commission > 0 and is valid number
    if (totalCommission > 0 && !isNaN(totalCommission)) {
      postCommissionToPartners(uniqueUserIds, totalCommission).catch(() => {});
    }
  }

  // ✅ AUDIT LOG: Final summary
  logger.info(`[Settlement] COMPLETED: ${fixtureId}/${innings}/${optionKey} - Settled: ${results.length}, Failed: ${errors.length}`);
  
  // ✅ Release main settlement lock
  await redis.del(settlementLockKey);

  return results;
  
  } catch (mainError: any) {
    // ✅ Release lock on any error
    logger.error(`[Settlement] CRITICAL ERROR for ${fixtureId}/${innings}/${optionKey}: ${mainError?.message}`);
    try { await redis.del(settlementLockKey); } catch {}
    throw mainError;
  }
}

export async function settleMatchWinner(
  fixtureId: number,
  winnerTeamId: number
): Promise<SettlementResult[]> {
  // ✅ CRITICAL: Settlement Lock to prevent double processing
  const redis = (await import('../../config/redis')).default;
  const settlementLockKey = `settlement:lock:${fixtureId}:MATCH_WINNER`;
  
  // Try to acquire lock (expires in 120 seconds)
  const lockAcquired = await redis.set(settlementLockKey, Date.now().toString(), 'EX', 120, 'NX');
  
  if (!lockAcquired) {
    logger.warn(`[Settlement] Lock already held for MATCH_WINNER ${fixtureId} - skipping`);
    return [];
  }

  try {
  const legs = await prisma.betAcceptLeg.findMany({
    where: {
      status: { in: ['live', 'matched'] }, // ✅ Include matched bets
      offer: { fixtureId, optionKey: 'MATCH_WINNER' },
    },
    include: { offer: true },
  });

  if (legs.length === 0) {
    await redis.del(settlementLockKey);
    return [];
  }

  // ✅ AUDIT LOG: Record settlement attempt
  logger.info(`[Settlement] MATCH_WINNER Starting: fixtureId=${fixtureId}, winnerTeamId=${winnerTeamId}, legs=${legs.length}`);

  const results: SettlementResult[] = [];
  const errors: Array<{ legId: string; error: string }> = [];

  // ✅ BATCH PROCESSING: Process Match Winner bets in chunks
  const totalBatches = Math.ceil(legs.length / BATCH_SIZE);
  
  if (totalBatches > 1) {
  }

  for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
    const start = batchIndex * BATCH_SIZE;
    const end = Math.min(start + BATCH_SIZE, legs.length);
    const batch = legs.slice(start, end);
    
    if (totalBatches > 1) {
    }

    for (const leg of batch) {
      try {
    // ✅ CRITICAL: Per-leg lock to prevent double settlement
    const legLockKey = `settlement:leg:${leg.id}`;
    const legLockAcquired = await redis.set(legLockKey, Date.now().toString(), 'EX', 60, 'NX');
    
    if (!legLockAcquired) {
      logger.warn(`[Settlement] MATCH_WINNER Leg ${leg.id} already being processed - skipping`);
      continue;
    }

    // ✅ CRITICAL: Re-fetch leg status from DB to ensure not already settled
    const currentLeg = await prisma.betAcceptLeg.findUnique({
      where: { id: leg.id },
      select: { status: true }
    });
    
    if (!currentLeg || (currentLeg.status !== 'live' && currentLeg.status !== 'matched')) {
      logger.warn(`[Settlement] MATCH_WINNER Leg ${leg.id} already settled - skipping`);
      await redis.del(legLockKey);
      continue;
    }
    
    const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
    
    // Use team IDs from BetAcceptLeg columns (most reliable)
    const makerTeamId = (leg as any).makerTeamId;
    const takerTeamId = (leg as any).takerTeamId;
    
    // P2P Match Winner Settlement Logic - SIMPLE AND CORRECT
    let winnerId: string;
    let loserId: string;
    
    // Direct comparison: whose team ID matches the winner?
    if (makerTeamId === winnerTeamId) {
      // Maker's team won
      winnerId = leg.makerUserId;
      loserId = leg.takerUserId;
    } else if (takerTeamId === winnerTeamId) {
      // Taker's team won
      winnerId = leg.takerUserId;
      loserId = leg.makerUserId;
    } else {
      // No match - shouldn't happen, default to maker
      winnerId = leg.makerUserId;
      loserId = leg.takerUserId;
    }
    
    // ✅ Try escrow release, use force settlement if fails (for matched bets)
    let escrowSuccess = false;
    
    try {
      await EscrowService.releaseEscrowCoins(loserId, winnerId, amount, leg.id, 'BET_SETTLEMENT');
      await EscrowService.releaseEscrowCoins(winnerId, winnerId, amount, leg.id, 'BET_SETTLEMENT');
      escrowSuccess = true;
    } catch (escrowError: any) {
      
      // Force settlement for matched bets
      if ((leg as any).status === 'matched') {
        try {
          await prisma.$transaction(async (tx) => {
            const loserWallet = await tx.wallet.findUnique({ where: { userId: loserId } });
            const winnerWallet = await tx.wallet.findUnique({ where: { userId: winnerId } });
            
            if (!loserWallet || !winnerWallet) throw new Error('Wallet not found');
            
            const winnerLocked = winnerWallet.lockedBalance.toNumber();
            const loserLocked = loserWallet.lockedBalance.toNumber();
            
            const winnerStakeRelease = Math.min(amount, winnerLocked);
            const loserStakeFromLocked = Math.min(amount, loserLocked);
            const loserStakeFromBalance = Math.max(0, amount - loserStakeFromLocked);
            const totalPayout = winnerStakeRelease + loserStakeFromLocked + loserStakeFromBalance;
            
            await tx.wallet.update({
              where: { userId: loserId },
              data: {
                lockedBalance: Math.max(0, loserLocked - loserStakeFromLocked),
                balance: Math.max(0, loserWallet.balance.toNumber() - loserStakeFromBalance)
              }
            });
            
            await tx.wallet.update({
              where: { userId: winnerId },
              data: {
                balance: winnerWallet.balance.toNumber() + totalPayout,
                lockedBalance: Math.max(0, winnerLocked - winnerStakeRelease)
              }
            });
          });
          
          escrowSuccess = true;
        } catch (forceError: any) {
          errors.push({ legId: leg.id, error: `Force settlement failed: ${forceError?.message}` });
          continue;
        }
      } else {
        errors.push({ legId: leg.id, error: `Escrow release failed: ${escrowError?.message}` });
        continue;
      }
    }
    
    if (!escrowSuccess) {
      errors.push({ legId: leg.id, error: 'Settlement failed' });
      continue;
    }

    // ✅ CRITICAL FIX: Calculate commission based on LOSER'S actual stake
    const matchSnap = safeParseSnapshot((leg as any).termsSnapshot || '{}');
    const matchMakerStake = Number(matchSnap.makerStake || amount);
    const matchTakerStake = Number(matchSnap.takerStake || amount);
    
    // Determine who won based on team IDs
    const makerWonMatch = leg.makerTeamId === winnerTeamId;
    const matchLoserStake = makerWonMatch ? matchTakerStake : matchMakerStake;
    
    // Commission = 5% of loser's stake (profit)
    const commission = roundTo2(matchLoserStake * COMMISSION_RATE);
    
    
    await prisma.$transaction(async (tx) => {
      const w = await tx.wallet.findUnique({ where: { userId: winnerId } });
      if (!w) throw new Error('Winner wallet not found');
      const before = w.balance.toNumber();
      const after = Math.max(0, before - commission);
      await tx.wallet.update({ where: { userId: winnerId }, data: { balance: after } });
      await tx.transaction.create({
        data: {
          userId: winnerId,
          walletId: w.id,
          type: 'COMMISSION',
          amount: -Math.min(before, commission),
          balanceBefore: before,
          balanceAfter: after,
          referenceId: leg.id,
          referenceType: 'BET_COMMISSION',
          description: 'Bet commission',
          status: 'COMPLETED',
        },
      });
      await tx.betAcceptLeg.update({ 
        where: { id: leg.id }, 
        data: { 
          status: 'settled',
          settledAt: new Date(),
          winnerId,
          loserId,
          actualValue: winnerTeamId, // Store winning team ID for match winner
          commission
        } 
      });
    });

    results.push({ legId: leg.id, winnerId, loserId, commission });
    
    // ✅ Release per-leg lock after successful settlement
    await redis.del(legLockKey);
    
    // ✅ AUDIT LOG: Record successful settlement
    logger.info(`[Settlement] ✓ MATCH_WINNER Leg ${leg.id} settled: winner=${winnerId}, commission=${commission}`);
        
      } catch (legError: any) {
        errors.push({ legId: leg.id, error: `Match Winner settlement failed: ${legError?.message}` });
        
        // ✅ Release per-leg lock on error
        try { await redis.del(`settlement:leg:${leg.id}`); } catch {}
        
        // ✅ AUDIT LOG: Record failed settlement
        logger.error(`[Settlement] ✗ MATCH_WINNER Leg ${leg.id} FAILED: ${legError?.message}`);
      }
    }
    
    // ✅ Log batch completion for Match Winner
    if (totalBatches > 1) {
      
      // ✅ Add delay between batches
      if (batchIndex < totalBatches - 1) {
        await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
      }
    }
  }

  // Log final summary
  // Post commission to partners ONCE for all settled legs (fire-and-forget)
  if (results.length > 0) {
    const allUserIds = results.flatMap(r => [r.winnerId, r.loserId]);
    const uniqueUserIds = [...new Set(allUserIds)]; // Remove duplicates
    const totalCommission = results.reduce((sum, r) => {
      const commission = r.commission || 0;
      return sum + commission;
    }, 0);
    
    // ✅ Only post if commission > 0 and is valid number
    if (totalCommission > 0 && !isNaN(totalCommission)) {
      postCommissionToPartners(uniqueUserIds, totalCommission).catch(() => {});
    }
  }

  // ✅ AUDIT LOG: Final summary
  logger.info(`[Settlement] MATCH_WINNER COMPLETED: fixtureId=${fixtureId} - Settled: ${results.length}, Failed: ${errors.length}`);
  
  // ✅ Release main settlement lock
  await redis.del(settlementLockKey);

  return results;
  
  } catch (mainError: any) {
    // ✅ Release lock on any error
    const redis = (await import('../../config/redis')).default;
    const settlementLockKey = `settlement:lock:${fixtureId}:MATCH_WINNER`;
    logger.error(`[Settlement] MATCH_WINNER CRITICAL ERROR for fixtureId=${fixtureId}: ${mainError?.message}`);
    try { await redis.del(settlementLockKey); } catch {}
    throw mainError;
  }
}

function safeParseSnapshot(raw: string): any {
  try { return JSON.parse(raw || '{}'); } catch { return {}; }
}

function roundTo2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

async function postCommissionToPartners(userIds: string[], commissionAmount: number): Promise<void> {
  let promo: string[] = [];
  try {
    // ✅ Validate inputs before making API call
    if (!commissionAmount || isNaN(commissionAmount) || commissionAmount <= 0) {
      logger.debug(`[Commission] Skipping - invalid amount: ${commissionAmount}`);
      return;
    }
    
    if (!userIds || userIds.length === 0) {
      logger.debug(`[Commission] Skipping - no user IDs provided`);
      return;
    }
    
    // Get all unique promo codes from involved users
    const users = await prisma.user.findMany({ 
      where: { id: { in: userIds } }, 
      select: { id: true, promoCode: true } 
    });
    
    // Extract unique promo codes (filter out null/undefined and duplicates)
    promo = [...new Set(users.map(u => u.promoCode).filter((p): p is string => !!p))];
    
    // ✅ IMPORTANT: Always post commission - even with no promo codes (100% goes to Admin)
    // This ensures admin always gets their commission share
    const commissionData = { 
      promo, 
      commissionAmount: roundTo2(commissionAmount)
    };
    
    logger.info(`[Commission] Posting to partners: amount=$${commissionData.commissionAmount}, promos=${promo.length > 0 ? promo.join(',') : 'NONE (100% to Admin)'}`);
    
    const response = await axios.post(`${PARTNERS_API_BASE}/api/commission`, commissionData, {
      timeout: 10000, // Increased timeout
      headers: { 
        'Content-Type': 'application/json',
        'x-api-key': process.env.BACKEND_API_KEY || 'bara11-backend-secret-key'
      }
    });
    
    if (response.data?.success) {
      logger.info(`[Commission] ✅ Successfully posted: $${commissionData.commissionAmount} distributed to ${response.data.distributionCount || 1} recipients`);
    } else {
      logger.warn(`[Commission] ⚠️ Post returned non-success: ${JSON.stringify(response.data)}`);
    }
    
  } catch (e: any) {
    // ✅ Log detailed error for debugging
    logger.error(`[Commission] ❌ Failed to post commission: ${e?.message}`);
    if (e?.response?.data) {
      logger.error(`[Commission] Response: ${JSON.stringify(e.response.data)}`);
    }
    if (e?.code === 'ECONNREFUSED') {
      logger.error(`[Commission] Partners API not reachable at ${PARTNERS_API_BASE}`);
    }
  }
}

/**
 * Throttled balance update tracking
 * Prevents sending duplicate balance updates for the same user in quick succession
 */
const pendingBalanceUpdates = new Map<string, NodeJS.Timeout>();

async function sendSettlementNotifications(
  legId: string,
  winnerId: string,
  loserId: string,
  amount: number,
  commission: number,
  optionKey: string,
  actualRuns: number
): Promise<void> {
  try {
    const { getIO } = await import('../../realtime/io');
    const io = getIO();
    
    const netPayout = (amount * 2) - commission;
    
    // Notify winner
    io.to(`user_${winnerId}`).emit('bet:settled', {
      legId,
      result: 'won',
      stake: amount,
      totalPot: amount * 2,
      commission,
      netPayout,
      optionKey,
      actualRuns,
      timestamp: new Date().toISOString()
    });
    
    // Notify loser
    io.to(`user_${loserId}`).emit('bet:settled', {
      legId,
      result: 'lost',
      stake: amount,
      optionKey,
      actualRuns,
      timestamp: new Date().toISOString()
    });
    
    // ✅ OPTIMIZED: Throttle balance updates to prevent overwhelming socket server
    // If user has multiple bets settling, only send one balance update (the latest one)
    scheduleBalanceUpdate(winnerId);
    scheduleBalanceUpdate(loserId);
    
  } catch (error: any) {
  }
}

/**
 * Schedule a throttled balance update for a user
 * Multiple rapid calls for the same user will result in only one update
 */
function scheduleBalanceUpdate(userId: string): void {
  // Clear existing timeout if any
  const existing = pendingBalanceUpdates.get(userId);
  if (existing) {
    clearTimeout(existing);
  }
  
  // Schedule new update after 200ms
  // This groups multiple settlements for the same user
  const timeout = setTimeout(async () => {
    try {
      const { getIO } = await import('../../realtime/io');
      const io = getIO();
      
      const wallet = await prisma.wallet.findUnique({ where: { userId } });
      
      if (wallet) {
        io.to(`user_${userId}`).emit('balance_updated', {
          balance: wallet.balance.toNumber(),
          lockedBalance: wallet.lockedBalance.toNumber()
        });
        
      }
      
      pendingBalanceUpdates.delete(userId);
    } catch (error: any) {
      pendingBalanceUpdates.delete(userId);
    }
  }, 200);
  
  pendingBalanceUpdates.set(userId, timeout);
}


