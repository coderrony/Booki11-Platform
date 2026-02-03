/**
 * Manual Settlement Controller
 * 
 * Purpose: Provide endpoints for manual settlement of bet legs
 * when automatic settlement fails or for dispute resolution.
 * 
 * Security: Only accessible from bara11-partners admin panel
 * All actions are logged for audit trail
 */

import { Request, Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { EscrowService } from '../services/payments/escrowService';
import logger from '../utils/logger';
import { getIO } from '../realtime/io';
import { getSettlementProgress } from '../services/offers/settlementService';

const COMMISSION_RATE = Number(process.env.COMMISSION_RATE || 0.05);

function roundTo2(x: number): number {
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

/**
 * Get legs that are stuck in 'live' status for manual review
 * Supports filtering by fixtureId, innings, optionKey, status, and search
 * Includes pagination support
 */
export async function getPendingManualSettlement(req: Request, res: Response): Promise<void> {
  try {
    const { 
      fixtureId, 
      innings, 
      optionKey, 
      status = 'live',
      page = '1',
      limit = '20',
      search = ''
    } = req.query;
    
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(100, Math.max(1, Number(limit))); // Cap at 100
    const skip = (pageNum - 1) * limitNum;
    const searchTerm = String(search).trim().toLowerCase();
    
    const where: any = { status: String(status) };
    
    // Build offer filter conditions
    const offerWhere: any = {};
    if (fixtureId) {
      offerWhere.fixtureId = Number(fixtureId);
    }
    if (innings) {
      offerWhere.innings = Number(innings);
    }
    if (optionKey) {
      offerWhere.optionKey = String(optionKey);
    }
    
    if (Object.keys(offerWhere).length > 0) {
      where.offer = offerWhere;
    }
    
    // Add search filter for bet ID, user email, or user name
    if (searchTerm) {
      where.OR = [
        { id: { contains: searchTerm } },
        { maker: { email: { contains: searchTerm } } },
        { maker: { firstName: { contains: searchTerm } } },
        { maker: { lastName: { contains: searchTerm } } },
        { taker: { email: { contains: searchTerm } } },
        { taker: { firstName: { contains: searchTerm } } },
        { taker: { lastName: { contains: searchTerm } } }
      ];
    }
    
    // Get total count for pagination
    const total = await prisma.betAcceptLeg.count({ where });
    
    // Get paginated legs
    const legs = await prisma.betAcceptLeg.findMany({
      where,
      include: {
        offer: true,
        maker: { select: { id: true, firstName: true, lastName: true, email: true } },
        taker: { select: { id: true, firstName: true, lastName: true, email: true } }
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum
    });
    
    // Calculate age for each leg
    const withAge = legs.map(leg => ({
      ...leg,
      ageMinutes: Math.floor((Date.now() - leg.createdAt.getTime()) / 60000),
      amount: (leg.amount as any)?.toNumber?.() || Number(leg.amount)
    }));
    
    
    res.json({
      success: true,
      data: withAge,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
        hasMore: skip + legs.length < total
      }
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending settlements'
    });
  }
}

/**
 * Manually settle a specific bet leg
 * 
 * Required body params:
 * - legId: string
 * - winnerId: string (must be either makerUserId or takerUserId)
 * - actualValue: number (actual runs for audit)
 * - reason: string (reason for manual settlement)
 * - adminId: string (bara11-partners admin ID)
 */
export async function manuallySettleLeg(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { legId, winnerId, actualValue, reason, adminId } = req.body;
    
    // Validation - actualValue and reason are optional
    if (!legId || !winnerId || !adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: legId, winnerId, adminId'
      });
      return;
    }
    
    
    // Fetch leg
    const leg = await prisma.betAcceptLeg.findUnique({
      where: { id: legId },
      include: {
        offer: true,
        maker: true,
        taker: true
      }
    });
    
    if (!leg) {
      res.status(404).json({
        success: false,
        message: 'Bet leg not found'
      });
      return;
    }
    
    // Check if already settled
    if (leg.status === 'settled') {
      res.status(400).json({
        success: false,
        message: 'Leg already settled',
        data: {
          settledAt: leg.settledAt,
          winnerId: leg.winnerId
        }
      });
      return;
    }
    
    // Validate winnerId is one of the participants
    if (winnerId !== leg.makerUserId && winnerId !== leg.takerUserId) {
      res.status(400).json({
        success: false,
        message: 'Winner must be either maker or taker'
      });
      return;
    }
    
    const loserId = winnerId === leg.makerUserId ? leg.takerUserId : leg.makerUserId;
    const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
    
    // ✅ ESCROW VALIDATION: Check if users have sufficient locked balance
    const [makerWallet, takerWallet] = await Promise.all([
      prisma.wallet.findUnique({ where: { userId: leg.makerUserId } }),
      prisma.wallet.findUnique({ where: { userId: leg.takerUserId } })
    ]);
    
    if (!makerWallet || !takerWallet) {
      res.status(404).json({
        success: false,
        message: 'User wallet not found'
      });
      return;
    }
    
    const makerLocked = makerWallet.lockedBalance.toNumber();
    const takerLocked = takerWallet.lockedBalance.toNumber();
    
    // Check if bets have proper escrow (at least one user should have locked balance)
    const hasEscrow = makerLocked >= amount || takerLocked >= amount;
    
    // Release escrow
    let escrowSuccess = false;
    try {
      await EscrowService.releaseEscrowCoins(loserId, winnerId, amount, leg.id, 'MANUAL_SETTLEMENT');
      await EscrowService.releaseEscrowCoins(winnerId, winnerId, amount, leg.id, 'MANUAL_SETTLEMENT');
      escrowSuccess = true;
    } catch (escrowError: any) {
      // ✅ FORCE SETTLEMENT: If escrow fails but bet is valid, try direct transfer
      if (!hasEscrow) {
        // Old bets without escrow - recommend refund instead
        res.status(400).json({
          success: false,
          message: 'This is an old bet without escrow funds. Please use "Refund" instead of settlement.',
          code: 'NO_ESCROW_FUNDS'
        });
        return;
      }
      
      // Try force settlement with available locked balance
      try {
        await prisma.$transaction(async (tx) => {
          const winnerLocked = winnerId === leg.makerUserId ? makerLocked : takerLocked;
          const loserLocked = winnerId === leg.makerUserId ? takerLocked : makerLocked;
          
          const winnerStakeRelease = Math.min(amount, winnerLocked);
          const loserStakeFromLocked = Math.min(amount, loserLocked);
          const totalPayout = winnerStakeRelease + loserStakeFromLocked;
          
          // Update loser wallet
          if (loserStakeFromLocked > 0) {
            await tx.wallet.update({
              where: { userId: loserId },
              data: { lockedBalance: { decrement: loserStakeFromLocked } }
            });
          }
          
          // Update winner wallet
          if (winnerStakeRelease > 0) {
            await tx.wallet.update({
              where: { userId: winnerId },
              data: { lockedBalance: { decrement: winnerStakeRelease } }
            });
          }
          
          await tx.wallet.update({
            where: { userId: winnerId },
            data: { balance: { increment: totalPayout } }
          });
        });
        
        escrowSuccess = true;
      } catch (forceError: any) {
        res.status(500).json({
          success: false,
          message: 'Failed to release escrow: ' + forceError?.message
        });
        return;
      }
    }
    
    if (!escrowSuccess) {
      res.status(500).json({
        success: false,
        message: 'Settlement failed - escrow release unsuccessful'
      });
      return;
    }
    
    // ✅ CRITICAL FIX: Calculate commission based on LOSER'S actual stake
    // leg.amount = taker's stake, but maker's stake might be different
    // Extract both stakes from termsSnapshot to calculate correct commission
    const termsData = typeof leg.termsSnapshot === 'string' 
      ? JSON.parse(leg.termsSnapshot || '{}') 
      : leg.termsSnapshot || {};
    
    const makerStake = Number(termsData.makerStake || amount);
    const takerStake = Number(termsData.takerStake || amount);
    
    // Determine loser's actual stake
    const makerIsWinner = leg.maker.id === winnerId;
    const loserStake = makerIsWinner ? takerStake : makerStake;
    
    // Commission = 5% of loser's stake (profit)
    const commission = roundTo2(loserStake * COMMISSION_RATE);
    
    
    try {
      await prisma.$transaction(async (tx) => {
        const w = await tx.wallet.findUnique({ where: { userId: winnerId } });
        if (!w) throw new Error('Winner wallet not found');
        
        const currentBalance = w.balance.toNumber();
        const afterBalance = Math.max(0, currentBalance - commission);
        
        await tx.wallet.update({ 
          where: { userId: winnerId }, 
          data: { balance: afterBalance } 
        });
        
        await tx.transaction.create({
          data: {
            userId: winnerId,
            walletId: w.id,
            type: 'COMMISSION',
            amount: -commission,
            balanceBefore: currentBalance,
            balanceAfter: afterBalance,
            referenceId: leg.id,
            referenceType: 'MANUAL_SETTLEMENT_COMMISSION',
            description: `Manual settlement commission (Admin: ${adminId})`,
            status: 'COMPLETED',
          },
        });
        
        // Update leg with settlement data
        await tx.betAcceptLeg.update({
          where: { id: leg.id },
          data: {
            status: 'settled',
            settledAt: new Date(),
            winnerId,
            loserId,
            actualValue: actualValue !== undefined ? actualValue : null,
            commission,
            settlementNote: `Manual settlement by admin ${adminId}: ${reason || 'No reason provided'}`
          }
        });
      });
      
      
      // Send notifications
      try {
        const io = getIO();
        const netPayout = (amount * 2) - commission;
        
        io.to(`user_${winnerId}`).emit('bet:settled', {
          legId,
          result: 'won',
          stake: amount,
          totalPot: amount * 2,
          commission,
          netPayout,
          actualValue,
          manual: true,
          timestamp: new Date().toISOString()
        });
        
        io.to(`user_${loserId}`).emit('bet:settled', {
          legId,
          result: 'lost',
          stake: amount,
          actualValue,
          manual: true,
          timestamp: new Date().toISOString()
        });
        
        // Send balance updates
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
      } catch (notifError) {
      }
      
      res.json({
        success: true,
        message: 'Leg settled manually',
        data: {
          legId,
          winnerId,
          loserId,
          commission,
          actualValue
        }
      });
      
    } catch (txError: any) {
      res.status(500).json({
        success: false,
        message: 'Settlement transaction failed: ' + txError?.message
      });
    }
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Manual settlement failed'
    });
  }
}

