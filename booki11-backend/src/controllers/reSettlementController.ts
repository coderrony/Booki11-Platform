/**
 * Re-settlement Controller
 * Handles manual re-settlement of incorrectly settled bet offers
 * Recovers funds from wrong winners and redistributes to correct winners
 * 
 * Logic:
 * 1. Find all legs for the offer
 * 2. Calculate who SHOULD have won based on correct outcome
 * 3. Check current balances of wrong winners
 * 4. Recover what's possible (min of won amount and current balance)
 * 5. Distribute recovered funds to correct winners based on stake proportion
 * 6. No commission deduction (already deducted in original settlement)
 */

import { Request, Response } from 'express';
import prisma from '../config/database';
import logger from '../utils/logger';

// Type for re-settlement request
interface ReSettlementRequest {
  offerId: string;
  correctOutcome: number;
  reason?: string;
}

interface RecoveryPlan {
  userId: string;
  userName: string;
  wrongWinAmount: number;
  currentBalance: number;
  recoverable: number;
}

interface DistributionPlan {
  userId: string;
  userName: string;
  stake: number;
  share: number;
}

/**
 * GET /api/v1/re-settlement/preview/:offerId
 * Fetch bet offer details for re-settlement preview
 */
export const getOfferForReSettlement = async (req: Request, res: Response) => {
  try {
    const { offerId } = req.params;

    // First, let's count total legs for this offer
    const legCount = await prisma.betAcceptLeg.count({
      where: {
        offer: {
          OR: [
            { id: offerId },
            { publicId: offerId },
          ],
        },
      },
    });

    // Fetch offer with all legs
    // Support both publicId (number) and id (UUID)
    const offer = await prisma.betOffer.findFirst({
      where: {
        OR: [
          { id: offerId },
          { publicId: offerId },
        ],
      },
      include: {
        user: {
          select: { 
            id: true, 
            firstName: true, 
            lastName: true, 
            email: true,
            wallet: { select: { balance: true } }
          },
        },
        acceptLegs: {
          include: {
            maker: {
              select: { 
                id: true, 
                firstName: true, 
                lastName: true, 
                email: true,
                wallet: { select: { balance: true } }
              },
            },
            taker: {
              select: { 
                id: true, 
                firstName: true, 
                lastName: true, 
                email: true,
                wallet: { select: { balance: true } }
              },
            },
          },
        },
      },
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Bet offer not found',
      });
    }

    // Get settled legs only for count
    const settledLegs = offer.acceptLegs.filter(leg => leg.status === 'settled');

    // Add debug info for Match Winner offers
    let matchWinnerInfo = null;
    if (offer.optionKey === 'MATCH_WINNER') {
      matchWinnerInfo = {
        makerTeamId: (offer as any).makerTeamId,
        takerTeamId: (offer as any).takerTeamId,
        localteamId: (offer as any).localteamId,
        visitorteamId: (offer as any).visitorteamId,
        side: offer.side,
        legsTeamInfo: offer.acceptLegs.map(leg => ({
          legId: leg.id,
          makerTeamId: (leg as any).makerTeamId,
          takerTeamId: (leg as any).takerTeamId,
          currentWinnerId: leg.winnerId,
          makerUserId: leg.makerUserId,
          takerUserId: leg.takerUserId,
        })),
      };
      
      logger.info(`[Re-settlement Preview] MATCH_WINNER offer ${offer.publicId}:`);
      logger.info(`  - makerTeamId: ${matchWinnerInfo.makerTeamId}`);
      logger.info(`  - takerTeamId: ${matchWinnerInfo.takerTeamId}`);
      logger.info(`  - localteamId: ${matchWinnerInfo.localteamId}`);
      logger.info(`  - visitorteamId: ${matchWinnerInfo.visitorteamId}`);
      logger.info(`  - side: ${matchWinnerInfo.side}`);
    }

    return res.json({
      success: true,
      data: {
        offer,
        settledLegsCount: settledLegs.length,
        totalLegsCount: offer.acceptLegs.length,
        matchWinnerInfo, // Include debug info for Match Winner
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch offer details',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * POST /api/v1/re-settlement/execute
 * Execute manual re-settlement
 */
export const executeReSettlement = async (req: Request, res: Response) => {
  try {
    // Validate input
    const { offerId, correctOutcome, reason } = req.body as ReSettlementRequest;
    
    if (!offerId || typeof correctOutcome !== 'number') {
      return res.status(400).json({
        success: false,
        message: 'Offer ID and correct outcome are required',
      });
    }

    // Fetch offer with all legs
    // Support both publicId (number) and id (UUID)
    const offer = await prisma.betOffer.findFirst({
      where: {
        OR: [
          { id: offerId },
          { publicId: offerId },
        ],
      },
      include: {
        user: {
          select: { 
            id: true, 
            firstName: true, 
            lastName: true, 
            email: true,
            wallet: true
          },
        },
        acceptLegs: {
          where: { status: 'settled' }, // Only settled legs
          include: {
            maker: {
              select: { 
                id: true, 
                firstName: true, 
                lastName: true, 
                email: true,
                wallet: true
              },
            },
            taker: {
              select: { 
                id: true, 
                firstName: true, 
                lastName: true, 
                email: true,
                wallet: true
              },
            },
          },
        },
      },
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Bet offer not found',
      });
    }

    if (offer.acceptLegs.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No settled legs found for this offer',
      });
    }

    // Determine if maker wins based on correct outcome and option logic
    const { optionKey, side, expectedValue } = offer;
    
    // CRITICAL FIX: Special handling for MATCH_WINNER
    // For Match Winner, correctOutcome is the winning team ID
    // We compare it with offer.makerTeamId to determine winner
    let makerWins: boolean;
    
    if (optionKey === 'MATCH_WINNER') {
      // For Match Winner: maker wins if winning team matches maker's team
      // IMPORTANT: Convert both to numbers for comparison (handle type mismatch)
      let makerTeamId = Number((offer as any).makerTeamId);
      const winningTeamId = Number(correctOutcome);
      
      // FALLBACK: If makerTeamId is null/NaN, derive from 'side' field
      if (isNaN(makerTeamId) || makerTeamId === 0) {
        const sideUpper = (side || '').toUpperCase();
        const localId = Number((offer as any).localteamId);
        const visitorId = Number((offer as any).visitorteamId);
        
        if (sideUpper === 'LOCALTEAM' || sideUpper.includes('LOCAL') || sideUpper.includes('HOME')) {
          makerTeamId = localId;
          logger.info(`[Re-settlement] Derived makerTeamId from side LOCALTEAM: ${makerTeamId}`);
        } else if (sideUpper === 'VISITORTEAM' || sideUpper.includes('VISITOR') || sideUpper.includes('AWAY')) {
          makerTeamId = visitorId;
          logger.info(`[Re-settlement] Derived makerTeamId from side VISITORTEAM: ${makerTeamId}`);
        } else {
          logger.warn(`[Re-settlement] Could not derive makerTeamId from side: ${side}`);
        }
      }
      
      makerWins = winningTeamId === makerTeamId;
      
      logger.info(`[Re-settlement] MATCH_WINNER Analysis:`);
      logger.info(`  - Offer ID: ${offer.publicId}`);
      logger.info(`  - Maker's Team ID: ${makerTeamId} (original: ${(offer as any).makerTeamId})`);
      logger.info(`  - Winning Team ID (input): ${winningTeamId}`);
      logger.info(`  - Maker Wins: ${makerWins}`);
      logger.info(`  - Side from offer: ${side}`);
      logger.info(`  - localteamId: ${(offer as any).localteamId}, visitorteamId: ${(offer as any).visitorteamId}`);
    } else {
      // For other options (OVER/UNDER etc), use standard evaluation
      makerWins = evaluateOfferOutcome(optionKey, side, expectedValue, correctOutcome);
    }
    
    // Analyze each leg and calculate recovery/distribution
    const recoveryPlan: RecoveryPlan[] = [];
    const distributionPlan: DistributionPlan[] = [];
    let totalRecovered = 0;

    for (const leg of offer.acceptLegs) {
      const currentWinnerId = leg.winnerId;
      const makerId = leg.makerUserId;
      const takerId = leg.takerUserId;
      
      // CRITICAL FIX: Extract actual stakes from termsSnapshot
      // In custom odds scenarios, maker and taker stakes may differ
      const snap = safeParseJSON((leg as any).termsSnapshot);
      const makerStake = Number(snap.makerStake || leg.amount);
      const takerStake = Number(snap.takerStake || leg.amount);
      const totalPot = makerStake + takerStake;

      // Determine who should have won
      // For MATCH_WINNER, use per-leg team IDs if available
      let correctWinnerId: string;
      
      if (optionKey === 'MATCH_WINNER') {
        // For Match Winner: check leg's team IDs first, then fall back to offer level
        // IMPORTANT: Convert to numbers for comparison
        let legMakerTeamId = Number((leg as any).makerTeamId);
        const winningTeamId = Number(correctOutcome);
        
        // FALLBACK: If leg's makerTeamId is null/NaN, use offer's makerTeamId
        if (isNaN(legMakerTeamId) || legMakerTeamId === 0) {
          legMakerTeamId = Number((offer as any).makerTeamId);
          
          // Double fallback: derive from side if still NaN
          if (isNaN(legMakerTeamId) || legMakerTeamId === 0) {
            const sideUpper = (side || '').toUpperCase();
            const localId = Number((offer as any).localteamId);
            const visitorId = Number((offer as any).visitorteamId);
            
            if (sideUpper === 'LOCALTEAM' || sideUpper.includes('LOCAL') || sideUpper.includes('HOME')) {
              legMakerTeamId = localId;
            } else if (sideUpper === 'VISITORTEAM' || sideUpper.includes('VISITOR') || sideUpper.includes('AWAY')) {
              legMakerTeamId = visitorId;
            }
          }
        }
        
        const legWinnerIsMaker = winningTeamId === legMakerTeamId;
        correctWinnerId = legWinnerIsMaker ? makerId : takerId;
        
        logger.info(`[Re-settlement] Leg ${leg.id}:`);
        logger.info(`  - Current Winner: ${currentWinnerId}`);
        logger.info(`  - Leg Maker Team ID: ${legMakerTeamId}`);
        logger.info(`  - Winning Team ID: ${winningTeamId}`);
        logger.info(`  - Correct Winner should be: ${legWinnerIsMaker ? 'Maker' : 'Taker'} (${correctWinnerId})`);
      } else {
        correctWinnerId = makerWins ? makerId : takerId;
      }
      
      // Determine if current winner is wrong
      const isCurrentlyCorrect = currentWinnerId === correctWinnerId;
      
      logger.info(`[Re-settlement] Leg ${leg.id} - Settlement Check:`);
      logger.info(`  - Current Winner ID: ${currentWinnerId}`);
      logger.info(`  - Correct Winner ID: ${correctWinnerId}`);
      logger.info(`  - Is Currently Correct: ${isCurrentlyCorrect}`);
      
      // If settlement was wrong, plan recovery
      if (!isCurrentlyCorrect && currentWinnerId) {
        const wrongWinnerId = currentWinnerId;
        const wrongWinner = wrongWinnerId === makerId ? leg.maker : leg.taker;
        const wrongWinnerName = `${wrongWinner.firstName} ${wrongWinner.lastName}`;
        const currentBalance = Number(wrongWinner.wallet?.balance || 0);
        
        // Calculate won amount using actual stakes (total pot minus 5% commission)
        // IMPORTANT: During re-settlement, funds are in main balance, not locked
        const wonAmount = totalPot * 0.95; // Total pot minus 5% commission
        const recoverable = Math.min(wonAmount, currentBalance);

        if (recoverable > 0) {
          recoveryPlan.push({
            userId: wrongWinnerId,
            userName: wrongWinnerName,
            wrongWinAmount: wonAmount,
            currentBalance,
            recoverable,
          });
          
          totalRecovered += recoverable;
        }

        // Plan distribution to correct winner based on their original stake
        const correctWinner = correctWinnerId === makerId ? leg.maker : leg.taker;
        const correctWinnerName = `${correctWinner.firstName} ${correctWinner.lastName}`;
        const correctWinnerStake = correctWinnerId === makerId ? makerStake : takerStake;
        
        const existing = distributionPlan.find(d => d.userId === correctWinnerId);
        if (existing) {
          existing.stake += correctWinnerStake;
        } else {
          distributionPlan.push({
            userId: correctWinnerId,
            userName: correctWinnerName,
            stake: correctWinnerStake,
            share: 0, // Will be calculated after all legs
          });
        }
      }
    }

    // Calculate distribution shares based on stakes
    const totalStake = distributionPlan.reduce((sum, d) => sum + d.stake, 0);
    for (const plan of distributionPlan) {
      plan.share = totalStake > 0 ? (plan.stake / totalStake) * totalRecovered : 0;
    }

    // If no recovery needed, return early
    if (totalRecovered === 0 && distributionPlan.length === 0) {
      return res.json({
        success: true,
        message: 'No re-settlement needed - offer was settled correctly',
        data: {
          totalRecovered: 0,
          affectedUsers: 0,
        },
      });
    }

    // Execute all balance adjustments in transaction
    const result = await prisma.$transaction(async (tx) => {
      const transactions = [];

      // Step 1: Deduct from wrong winners
      for (const recovery of recoveryPlan) {
        if (recovery.recoverable > 0) {
          // Update wallet balance
          await tx.wallet.update({
            where: { userId: recovery.userId },
            data: { balance: { decrement: recovery.recoverable } },
          });
          
          // Create transaction record
          const wallet = await tx.wallet.findUnique({
            where: { userId: recovery.userId },
            select: { id: true, balance: true }
          });

          await tx.transaction.create({
            data: {
              userId: recovery.userId,
              walletId: wallet!.id,
              type: 'BET_PAYOUT', // Reversal
              amount: -recovery.recoverable,
              balanceBefore: Number(wallet!.balance) + recovery.recoverable,
              balanceAfter: Number(wallet!.balance),
              referenceId: offerId,
              referenceType: 'RE_SETTLEMENT',
              description: `Re-settlement recovery: Wrong winner correction`,
              status: 'COMPLETED',
            },
          });
          
          // Get user email for message sending
          const user = await tx.user.findUnique({
            where: { id: recovery.userId },
            select: { email: true },
          });

          transactions.push({
            userId: recovery.userId,
            userName: recovery.userName,
            userEmail: user?.email || '',
            type: 'DEDUCT',
            amount: recovery.recoverable,
            reason: 'Wrong winner - balance recovered',
          });
        }
      }

      // Step 2: Add to correct winners
      for (const distribution of distributionPlan) {
        if (distribution.share > 0) {
          // Update wallet balance
          await tx.wallet.update({
            where: { userId: distribution.userId },
            data: { balance: { increment: distribution.share } },
          });
          
          // Create transaction record
          const wallet = await tx.wallet.findUnique({
            where: { userId: distribution.userId },
            select: { id: true, balance: true }
          });

          await tx.transaction.create({
            data: {
              userId: distribution.userId,
              walletId: wallet!.id,
              type: 'BET_PAYOUT',
              amount: distribution.share,
              balanceBefore: Number(wallet!.balance) - distribution.share,
              balanceAfter: Number(wallet!.balance),
              referenceId: offerId,
              referenceType: 'RE_SETTLEMENT',
              description: `Re-settlement payout: Correct winner payment`,
              status: 'COMPLETED',
            },
          });
          
          // Get user email for message sending
          const user = await tx.user.findUnique({
            where: { id: distribution.userId },
            select: { email: true },
          });

          transactions.push({
            userId: distribution.userId,
            userName: distribution.userName,
            userEmail: user?.email || '',
            type: 'ADD',
            amount: distribution.share,
            reason: 'Correct winner - settlement correction',
          });
        }
      }

      // Update each bet leg individually with correct winner/loser
      for (const leg of offer.acceptLegs) {
        // For MATCH_WINNER, determine winner per-leg based on team IDs
        let legCorrectWinnerId: string;
        let legCorrectLoserId: string;
        
        if (optionKey === 'MATCH_WINNER') {
          // IMPORTANT: Convert to numbers for comparison with fallback logic
          let legMakerTeamId = Number((leg as any).makerTeamId);
          const winningTeamId = Number(correctOutcome);
          
          // FALLBACK: If leg's makerTeamId is null/NaN, use offer's or derive from side
          if (isNaN(legMakerTeamId) || legMakerTeamId === 0) {
            legMakerTeamId = Number((offer as any).makerTeamId);
            
            if (isNaN(legMakerTeamId) || legMakerTeamId === 0) {
              const sideUpper = (side || '').toUpperCase();
              const localId = Number((offer as any).localteamId);
              const visitorId = Number((offer as any).visitorteamId);
              
              if (sideUpper === 'LOCALTEAM' || sideUpper.includes('LOCAL') || sideUpper.includes('HOME')) {
                legMakerTeamId = localId;
              } else if (sideUpper === 'VISITORTEAM' || sideUpper.includes('VISITOR') || sideUpper.includes('AWAY')) {
                legMakerTeamId = visitorId;
              }
            }
          }
          
          const legMakerWins = winningTeamId === legMakerTeamId;
          legCorrectWinnerId = legMakerWins ? leg.makerUserId : leg.takerUserId;
          legCorrectLoserId = legMakerWins ? leg.takerUserId : leg.makerUserId;
        } else {
          legCorrectWinnerId = makerWins ? leg.makerUserId : leg.takerUserId;
          legCorrectLoserId = makerWins ? leg.takerUserId : leg.makerUserId;
        }
        
        await tx.betAcceptLeg.update({
          where: { id: leg.id },
          data: {
            winnerId: legCorrectWinnerId,
            loserId: legCorrectLoserId,
            actualValue: correctOutcome,
            settlementNote: `Re-settled with correct outcome: ${correctOutcome}. ${reason || 'Manual correction'}`,
          },
        });
      }

      // Create UserMessage records for affected users
      for (const transaction of transactions) {
        const messageContent = transaction.type === 'DEDUCT'
          ? `A bet re-settlement has been processed. $${transaction.amount.toFixed(2)} was recovered from your account due to incorrect settlement. The bet has been corrected based on the actual match outcome.`
          : `A bet re-settlement has been processed in your favor. $${transaction.amount.toFixed(2)} has been added to your account as the correct settlement payout.`;

        await tx.userMessage.create({
          data: {
            userId: transaction.userId,
            title: transaction.type === 'DEDUCT' 
              ? 'Balance Adjustment - Re-settlement' 
              : 'Balance Credited - Re-settlement',
            content: messageContent,
            type: transaction.type === 'DEDUCT' ? 'WARNING' : 'INFO',
            sentBy: 'system',
          },
        });
      }

      return {
        transactions,
        totalRecovered,
        totalDistributed: distributionPlan.reduce((sum, d) => sum + d.share, 0),
      };
    });

    // Messages already created in transaction above
    return res.json({
      success: true,
      message: 'Re-settlement completed successfully',
      data: {
        totalRecovered: result.totalRecovered,
        totalDistributed: result.totalDistributed,
        affectedUsers: result.transactions.length,
        transactions: result.transactions,
        recoveryPlan,
        distributionPlan,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to execute re-settlement',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Evaluate if maker/creator wins based on correct outcome
 * 
 * Maker creates offer with a side (OVER/UNDER/etc)
 * If actual outcome matches maker's bet, maker wins
 * Otherwise taker wins
 */
function evaluateOfferOutcome(
  optionKey: string,
  side: string,
  expectedValue: any,
  actualOutcome: number
): boolean {
  const expected = Number(expectedValue || 0);
  const sideUpper = side.toUpperCase();
  const key = optionKey.toUpperCase();
  
  // Maker bet OVER - wins if actual > expected
  if (sideUpper === 'OVER') {
    return actualOutcome > expected;
  }
  
  // Maker bet UNDER - wins if actual < expected
  if (sideUpper === 'UNDER') {
    return actualOutcome < expected;
  }
  
  // Maker bet EXACTLY - wins if actual === expected
  if (sideUpper === 'EXACTLY' || sideUpper === 'EXACT') {
    return actualOutcome === expected;
  }

  // Maker bet YES (for yes/no options)
  if (sideUpper === 'YES') {
    // Check what the option is about
    if (key.includes('OVER')) {
      return actualOutcome > expected;
    }
    if (key.includes('UNDER')) {
      return actualOutcome < expected;
    }
    if (key.includes('ODD')) {
      return actualOutcome % 2 === 1;
    }
    if (key.includes('EVEN')) {
      return actualOutcome % 2 === 0;
    }
    return true; // Generic YES bet
  }

  // Maker bet NO (opposite of yes)
  if (sideUpper === 'NO') {
    if (key.includes('OVER')) {
      return actualOutcome <= expected;
    }
    if (key.includes('UNDER')) {
      return actualOutcome >= expected;
    }
    if (key.includes('ODD')) {
      return actualOutcome % 2 === 0;
    }
    if (key.includes('EVEN')) {
      return actualOutcome % 2 === 1;
    }
    return false; // Generic NO bet
  }

  // Default fallback
  return false;
}

/**
 * POST /api/v1/re-settlement/refund
 * Full refund of a bet offer - returns all stakes to maker and takers
 * Handles both settled and unsettled (live) legs
 */
export const executeRefund = async (req: Request, res: Response) => {
  try {
    const { offerId, reason } = req.body;

    if (!offerId) {
      return res.status(400).json({
        success: false,
        message: 'Offer ID is required',
      });
    }

    // Fetch offer with all legs and user details
    const offer = await prisma.betOffer.findFirst({
      where: {
        OR: [
          { id: offerId },
          { publicId: offerId },
        ],
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
            wallet: true,
          },
        },
        acceptLegs: {
          include: {
            maker: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                wallet: true,
              },
            },
            taker: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                wallet: true,
              },
            },
          },
        },
      },
    });

    if (!offer) {
      return res.status(404).json({
        success: false,
        message: 'Bet offer not found',
      });
    }

    // Check if already refunded
    if (offer.status === 'refunded') {
      return res.status(400).json({
        success: false,
        message: 'This offer has already been refunded',
      });
    }

    // Calculate refund amounts
    const refundPlan: {
      userId: string;
      userName: string;
      amount: number;
      source: 'locked' | 'balance' | 'settlement_reversal';
      legId?: string;
    }[] = [];

    const affectedUsers = new Map<string, { refundTotal: number; userName: string }>();

    // Process each leg
    for (const leg of offer.acceptLegs) {
      const snap = safeParseJSON(leg.termsSnapshot);
      const makerStake = Number(snap.makerStake || leg.amount);
      const takerStake = Number(snap.takerStake || leg.amount);
      const makerName = `${leg.maker.firstName} ${leg.maker.lastName}`;
      const takerName = `${leg.taker.firstName} ${leg.taker.lastName}`;

      if (leg.status === 'settled') {
        // For settled legs, we need to reverse the settlement
        // Winner received: (makerStake + takerStake) * 0.95 (after 5% commission)
        // We need to:
        // 1. Deduct from winner's balance (what they won)
        // 2. Return original stakes to both maker and taker
        
        const winnerId = leg.winnerId;
        const loserId = leg.loserId;
        
        if (winnerId && loserId) {
          const totalPot = (makerStake + takerStake) * 0.95; // What winner received after commission
          const winnerStake = winnerId === leg.makerUserId ? makerStake : takerStake;
          const loserStake = winnerId === leg.makerUserId ? takerStake : makerStake;
          const winnerProfit = totalPot - winnerStake; // Winner got their stake back + profit
          
          // Winner needs to return: total pot (we'll give them back their stake)
          // Actually, winner gets: totalPot, so we recover totalPot and give each their stake
          
          // Record refund plan
          refundPlan.push({
            userId: leg.makerUserId,
            userName: makerName,
            amount: makerStake,
            source: 'settlement_reversal',
            legId: leg.id,
          });
          
          refundPlan.push({
            userId: leg.takerUserId,
            userName: takerName,
            amount: takerStake,
            source: 'settlement_reversal',
            legId: leg.id,
          });

          // Track totals
          const makerEntry = affectedUsers.get(leg.makerUserId) || { refundTotal: 0, userName: makerName };
          makerEntry.refundTotal += makerStake;
          affectedUsers.set(leg.makerUserId, makerEntry);

          const takerEntry = affectedUsers.get(leg.takerUserId) || { refundTotal: 0, userName: takerName };
          takerEntry.refundTotal += takerStake;
          affectedUsers.set(leg.takerUserId, takerEntry);
        }
      } else if (leg.status === 'live' || leg.status === 'matched') {
        // For live/matched legs, funds are in lockedBalance
        // Simply refund from locked back to balance
        
        refundPlan.push({
          userId: leg.makerUserId,
          userName: makerName,
          amount: makerStake,
          source: 'locked',
          legId: leg.id,
        });
        
        refundPlan.push({
          userId: leg.takerUserId,
          userName: takerName,
          amount: takerStake,
          source: 'locked',
          legId: leg.id,
        });

        // Track totals
        const makerEntry = affectedUsers.get(leg.makerUserId) || { refundTotal: 0, userName: makerName };
        makerEntry.refundTotal += makerStake;
        affectedUsers.set(leg.makerUserId, makerEntry);

        const takerEntry = affectedUsers.get(leg.takerUserId) || { refundTotal: 0, userName: takerName };
        takerEntry.refundTotal += takerStake;
        affectedUsers.set(leg.takerUserId, takerEntry);
      }
      // Cancelled legs don't need refund
    }

    // Handle any open (unmatched) amount on the offer
    const openAmount = Number(offer.amountOpen || 0);
    if (openAmount > 0 && (offer.status === 'open' || offer.status === 'partially_filled')) {
      const makerName = `${offer.user.firstName} ${offer.user.lastName}`;
      
      refundPlan.push({
        userId: offer.userId,
        userName: makerName,
        amount: openAmount,
        source: 'locked',
      });

      const makerEntry = affectedUsers.get(offer.userId) || { refundTotal: 0, userName: makerName };
      makerEntry.refundTotal += openAmount;
      affectedUsers.set(offer.userId, makerEntry);
    }

    if (refundPlan.length === 0) {
      return res.json({
        success: true,
        message: 'No refunds needed - offer has no active or settled legs',
        data: { totalRefunded: 0, affectedUsers: 0 },
      });
    }

    // Execute refunds in a transaction
    const result = await prisma.$transaction(async (tx) => {
      const transactionRecords: any[] = [];

      // Group refunds by user for efficiency
      const userRefunds = new Map<string, number>();
      const userSettlementReversals = new Map<string, { winnerId: string; amount: number; legId: string }[]>();

      for (const plan of refundPlan) {
        if (plan.source === 'locked') {
          // Refund from locked balance
          const current = userRefunds.get(plan.userId) || 0;
          userRefunds.set(plan.userId, current + plan.amount);
        } else if (plan.source === 'settlement_reversal') {
          // Track settlement reversals per user
          const existing = userSettlementReversals.get(plan.userId) || [];
          existing.push({ 
            winnerId: plan.userId, 
            amount: plan.amount, 
            legId: plan.legId! 
          });
          userSettlementReversals.set(plan.userId, existing);
        }
      }

      // Process locked balance refunds
      for (const [userId, amount] of userRefunds) {
        const wallet = await tx.wallet.findUnique({ where: { userId } });
        if (!wallet) continue;

        const currentLocked = Number(wallet.lockedBalance);
        const currentBalance = Number(wallet.balance);
        
        // Refund the lesser of locked balance or refund amount
        const actualRefund = Math.min(amount, currentLocked);
        
        if (actualRefund > 0) {
          await tx.wallet.update({
            where: { userId },
            data: {
              lockedBalance: { decrement: actualRefund },
              balance: { increment: actualRefund },
            },
          });

          await tx.transaction.create({
            data: {
              userId,
              walletId: wallet.id,
              type: 'ESCROW_RELEASE',
              amount: actualRefund,
              balanceBefore: currentBalance,
              balanceAfter: currentBalance + actualRefund,
              referenceId: offer.id,
              referenceType: 'BET_REFUND',
              description: `Bet offer refund: Locked balance returned`,
              status: 'COMPLETED',
            },
          });

          transactionRecords.push({
            userId,
            type: 'locked_refund',
            amount: actualRefund,
          });
        }
      }

      // Process settlement reversals (for settled legs)
      // We need to handle this carefully:
      // 1. Find the original winner of each leg
      // 2. Deduct from winner's current balance (if they have it)
      // 3. Add stake amounts back to both maker and taker
      
      const settledLegs = offer.acceptLegs.filter(l => l.status === 'settled');
      
      for (const leg of settledLegs) {
        const snap = safeParseJSON(leg.termsSnapshot);
        const makerStake = Number(snap.makerStake || leg.amount);
        const takerStake = Number(snap.takerStake || leg.amount);
        const totalPot = (makerStake + takerStake) * 0.95;
        
        const winnerId = leg.winnerId!;
        const loserId = leg.loserId!;
        
        // Get winner's wallet
        const winnerWallet = await tx.wallet.findUnique({ where: { userId: winnerId } });
        const loserWallet = await tx.wallet.findUnique({ where: { userId: loserId } });
        
        if (!winnerWallet || !loserWallet) continue;

        const winnerBalance = Number(winnerWallet.balance);
        
        // Try to recover from winner's balance (up to what they won)
        // Winner net gain was: totalPot - their stake
        // But for refund, we need to recover totalPot and return stakes to both
        const recoverable = Math.min(totalPot, winnerBalance);
        
        if (recoverable > 0) {
          // Deduct from winner
          await tx.wallet.update({
            where: { userId: winnerId },
            data: { balance: { decrement: recoverable } },
          });

          await tx.transaction.create({
            data: {
              userId: winnerId,
              walletId: winnerWallet.id,
              type: 'BET_PAYOUT',
              amount: -recoverable,
              balanceBefore: winnerBalance,
              balanceAfter: winnerBalance - recoverable,
              referenceId: leg.id,
              referenceType: 'BET_REFUND_RECOVERY',
              description: 'Bet refund: Settlement reversal - recovered funds',
              status: 'COMPLETED',
            },
          });

          // Distribute recovered amount proportionally as refund
          const makerShare = (makerStake / (makerStake + takerStake)) * recoverable;
          const takerShare = recoverable - makerShare;

          // Add to maker
          const makerWallet = winnerId === leg.makerUserId ? winnerWallet : loserWallet;
          const makerCurrentBalance = Number(makerWallet.balance) - (winnerId === leg.makerUserId ? recoverable : 0);
          
          if (makerShare > 0) {
            await tx.wallet.update({
              where: { userId: leg.makerUserId },
              data: { balance: { increment: makerShare } },
            });

            await tx.transaction.create({
              data: {
                userId: leg.makerUserId,
                walletId: makerWallet.id,
                type: 'BET_PAYOUT',
                amount: makerShare,
                balanceBefore: makerCurrentBalance,
                balanceAfter: makerCurrentBalance + makerShare,
                referenceId: leg.id,
                referenceType: 'BET_REFUND',
                description: 'Bet refund: Original stake returned',
                status: 'COMPLETED',
              },
            });

            transactionRecords.push({
              userId: leg.makerUserId,
              type: 'settlement_refund',
              amount: makerShare,
            });
          }

          // Add to taker  
          const takerWallet = winnerId === leg.takerUserId ? winnerWallet : loserWallet;
          const takerCurrentBalance = Number(takerWallet.balance) - (winnerId === leg.takerUserId ? recoverable : 0);
          
          if (takerShare > 0) {
            await tx.wallet.update({
              where: { userId: leg.takerUserId },
              data: { balance: { increment: takerShare } },
            });

            await tx.transaction.create({
              data: {
                userId: leg.takerUserId,
                walletId: takerWallet.id,
                type: 'BET_PAYOUT',
                amount: takerShare,
                balanceBefore: takerCurrentBalance,
                balanceAfter: takerCurrentBalance + takerShare,
                referenceId: leg.id,
                referenceType: 'BET_REFUND',
                description: 'Bet refund: Original stake returned',
                status: 'COMPLETED',
              },
            });

            transactionRecords.push({
              userId: leg.takerUserId,
              type: 'settlement_refund',
              amount: takerShare,
            });
          }
        }
      }

      // Update all legs to 'refunded' status
      await tx.betAcceptLeg.updateMany({
        where: { offerId: offer.id },
        data: {
          status: 'refunded',
          settlementNote: `Refunded by admin${reason ? `: ${reason}` : ''}`,
        },
      });

      // Update offer status
      await tx.betOffer.update({
        where: { id: offer.id },
        data: {
          status: 'refunded',
          amountOpen: 0,
        },
      });

      // Create user messages for all affected users
      for (const [userId, data] of affectedUsers) {
        if (data.refundTotal > 0) {
          await tx.userMessage.create({
            data: {
              userId,
              title: 'Bet Refund Processed',
              content: `Your bet has been refunded by admin. $${data.refundTotal.toFixed(2)} has been returned to your account.${reason ? ` Reason: ${reason}` : ''}`,
              type: 'INFO',
              sentBy: 'system',
            },
          });
        }
      }

      return {
        transactionRecords,
        totalRefunded: Array.from(affectedUsers.values()).reduce((sum, u) => sum + u.refundTotal, 0),
      };
    }, {
      isolationLevel: 'Serializable',
      timeout: 30000,
    });

    logger.info(`[Refund] Completed for offer ${offer.publicId}: ${result.totalRefunded} refunded to ${affectedUsers.size} users`);

    return res.json({
      success: true,
      message: 'Refund completed successfully',
      data: {
        offerId: offer.publicId,
        totalRefunded: result.totalRefunded,
        affectedUsers: affectedUsers.size,
        refundDetails: Array.from(affectedUsers.entries()).map(([userId, data]) => ({
          userId,
          userName: data.userName,
          amount: data.refundTotal,
        })),
      },
    });
  } catch (error) {
    logger.error('[Refund] Error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to execute refund',
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};

/**
 * Helper function to safely parse JSON
 */
function safeParseJSON(raw: string | null | undefined): any {
  try {
    return JSON.parse(raw || '{}');
  } catch {
    return {};
  }
}

/**
 * Send re-settlement notifications to affected users via bara11-partners
 */
async function sendReSettlementNotifications(
  transactions: any[],
  offerId: string
): Promise<void> {
  const partnersApiUrl = process.env.PARTNERS_API_URL || 'http://localhost:3000';
  const apiKey = process.env.PARTNERS_API_KEY || 'bara11-backend-secret-key';

  for (const txn of transactions) {
    try {
      const messageContent = txn.type === 'DEDUCT'
        ? `A bet re-settlement has been processed. $${txn.amount.toFixed(2)} was recovered from your account due to an incorrect settlement. Offer ID: ${offerId.substring(0, 8)}...`
        : `A bet re-settlement has been processed in your favor. $${txn.amount.toFixed(2)} has been added to your account. Offer ID: ${offerId.substring(0, 8)}...`;

      await fetch(`${partnersApiUrl}/api/admin/send-message`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({
          userEmail: txn.userId, // Will need to map to partner user
          type: 'SYSTEM_ALERT',
          title: txn.type === 'DEDUCT' ? 'Balance Adjustment - Re-settlement' : 'Balance Credited - Re-settlement',
          content: messageContent,
          amount: txn.type === 'ADD' ? txn.amount : null,
        }),
      });
    } catch (err) {
    }
  }
}