/**
 * Cancel a bet leg and refund both users (for disputes or errors)
 */
export async function cancelLegManually(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { legId, reason, adminId } = req.body;
    
    // Validation - reason is optional
    if (!legId || !adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: legId, adminId'
      });
      return;
    }
    
    const leg = await prisma.betAcceptLeg.findUnique({
      where: { id: legId },
      include: { offer: true }
    });
    
    if (!leg) {
      res.status(404).json({
        success: false,
        message: 'Leg not found'
      });
      return;
    }
    
    if (leg.status !== 'live') {
      res.status(400).json({
        success: false,
        message: 'Only live legs can be cancelled'
      });
      return;
    }
    
    const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
    
    
    // Refund both users
    await EscrowService.releaseEscrowCoins(
      leg.makerUserId, leg.makerUserId, amount, leg.id, 'MANUAL_REFUND'
    );
    await EscrowService.releaseEscrowCoins(
      leg.takerUserId, leg.takerUserId, amount, leg.id, 'MANUAL_REFUND'
    );
    
    // Update leg status
    await prisma.betAcceptLeg.update({
      where: { id: legId },
      data: {
        status: 'cancelled',
        settledAt: new Date(),
        settlementNote: `Manually cancelled by admin ${adminId}: ${reason || 'No reason provided'}`
      }
    });
    
    // Update bet offer status to indicate refund
    await prisma.betOffer.update({
      where: { id: leg.offerId },
      data: { status: 'refunded' }
    }).catch(() => {
      // Ignore error if offer doesn't exist or already updated
    });
    
    
    // Send notifications
    try {
      const io = getIO();
      
      io.to(`user_${leg.makerUserId}`).emit('bet:cancelled', {
        legId,
        reason: 'Cancelled by administrator',
        refund: amount
      });
      
      io.to(`user_${leg.takerUserId}`).emit('bet:cancelled', {
        legId,
        reason: 'Cancelled by administrator',
        refund: amount
      });
      
      // Send balance updates
      const [makerWallet, takerWallet] = await Promise.all([
        prisma.wallet.findUnique({ where: { userId: leg.makerUserId } }),
        prisma.wallet.findUnique({ where: { userId: leg.takerUserId } })
      ]);
      
      if (makerWallet) {
        io.to(`user_${leg.makerUserId}`).emit('balance_updated', {
          balance: makerWallet.balance.toNumber(),
          lockedBalance: makerWallet.lockedBalance.toNumber()
        });
      }
      
      if (takerWallet) {
        io.to(`user_${leg.takerUserId}`).emit('balance_updated', {
          balance: takerWallet.balance.toNumber(),
          lockedBalance: takerWallet.lockedBalance.toNumber()
        });
      }
    } catch (notifError) {
    }
    
    res.json({
      success: true,
      message: 'Leg cancelled and users refunded'
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel leg'
    });
  }
}

/**
 * Get settlement statistics for monitoring
 * Fixed: Now properly calculates stats for display in dashboard
 */
export async function getSettlementStats(req: Request, res: Response): Promise<void> {
  try {
    // Get settled bets count for today (last 24 hours)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const [settledToday, totalLive, stuckLegs] = await Promise.all([
      // Settled bets today
      prisma.betAcceptLeg.count({
        where: { 
          status: 'settled',
          settledAt: { gte: today }
        }
      }),
      // All unsettled (live) bets - total count for pending
      prisma.betAcceptLeg.count({
        where: { status: 'live' }
      }),
      // Stuck bets (live for > 1 hour)
      prisma.betAcceptLeg.count({
        where: {
          status: 'live',
          createdAt: { lt: new Date(Date.now() - 60 * 60 * 1000) }
        }
      })
    ]);
    
    // Calculate settlement rate based on all time data
    const [totalSettled, totalBets] = await Promise.all([
      prisma.betAcceptLeg.count({ where: { status: 'settled' } }),
      prisma.betAcceptLeg.count({ where: { status: { in: ['settled', 'cancelled', 'live'] } } })
    ]);
    
    const settlementRate = totalBets > 0 
      ? ((totalSettled / totalBets) * 100).toFixed(2) + '%' 
      : '0%';
    
    res.json({
      success: true,
      data: {
        total: totalBets,
        settled: settledToday,
        live: totalLive,
        cancelled: 0, // Not needed for display
        stuckLegs,
        settlementRate,
        period: 'Today'
      }
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to get settlement stats'
    });
  }
}

/**
 * Get fixtures with unsettled bets for dropdown selection
 * Supports time range filtering
 */
export async function getFixturesWithUnsettledBets(req: Request, res: Response): Promise<void> {
  try {
    const { timeRange = 'all' } = req.query;
    
    // Calculate time filter
    let createdAfter: Date | undefined;
    const now = Date.now();
    
    switch (timeRange) {
      case '24h':
        createdAfter = new Date(now - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        createdAfter = new Date(now - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        createdAfter = new Date(now - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'all':
      default:
        createdAfter = undefined;
        break;
    }
    
    // Build where clause
    const where: any = { status: 'live' };
    if (createdAfter) {
      where.createdAt = { gte: createdAfter };
    }
    
    // Get all fixtures that have live bet legs
    const fixturesWithBets = await prisma.betAcceptLeg.findMany({
      where,
      include: {
        offer: {
          select: {
            fixtureId: true,
            innings: true,
            localteamName: true,
            visitorteamName: true,
            createdAt: true
          }
        }
      },
      distinct: ['offerId']
    });
    
    // Group by fixture and get fixture details
    const fixtureMap = new Map<number, any>();
    
    for (const leg of fixturesWithBets) {
      const fixtureId = leg.offer.fixtureId;
      if (!fixtureMap.has(fixtureId)) {
        fixtureMap.set(fixtureId, {
          fixtureId,
          localteamName: leg.offer.localteamName || 'Team A',
          visitorteamName: leg.offer.visitorteamName || 'Team B',
          matchName: `${leg.offer.localteamName || 'Team A'} vs ${leg.offer.visitorteamName || 'Team B'}`,
          unsettledCount: 0,
          createdAt: leg.offer.createdAt
        });
      }
      const fixture = fixtureMap.get(fixtureId);
      fixture.unsettledCount += 1;
    }
    
    const fixtures = Array.from(fixtureMap.values())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    
    res.json({
      success: true,
      data: fixtures,
      timeRange
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch fixtures'
    });
  }
}

/**
 * Get available options for a specific fixture and innings
 */
export async function getAvailableOptions(req: Request, res: Response): Promise<void> {
  try {
    const { fixtureId, innings } = req.query;
    
    if (!fixtureId || !innings) {
      res.status(400).json({
        success: false,
        message: 'fixtureId and innings are required'
      });
      return;
    }
    
    // Get distinct option keys for this fixture and innings
    const offers = await prisma.betOffer.findMany({
      where: {
        fixtureId: Number(fixtureId),
        innings: Number(innings)
      },
      select: {
        optionKey: true,
        side: true
      },
      distinct: ['optionKey']
    });
    
    // Group by optionKey
    const optionsMap = new Map<string, any>();
    
    for (const offer of offers) {
      if (!optionsMap.has(offer.optionKey)) {
        optionsMap.set(offer.optionKey, {
          optionKey: offer.optionKey,
          label: formatOptionLabel(offer.optionKey)
        });
      }
    }
    
    const options = Array.from(optionsMap.values());
    
    res.json({
      success: true,
      data: options
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch options'
    });
  }
}

/**
 * Format option key to readable label
 */
function formatOptionLabel(optionKey: string): string {
  // Handle OVER_TOTAL-{"over":1} format (single over total)
  if (optionKey.startsWith('OVER_TOTAL-')) {
    try {
      const jsonPart = optionKey.replace('OVER_TOTAL-', '');
      const parsed = JSON.parse(jsonPart);
      if (parsed.over !== undefined) {
        return `Over ${parsed.over} - Total Runs`;
      }
    } catch {
      return 'Over Total';
    }
  }
  
  // Handle MULTI_OVER_TOTAL-{"end":6,"start":1} format
  if (optionKey.startsWith('MULTI_OVER_TOTAL-')) {
    try {
      const jsonPart = optionKey.replace('MULTI_OVER_TOTAL-', '');
      const parsed = JSON.parse(jsonPart);
      return `Multi Over Total (${parsed.start}-${parsed.end})`;
    } catch {
      return 'Multi Over Total';
    }
  }
  
  // Handle OVER_0_6 format (range)
  if (optionKey.startsWith('OVER_') && optionKey.includes('_')) {
    const parts = optionKey.replace('OVER_', '').split('_');
    if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
      return `Over ${parts[0]}-${parts[1]}`;
    }
  }
  
  // Handle MATCH_WINNER
  if (optionKey === 'MATCH_WINNER') {
    return 'Match Winner';
  }
  
  // Handle INNINGS_RUNS
  if (optionKey === 'INNINGS_RUNS') {
    return 'Innings Total Runs';
  }
  
  // Default: capitalize and add spaces
  return optionKey
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Check if old matched bets have proper escrow locked
 * Old bets (created before escrow fix) won't have locked balance
 */
async function validateEscrowForBets(legs: any[]): Promise<{ valid: boolean; details: any }> {
  const sampleSize = Math.min(5, legs.length);
  const sample = legs.slice(0, sampleSize);
  
  let hasEscrow = 0;
  let noEscrow = 0;
  
  for (const leg of sample) {
    const amount = (leg.amount as any)?.toNumber?.() || Number(leg.amount);
    const [makerWallet, takerWallet] = await Promise.all([
      prisma.wallet.findUnique({ where: { userId: leg.makerUserId } }),
      prisma.wallet.findUnique({ where: { userId: leg.takerUserId } })
    ]);
    
    const makerLocked = makerWallet?.lockedBalance?.toNumber?.() || 0;
    const takerLocked = takerWallet?.lockedBalance?.toNumber?.() || 0;
    
    if (makerLocked >= amount || takerLocked >= amount) {
      hasEscrow++;
    } else {
      noEscrow++;
    }
  }
  
  return {
    valid: hasEscrow > 0,
    details: {
      sampleSize,
      hasEscrow,
      noEscrow,
      recommendation: noEscrow === sampleSize 
        ? 'ALL_REFUND' 
        : hasEscrow === sampleSize 
        ? 'CAN_SETTLE' 
        : 'MIXED'
    }
  };
}

/**
 * Bulk settle all bets for a specific option
 * This is much more efficient than settling each bet individually
 */
export async function bulkSettleByOption(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { fixtureId, innings, optionKey, actualValue, reason, adminId, forceSettle } = req.body;
    
    // Validation - reason is optional
    if (!fixtureId || !innings || !optionKey || actualValue === undefined || !adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: fixtureId, innings, optionKey, actualValue, adminId'
      });
      return;
    }
    
    
    // ✅ IMPROVED: Get all unsettled bet legs for this innings/fixture
    // Include both 'live' and 'matched' status
    const allLegsForInnings = await prisma.betAcceptLeg.findMany({
      where: {
        status: { in: ['live', 'matched'] }, // ✅ Include matched bets too
        offer: {
          fixtureId: Number(fixtureId),
          innings: Number(innings)
        }
      },
      include: {
        offer: true,
        maker: true,
        taker: true
      }
    });
    
    // ✅ CRITICAL: Filter legs by optionKey with flexible matching
    // Handle MULTI_OVER_TOTAL-{"start":1,"end":15} vs MULTI_OVER_TOTAL-{"start":1,"end":15,"innings":2}
    const legs = allLegsForInnings.filter(leg => {
      const legOptionKey = leg.offer.optionKey;
      
      // Exact match - use directly
      if (legOptionKey === optionKey) {
        return true;
      }
      
      // For MULTI_OVER_TOTAL, match based on start/end (ignore innings in key)
      if (optionKey.startsWith('MULTI_OVER_TOTAL-') && legOptionKey.startsWith('MULTI_OVER_TOTAL-')) {
        try {
          const queryMeta = JSON.parse(optionKey.replace('MULTI_OVER_TOTAL-', ''));
          const legMeta = JSON.parse(legOptionKey.replace('MULTI_OVER_TOTAL-', ''));
          
          // Match if start and end are the same
          return queryMeta.start === legMeta.start && queryMeta.end === legMeta.end;
        } catch (e) {
          return false;
        }
      }
      
      // For OVER_TOTAL, match based on over number (ignore innings)
      if (optionKey.startsWith('OVER_TOTAL-') && legOptionKey.startsWith('OVER_TOTAL-')) {
        try {
          const queryMeta = JSON.parse(optionKey.replace('OVER_TOTAL-', ''));
          const legMeta = JSON.parse(legOptionKey.replace('OVER_TOTAL-', ''));
          
          return queryMeta.over === legMeta.over;
        } catch (e) {
          return false;
        }
      }
      
      // For FIRST_OVER_TOTAL, match ignoring innings
      if ((optionKey === 'FIRST_OVER_TOTAL' || optionKey.startsWith('FIRST_OVER_TOTAL-')) && 
          (legOptionKey === 'FIRST_OVER_TOTAL' || legOptionKey.startsWith('FIRST_OVER_TOTAL-'))) {
        return true;
      }
      
      return false;
    });
    
    
    if (legs.length === 0) {
      res.status(404).json({
        success: false,
        message: `No live bets found for this option. Query: ${optionKey}, Available: ${allLegsForInnings.map(l => l.offer.optionKey).join(', ')}`
      });
      return;
    }
    
    
    // ✅ ESCROW VALIDATION: Check if bets have proper escrow locked
    // This prevents settling old bets that don't have funds locked
    if (!forceSettle) {
      const escrowCheck = await validateEscrowForBets(legs);
      
      
      if (escrowCheck.details.recommendation === 'ALL_REFUND') {
        
        res.status(400).json({
          success: false,
          message: 'These bets do not have escrow funds locked. They were created before the escrow system was fixed. Please use "Refund All Bets" instead of settlement.',
          code: 'NO_ESCROW_FUNDS',
          data: {
            totalBets: legs.length,
            recommendation: 'REFUND',
            details: escrowCheck.details
          }
        });
        return;
      }
      
      if (escrowCheck.details.recommendation === 'MIXED') {
      }
    }
    
    // ✅ DEBUG: Check if optionKey matches exactly
    const optionKeyMismatches = legs.filter(l => l.offer.optionKey !== optionKey);
    if (optionKeyMismatches.length > 0) {
    }
    
    try {
      let results: any[] = [];
      
      // Check if this is a MATCH_WINNER option
      if (optionKey === 'MATCH_WINNER') {
        // Validate actualValue is provided
        if (actualValue === null || actualValue === undefined || actualValue === '') {
          res.status(400).json({
            success: false,
            message: 'Please select winning team for Match Winner settlement'
          });
          return;
        }
        
        
        // Get fixture to determine team IDs
        let fixture;
        try {
          fixture = await prisma.fixture.findUnique({
            where: { id: Number(fixtureId) }
          });
        } catch (fixtureError: any) {
        }
        
        if (!fixture) {
          // Fixture not in database - try to extract team IDs from bet legs
          
          // Extract team IDs from the first bet leg's termsSnapshot
          let localteamId: number | null = null;
          let visitorteamId: number | null = null;
          
          if (legs.length > 0) {
            try {
              // Get all unique team IDs from bet legs
              const teamIds = new Set<number>();
              for (const leg of legs) {
                const terms = JSON.parse(leg.termsSnapshot || '{}');
                if (terms.expectedValue) {
                  teamIds.add(Number(terms.expectedValue));
                }
              }
              
              // If we have exactly 2 unique team IDs, use them
              const uniqueTeamIds = Array.from(teamIds);
              if (uniqueTeamIds.length === 2) {
                localteamId = uniqueTeamIds[0] ?? null;
                visitorteamId = uniqueTeamIds[1] ?? null;
              } else if (uniqueTeamIds.length === 1) {
                // Only one team bet on - use it as one team
                localteamId = uniqueTeamIds[0] ?? null;
              }
              
            } catch (parseError) {
            }
          }
          
          // Determine winner team ID
          let winnerTeamId: number;
          
          if (actualValue === 'localteam' || actualValue === 'home') {
            if (!localteamId) {
              res.status(400).json({
                success: false,
                message: 'Cannot determine local team ID from bets. Try selecting by team ID.'
              });
              return;
            }
            winnerTeamId = localteamId;
          } else if (actualValue === 'visitorteam' || actualValue === 'away') {
            // Special case: if only one team ID extracted, the other team is the opposite
            // In P2P betting: maker bets on team A, taker automatically bets on team B
            // If we only have team A's ID, and admin selects "visitor team", 
            // it means the opposite team (not in our extracted IDs) won
            // So we use a special marker: -999 to indicate "opposite team wins"
            if (!visitorteamId && localteamId) {
              winnerTeamId = -999; // Special value indicating "opposite team wins"
            } else if (visitorteamId) {
              winnerTeamId = visitorteamId;
            } else {
              res.status(400).json({
                success: false,
                message: 'Cannot determine any team ID from bets.'
              });
              return;
            }
          } else {
            // Direct team ID provided
            winnerTeamId = Number(actualValue);
          
          if (isNaN(winnerTeamId)) {
            res.status(400).json({
              success: false,
                message: 'Invalid team selection. Please provide valid team ID.'
            });
            return;
            }
          }
          
          
          const { settleMatchWinner } = require('../services/offers/settlementService');
          results = await settleMatchWinner(Number(fixtureId), winnerTeamId);
        } else {
          // Determine winning team ID from selection
          let winnerTeamId: number;
          if (actualValue === 'localteam' || actualValue === 'home') {
            winnerTeamId = fixture.localteamId;
          } else if (actualValue === 'visitorteam' || actualValue === 'away') {
            winnerTeamId = fixture.visitorteamId;
          } else {
            // If number passed, use it directly
            winnerTeamId = Number(actualValue);
          }
          
          // Validate winnerTeamId
          if (!winnerTeamId || isNaN(winnerTeamId)) {
            res.status(400).json({
              success: false,
              message: 'Invalid winning team selection. Please try again.'
            });
            return;
          }
          
          
          const { settleMatchWinner } = require('../services/offers/settlementService');
          results = await settleMatchWinner(Number(fixtureId), winnerTeamId);
        }
      } else {
        // For over/under options, use regular settlement
        
        const { settleOverUnderOption } = require('../services/offers/settlementService');
        results = await settleOverUnderOption(
          Number(fixtureId),
          Number(innings),
          String(optionKey),
          Number(actualValue),
          legs // ✅ CRITICAL: Pass pre-filtered legs
        );
      }
      
      
      // Update settlement notes for audit trail
      if (results.length > 0) {
        await prisma.betAcceptLeg.updateMany({
          where: {
            id: { in: results.map((r: any) => r.legId) }
          },
          data: {
            settlementNote: `Bulk manual settlement by admin ${adminId}: ${reason || 'No reason provided'}`
          }
        });
      }
      
      // ✅ Broadcast settlement completion to admin panel for auto-refresh
      try {
        const io = getIO();
        io.emit('settlement:completed', {
          fixtureId: Number(fixtureId),
          innings: Number(innings),
          optionKey: String(optionKey),
          settledCount: results.length,
          actualValue,
          timestamp: new Date().toISOString()
        });
        
      } catch (broadcastError: any) {
      }
      
      res.json({
        success: true,
        message: `Successfully settled ${results.length} bets`,
        data: {
          settledCount: results.length,
          fixtureId,
          innings,
          optionKey,
          actualValue,
          results
        }
      });
      
    } catch (settlementError: any) {
      res.status(500).json({
        success: false,
        message: 'Bulk settlement failed: ' + settlementError?.message
      });
    }
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Bulk settlement failed'
    });
  }
}

/**
 * Bulk refund all bets for a specific option
 */
export async function bulkRefundByOption(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { fixtureId, innings, optionKey, reason, adminId } = req.body;
    
    // Validation
    if (!fixtureId || !innings || !optionKey || !adminId) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: fixtureId, innings, optionKey, adminId'
      });
      return;
    }
    
    
    // ✅ IMPROVED: Get all unsettled bet legs for this innings/fixture
    // Include both 'live' and 'matched' status as they both can be refunded
    const allLegsForInnings = await prisma.betAcceptLeg.findMany({
      where: {
        status: { in: ['live', 'matched'] }, // ✅ Include matched bets too
        offer: {
          fixtureId: Number(fixtureId),
          innings: Number(innings)
        }
      },
      include: {
        offer: true,
        maker: true,
        taker: true
      }
    });
    
    // ✅ CRITICAL: Filter legs by optionKey with flexible matching (same logic as settle)
    const legs = allLegsForInnings.filter(leg => {
      const legOptionKey = leg.offer.optionKey;
      
      if (legOptionKey === optionKey) return true;
      
      // MULTI_OVER_TOTAL matching
      if (optionKey.startsWith('MULTI_OVER_TOTAL-') && legOptionKey.startsWith('MULTI_OVER_TOTAL-')) {
        try {
          const queryMeta = JSON.parse(optionKey.replace('MULTI_OVER_TOTAL-', ''));
          const legMeta = JSON.parse(legOptionKey.replace('MULTI_OVER_TOTAL-', ''));
          return queryMeta.start === legMeta.start && queryMeta.end === legMeta.end;
        } catch (e) {
          return false;
        }
      }
      
      // OVER_TOTAL matching
      if (optionKey.startsWith('OVER_TOTAL-') && legOptionKey.startsWith('OVER_TOTAL-')) {
        try {
          const queryMeta = JSON.parse(optionKey.replace('OVER_TOTAL-', ''));
          const legMeta = JSON.parse(legOptionKey.replace('OVER_TOTAL-', ''));
          return queryMeta.over === legMeta.over;
        } catch (e) {
          return false;
        }
      }
      
      // FIRST_OVER_TOTAL matching
      if ((optionKey === 'FIRST_OVER_TOTAL' || optionKey.startsWith('FIRST_OVER_TOTAL-')) && 
          (legOptionKey === 'FIRST_OVER_TOTAL' || legOptionKey.startsWith('FIRST_OVER_TOTAL-'))) {
        return true;
      }
      
      return false;
    });
    
    
    if (legs.length === 0) {
      res.status(404).json({
        success: false,
        message: `No live bets found for this option. Query: ${optionKey}, Available: ${allLegsForInnings.map(l => l.offer.optionKey).join(', ')}`
      });
      return;
    }
    
    
    let refundedCount = 0;
    const errors: any[] = [];
    
    // ✅ BATCH PROCESSING: Process refunds in chunks to avoid overwhelming database
    const BATCH_SIZE = 50;
    const BATCH_DELAY_MS = 100;
    const totalBatches = Math.ceil(legs.length / BATCH_SIZE);
    
    if (totalBatches > 1) {
    }
    
    // Track unique users for throttled balance updates
    const affectedUsers = new Set<string>();
    
    for (let batchIndex = 0; batchIndex < totalBatches; batchIndex++) {
      const start = batchIndex * BATCH_SIZE;
      const end = Math.min(start + BATCH_SIZE, legs.length);
      const batch = legs.slice(start, end);
      
      if (totalBatches > 1) {
      }
    
    // Refund each leg in current batch
    for (const leg of batch) {
      try {
        const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
        
        // ✅ FORCE REFUND: Try escrow release, if fails then direct balance transfer
        let escrowSuccess = false;
        
        try {
          // Try normal escrow release
          await EscrowService.releaseEscrowCoins(
            leg.makerUserId, leg.makerUserId, amount, leg.id, 'BULK_REFUND'
          );
          await EscrowService.releaseEscrowCoins(
            leg.takerUserId, leg.takerUserId, amount, leg.id, 'BULK_REFUND'
          );
          escrowSuccess = true;
          
        } catch (escrowError: any) {
          // ✅ FORCE REFUND: If escrow fails (e.g., already released or insufficient locked balance)
          
          // Direct balance refund (no escrow needed for old matched bets)
          await prisma.$transaction(async (tx) => {
            const [makerWallet, takerWallet] = await Promise.all([
              tx.wallet.findUnique({ where: { userId: leg.makerUserId } }),
              tx.wallet.findUnique({ where: { userId: leg.takerUserId } })
            ]);
            
            if (!makerWallet || !takerWallet) {
              throw new Error('Wallet not found');
            }
            
            // Release any locked balance if exists
            const makerLockedRelease = Math.min(amount, makerWallet.lockedBalance.toNumber());
            const takerLockedRelease = Math.min(amount, takerWallet.lockedBalance.toNumber());
            
            // Update maker wallet
            await tx.wallet.update({
              where: { userId: leg.makerUserId },
              data: {
                lockedBalance: Math.max(0, makerWallet.lockedBalance.toNumber() - makerLockedRelease),
                balance: makerWallet.balance.toNumber() + makerLockedRelease
              }
            });
            
            // Update taker wallet
            await tx.wallet.update({
              where: { userId: leg.takerUserId },
              data: {
                lockedBalance: Math.max(0, takerWallet.lockedBalance.toNumber() - takerLockedRelease),
                balance: takerWallet.balance.toNumber() + takerLockedRelease
              }
            });
            
            // Create transaction records
            await tx.transaction.create({
              data: {
                userId: leg.makerUserId,
                walletId: makerWallet.id,
                type: 'ESCROW_RELEASE',
                amount: makerLockedRelease,
                balanceBefore: makerWallet.balance.toNumber(),
                balanceAfter: makerWallet.balance.toNumber() + makerLockedRelease,
                referenceId: leg.id,
                referenceType: 'BULK_REFUND_FORCE',
                description: `Force refund (escrow not available)`,
                status: 'COMPLETED'
              }
            });
            
            await tx.transaction.create({
              data: {
                userId: leg.takerUserId,
                walletId: takerWallet.id,
                type: 'ESCROW_RELEASE',
                amount: takerLockedRelease,
                balanceBefore: takerWallet.balance.toNumber(),
                balanceAfter: takerWallet.balance.toNumber() + takerLockedRelease,
                referenceId: leg.id,
                referenceType: 'BULK_REFUND_FORCE',
                description: `Force refund (escrow not available)`,
                status: 'COMPLETED'
              }
            });
            
          });
          
          escrowSuccess = true; // Mark as success after force refund
        }
        
        // ✅ Only proceed if escrow or force refund succeeded
        if (escrowSuccess) {
          // Update leg status
          await prisma.betAcceptLeg.update({
            where: { id: leg.id },
            data: {
              status: 'cancelled',
              settledAt: new Date(),
              settlementNote: `Bulk refund by admin ${adminId}: ${reason || 'No reason provided'}`
            }
          });
          
          // Update bet offer status to indicate refund
          await prisma.betOffer.update({
            where: { id: leg.offerId },
            data: { status: 'refunded' }
          }).catch(() => {
            // Ignore error if offer doesn't exist or already updated
          });
          
          refundedCount++;
          
        }
        
        // ✅ Track affected users for batch balance updates
        affectedUsers.add(leg.makerUserId);
        affectedUsers.add(leg.takerUserId);
        
        // ✅ OPTIMIZED: Send bet cancellation notification (lightweight)
        try {
          const io = getIO();
          
          io.to(`user_${leg.makerUserId}`).emit('bet:cancelled', {
            legId: leg.id,
            reason: 'Bulk refund by administrator',
            refund: amount
          });
          
          io.to(`user_${leg.takerUserId}`).emit('bet:cancelled', {
            legId: leg.id,
            reason: 'Bulk refund by administrator',
            refund: amount
          });
        } catch (notifError) {
        }
        
      } catch (legError: any) {
        errors.push({ legId: leg.id, error: legError?.message });
      }
    }
      
      // ✅ Log batch completion
      if (totalBatches > 1) {
        
        // ✅ Add delay between batches to prevent overwhelming database
        if (batchIndex < totalBatches - 1) {
          await new Promise(resolve => setTimeout(resolve, BATCH_DELAY_MS));
        }
      }
    }
    
    // ✅ Send batch balance updates for all affected users (after all refunds complete)
    
    try {
      const io = getIO();
      const userWallets = await prisma.wallet.findMany({
        where: { userId: { in: Array.from(affectedUsers) } }
      });
      
      for (const wallet of userWallets) {
        io.to(`user_${wallet.userId}`).emit('balance_updated', {
          balance: wallet.balance.toNumber(),
          lockedBalance: wallet.lockedBalance.toNumber()
        });
      }
      
    } catch (balanceError: any) {
    }
    
    // ✅ Broadcast refund completion to admin panel
    try {
      const io = getIO();
      io.emit('refund:completed', {
        fixtureId: Number(fixtureId),
        innings: Number(innings),
        optionKey: String(optionKey),
        refundedCount,
        totalLegs: legs.length,
        timestamp: new Date().toISOString()
      });
    } catch (e) {
      // Non-critical
    }
    
    
    res.json({
      success: true,
      message: `Successfully refunded ${refundedCount} bets`,
      data: {
        refundedCount,
        totalLegs: legs.length,
        errors: errors.length > 0 ? errors : undefined
      }
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Bulk refund failed'
    });
  }
}

/**
 * Get options with bet counts for a fixture and innings
 */
export async function getOptionsWithBetCounts(req: Request, res: Response): Promise<void> {
  try {
    const { fixtureId, innings } = req.query;
    
    if (!fixtureId || !innings) {
      res.status(400).json({
        success: false,
        message: 'fixtureId and innings are required'
      });
      return;
    }
    
    // Get all unsettled bet legs (both live and matched) with team IDs
    const legs = await prisma.betAcceptLeg.findMany({
      where: {
        status: { in: ['live', 'matched'] }, // ✅ Include matched bets too
        offer: {
          fixtureId: Number(fixtureId),
          innings: Number(innings)
        }
      },
      include: {
        offer: {
          select: {
            optionKey: true,
            fixtureId: true,
            localteamName: true,
            visitorteamName: true,
            localteamId: true,
            visitorteamId: true
          }
        }
      }
    });
    
    // Group by option and calculate totals
    const optionMap = new Map<string, any>();
    
    for (const leg of legs) {
      const optionKey = leg.offer.optionKey;
      if (!optionMap.has(optionKey)) {
        const optionData: any = {
          optionKey,
          label: formatOptionLabel(optionKey),
          betCount: 0,
          totalAmount: 0
        };
        
        // For Match Winner, collect team IDs from BetAcceptLeg
        if (optionKey === 'MATCH_WINNER') {
          // Use team IDs from leg columns (newly added)
          if (!optionData.teamIds) {
            optionData.teamIds = new Set();
          }
          
          // Collect both maker and taker team IDs from leg
          const legMakerTeamId = (leg as any).makerTeamId;
          const legTakerTeamId = (leg as any).takerTeamId;
          
          if (legMakerTeamId) {
            optionData.teamIds.add(legMakerTeamId);
          }
          if (legTakerTeamId) {
            optionData.teamIds.add(legTakerTeamId);
          }
          
          // Store match team names and IDs from offer
          optionData.localteamName = leg.offer.localteamName || 'Team A';
          optionData.visitorteamName = leg.offer.visitorteamName || 'Team B';
          optionData.localteamId = leg.offer.localteamId;
          optionData.visitorteamId = leg.offer.visitorteamId;
        }
        
        optionMap.set(optionKey, optionData);
      }
      const option = optionMap.get(optionKey);
      option.betCount += 1;
      option.totalAmount += (leg.amount as any)?.toNumber?.() || Number(leg.amount);
    }
    
    const options = Array.from(optionMap.values());
    
    // Post-process Match Winner options: Create dropdown from collected team IDs
    for (const option of options) {
      if (option.optionKey === 'MATCH_WINNER') {
        // Convert collected team IDs to array
        const teamIdsArray = option.teamIds ? Array.from(option.teamIds) : [];
        
        // Match team IDs with team names using BetOffer's localteamId/visitorteamId
        const team1Id = teamIdsArray[0] || option.localteamId;
        const team2Id = teamIdsArray[1] || option.visitorteamId;
        
        // Determine which name belongs to which ID
        let team1Name = 'Team A';
        let team2Name = 'Team B';
        
        if (team1Id === option.localteamId) {
          team1Name = option.localteamName || 'Team A';
        } else if (team1Id === option.visitorteamId) {
          team1Name = option.visitorteamName || 'Team B';
        }
        
        if (team2Id === option.localteamId) {
          team2Name = option.localteamName || 'Team A';
        } else if (team2Id === option.visitorteamId) {
          team2Name = option.visitorteamName || 'Team B';
        }
        
        // Set final IDs and labels for dropdown
        option.localteamId = team1Id;
        option.visitorteamId = team2Id;
        option.team1Label = `${team1Name} (ID: ${team1Id})`;
        option.team2Label = team2Id ? `${team2Name} (ID: ${team2Id})` : null;
        
        
        // Clean up
        delete option.teamIds;
      }
    }
    
    res.json({
      success: true,
      data: options
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch options'
    });
  }
}

/**
 * Get settlement progress for a specific option
 * Used by frontend to show real-time progress during bulk settlement
 */
export async function getSettlementProgressEndpoint(req: Request, res: Response): Promise<void> {
  try {
    const { fixtureId, innings, optionKey } = req.query;
    
    if (!fixtureId || !innings || !optionKey) {
      res.status(400).json({
        success: false,
        message: 'fixtureId, innings, and optionKey are required'
      });
      return;
    }
    
    const progress = getSettlementProgress(
      Number(fixtureId),
      Number(innings),
      String(optionKey)
    );
    
    if (!progress) {
      res.json({
        success: true,
        data: null,
        message: 'No settlement in progress'
      });
      return;
    }
    
    const percentComplete = progress.totalLegs > 0 
      ? Math.round((progress.processedLegs / progress.totalLegs) * 100) 
      : 0;
    
    res.json({
      success: true,
      data: {
        ...progress,
        percentComplete,
        estimatedTimeRemaining: calculateEstimatedTime(progress)
      }
    });
    
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch settlement progress'
    });
  }
}

/**
 * Calculate estimated time remaining for settlement
 */
function calculateEstimatedTime(progress: any): number {
  if (progress.status !== 'processing' || progress.processedLegs === 0) {
    return 0;
  }
  
  const elapsedMs = new Date().getTime() - new Date(progress.startedAt).getTime();
  const remainingLegs = progress.totalLegs - progress.processedLegs;
  const avgTimePerLeg = elapsedMs / progress.processedLegs;
  const estimatedRemainingMs = remainingLegs * avgTimePerLeg;
  
  return Math.ceil(estimatedRemainingMs / 1000); // Return seconds
}

