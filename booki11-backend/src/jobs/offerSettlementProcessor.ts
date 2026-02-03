import prisma from '../config/database';
import cricketDataService from '../services/cricketDataService';
import { settleMatchWinner, settleOverUnderOption } from '../services/offers/settlementService';
import { getActualRunsForOption, canSettleOption } from '../services/offers/runsExtractor';

import logger from '../utils/logger';
import { EscrowService } from '../services/payments/escrowService';
import redis from '../config/redis';
import { getIO } from '../realtime/io';
import { getOffer, removeOffer } from '../services/offers/redisOfferStore';
import { buildOptionRoom } from '../types/offers';

const POLL_MS = Number(process.env.OFFER_SETTLEMENT_POLL_MS || 10000);
const STALE_BET_HOURS = 24;

export function startOfferSettlementProcessor(): void {
  
  // Test database connection first
  prisma.betAcceptLeg.findFirst().then(() => {
  }).catch(err => {
  });
  
  const intervalId = setInterval(async () => {
    try {
      // ✅ OPTIMIZATION: Check if any live matches exist first (avoid DB query if not needed)
      const liveMatches = await cricketDataService.getLivescores({});
      if (liveMatches.length === 0) {
        // No live matches, check if we have any live bets OR open offers
        // This is a lightweight query just to count
        const [liveBetsCount, openOffersCount] = await Promise.all([
          prisma.betAcceptLeg.count({ where: { status: 'live' } }),
          prisma.betOffer.count({ 
            where: { 
              status: { in: ['open', 'partially_filled'] },
              amountOpen: { gt: 0 }
            } 
          })
        ]);
        
        // ✅ CRITICAL FIX: Also continue if there are open offers (for auto-cancel on match finish)
        if (liveBetsCount === 0 && openOffersCount === 0) {
          return;
        }
        
        // If we have live bets OR open offers but no live matches, continue to process (match might have just finished)
      }
      
      // Fetch all live accepted legs grouped by fixture
      const legs = await prisma.betAcceptLeg.findMany({
        where: { status: 'live' },
        select: { 
          id: true, 
          offerId: true, 
          status: true,
          createdAt: true,
          makerUserId: true,
          takerUserId: true,
          amount: true,
          offer: { 
            select: { 
              fixtureId: true, 
              optionKey: true,
              innings: true,
              side: true,
              expectedValue: true
            } 
          } 
        },
      });
      
      // ✅ CRITICAL FIX: Also query for open offers that haven't been accepted yet
      // This ensures MATCH_WINNER and other offers get cancelled when match finishes
      // even if no one accepted them (no BetAcceptLeg entries)
      const openOffers = await prisma.betOffer.findMany({
        where: {
          status: { in: ['open', 'partially_filled'] },
          amountOpen: { gt: 0 }
        },
        select: {
          fixtureId: true,
          optionKey: true
        },
        distinct: ['fixtureId']
      });
      
      // Build fixture map from both live legs AND open offers
      const byFixture: Record<number, { matchWinner: boolean; hasOpenOffers: boolean }> = {};
      
      // Add fixtures from live legs
      for (const l of legs) {
        const f = l.offer?.fixtureId;
        if (typeof f !== 'number') continue;
        if (!byFixture[f]) byFixture[f] = { matchWinner: false, hasOpenOffers: false };
        if (l.offer?.optionKey === 'MATCH_WINNER') byFixture[f].matchWinner = true;
      }
      
      // Add fixtures from open offers (even if no live legs exist)
      for (const offer of openOffers) {
        const f = offer.fixtureId;
        if (typeof f !== 'number') continue;
        if (!byFixture[f]) byFixture[f] = { matchWinner: false, hasOpenOffers: true };
        byFixture[f].hasOpenOffers = true;
        if (offer.optionKey === 'MATCH_WINNER') byFixture[f].matchWinner = true;
      }

      const fixtureIds = Object.keys(byFixture).map(Number);
      
      // If no fixtures to process (no live legs AND no open offers), return early
      if (fixtureIds.length === 0) {
        return;
      }
      for (const fixtureId of fixtureIds) {
        const intents = byFixture[fixtureId];
        if (!intents) continue;

        // ✅ CRITICAL: Include 'runs' data for accurate settlement
        // SportMonks provides over-by-over runs which is the ONLY reliable source
        const fixture = await cricketDataService.getFixtureById(
          fixtureId, 
          'runs,scoreboards,localteam,visitorteam,league'
        );
        
        // ✅ DEBUG: Log runs data availability
        if (fixture?.runs && Array.isArray(fixture.runs) && fixture.runs.length > 0) {
        } else {
        }
        if (!fixture) {
          
          await handleMissingFixture(fixtureId, legs);
          continue;
        }

        const status = String(fixture.status || '').toUpperCase();
        
        // ✅ OPTIMIZATION: Skip settlement for matches that haven't started yet
        const notStartedStatuses = ['NS', 'NOT STARTED', 'SCHEDULED', 'UPCOMING'];
        if (notStartedStatuses.includes(status)) {
          continue;
        }
        
        // ✅ OPTIMIZATION: For finished matches, only process once then skip
        // CRITICAL FIX: Include all possible finished status values from SportMonks
        // This ensures open offers are cancelled when match finishes (Bug #2)
        const finishedStatuses = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS', 'RESULT', 'FIN.'];
        // Use includes() check to handle variations like 'FINISHED (DLS)'
        const isFinished = finishedStatuses.some(s => status.includes(s));
        if (isFinished) {
          // Check if we already processed this finished match
          const processedKey = `settlement:processed:${fixtureId}`;
          const alreadyProcessed = await redis.get(processedKey);
          
          if (alreadyProcessed) {
            continue;
          }
          
          // Mark as processing (will be marked as processed after settlement completes)
        } else {
          // For live matches, log that we're processing
        }
        
        // Log if runs data is missing
        if (!fixture.runs || !Array.isArray(fixture.runs) || fixture.runs.length === 0) {
        }

        // Check if match is abandoned/cancelled
        const isAbandoned = status.includes('ABAN') || status.includes('CANCEL') || status.includes('POSTP');
        
        if (isAbandoned) {
          await handleAbandonedMatch(fixtureId, legs);
          // Also cancel all open/unaccepted offers for abandoned matches
          await cancelOpenOffersForFinishedMatch(fixtureId);
          continue; // Skip normal settlement for this fixture
        }

        // Settle match winner if final
        if (intents.matchWinner) {
          try {
            const winnerTeamId = fixture.winnerTeamId ? Number(fixture.winnerTeamId) : null;
            const isFinal = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS', 'RESULT'].includes(status) && !!winnerTeamId;
            
            if (isFinal && winnerTeamId) {
              await settleMatchWinner(fixtureId, winnerTeamId);
            }
          } catch (error: any) {
          }
        }

        // Settle Over/Under options
        await settleOverUnderOptions(fixtureId, fixture, legs);
        
        // ✅ Cancel all open/unaccepted bet offers when match finishes
        // CRITICAL FIX: Use isFinished (includes() check) instead of exact match
        if (isFinished) {
          await cancelOpenOffersForFinishedMatch(fixtureId);
          
          // Mark finished matches as processed to avoid repeated processing
          const processedKey = `settlement:processed:${fixtureId}`;
          // Store for 7 days (enough time for any edge cases)
          await redis.setex(processedKey, 7 * 24 * 60 * 60, 'true');
        }
      }
    } catch (e: any) {
    }
  }, POLL_MS);
  
  
  // Log first run immediately
  setTimeout(() => {
  }, POLL_MS + 1000);
}

/**
 * Handle missing fixture by auto-cancelling stale bets
 * Refunds both users if bet has been live for more than STALE_BET_HOURS
 */
async function handleMissingFixture(fixtureId: number, allLegs: any[]): Promise<void> {
  try {
    const staleThreshold = new Date(Date.now() - STALE_BET_HOURS * 60 * 60 * 1000);
    
    const staleLegs = allLegs.filter(leg => 
      leg.offer?.fixtureId === fixtureId && 
      leg.status === 'live' &&
      new Date(leg.createdAt) < staleThreshold
    );
    
    if (staleLegs.length === 0) {
      return;
    }
    
    
    for (const leg of staleLegs) {
      try {
        const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
        
        
        await EscrowService.releaseEscrowCoins(
          leg.makerUserId, leg.makerUserId, amount, leg.id, 'AUTO_REFUND_STALE'
        );
        await EscrowService.releaseEscrowCoins(
          leg.takerUserId, leg.takerUserId, amount, leg.id, 'AUTO_REFUND_STALE'
        );
        
        await prisma.betAcceptLeg.update({
          where: { id: leg.id },
          data: {
            status: 'cancelled',
            settledAt: new Date(),
            settlementNote: `Auto-cancelled: fixture ${fixtureId} not found after ${STALE_BET_HOURS}h`
          }
        });
        
        
      } catch (legError: any) {
      }
    }
    
  } catch (error: any) {
  }
}

async function handleAbandonedMatch(fixtureId: number, allLegs: any[]): Promise<void> {
  try {
    const abandonedLegs = allLegs.filter(leg => 
      leg.offer?.fixtureId === fixtureId && 
      leg.status === 'live'
    );
    
    if (abandonedLegs.length === 0) {
      return;
    }
    
    
    for (const leg of abandonedLegs) {
      try {
        const amount = (leg.amount as any)?.toNumber ? (leg.amount as any).toNumber() : Number(leg.amount as any);
        
        
        await EscrowService.releaseEscrowCoins(
          leg.makerUserId, leg.makerUserId, amount, leg.id, 'MATCH_ABANDONED_REFUND'
        );
        await EscrowService.releaseEscrowCoins(
          leg.takerUserId, leg.takerUserId, amount, leg.id, 'MATCH_ABANDONED_REFUND'
        );
        
        await prisma.betAcceptLeg.update({
          where: { id: leg.id },
          data: {
            status: 'cancelled',
            settledAt: new Date(),
            settlementNote: `Match abandoned/cancelled - full refund (no commission)`
          }
        });
        
        
      } catch (legError: any) {
      }
    }
    
  } catch (error: any) {
  }
}

/**
 * Cancel all open/unaccepted bet offers when a match finishes
 * This handles offers that were created but never accepted by anyone
 */
async function cancelOpenOffersForFinishedMatch(fixtureId: number): Promise<void> {
  try {
    // Find all open or partially filled bet offers for this fixture
    const openOffers = await prisma.betOffer.findMany({
      where: {
        fixtureId,
        status: {
          in: ['open', 'partially_filled']
        },
        amountOpen: {
          gt: 0
        }
      },
      select: {
        id: true,
        userId: true,
        amountOpen: true,
        amountTotal: true,
        status: true,
        optionKey: true,
        innings: true
      }
    });

    if (openOffers.length === 0) {
      return;
    }

    // Cancel each open offer and refund the creator
    for (const offer of openOffers) {
      try {
        const openAmount = (offer.amountOpen as any)?.toNumber 
          ? (offer.amountOpen as any).toNumber() 
          : Number(offer.amountOpen as any);

        if (openAmount <= 0) {
          continue;
        }

        // Refund the creator's locked balance
        await prisma.$transaction(async (tx) => {
          const wallet = await tx.wallet.findUnique({ 
            where: { userId: offer.userId } 
          });

          if (!wallet) {
            return;
          }

          const currentLocked = wallet.lockedBalance.toNumber();
          const currentBalance = wallet.balance.toNumber();

          // Ensure we don't refund more than what's locked
          const amountToRefund = Math.min(openAmount, currentLocked);

          const newLocked = currentLocked - amountToRefund;
          const newBalance = currentBalance + amountToRefund;

          // Update wallet
          await tx.wallet.update({
            where: { userId: offer.userId },
            data: {
              lockedBalance: newLocked,
              balance: newBalance
            }
          });

          // Mark offer as cancelled
          await tx.betOffer.update({
            where: { id: offer.id },
            data: {
              amountOpen: 0,
              status: 'cancelled',
              updatedAt: new Date()
            }
          });
        });

        // Remove from Redis and broadcast cancellation + balance update
        try {
          const redisOffer = await getOffer(offer.id);
          if (redisOffer) {
            await removeOffer(redisOffer);
            
            const io = getIO();
            const room = buildOptionRoom(redisOffer.fixtureId, redisOffer.innings, redisOffer.optionKey);
            
            // Broadcast to option room
            io.to(room).emit('offer:cancelled', { 
              offerId: offer.id,
              reason: 'MATCH_FINISHED'
            });
            
          }
          
          // Fetch updated wallet and broadcast balance update to user
          const updatedWallet = await prisma.wallet.findUnique({ 
            where: { userId: offer.userId } 
          });
          
          if (updatedWallet) {
            const io = getIO();
            io.to(`user_${offer.userId}`).emit('balance_updated', {
              balance: updatedWallet.balance.toNumber(),
              lockedBalance: updatedWallet.lockedBalance.toNumber(),
              reason: 'MATCH_FINISHED_OFFER_CANCELLED'
            });
            
          }
        } catch (broadcastError: any) {
        }

      } catch (offerError: any) {
      }
    }

  } catch (error: any) {
  }
}

async function settleOverUnderOptions(
  fixtureId: number,
  fixture: any,
  legs: any[]
): Promise<void> {
  try {
    // Filter out Match Winner legs - only process Over/Under
    const overUnderLegs = legs.filter(l => 
      l.offer?.optionKey && 
      l.offer.optionKey !== 'MATCH_WINNER' &&
      l.status === 'live' // Only process live legs
    );

    if (overUnderLegs.length === 0) {
      return; // No Over/Under legs to settle
    }

    const matchType = fixture.type || 'T20';
    const status = String(fixture.status || '');
    const statusUpper = status.toUpperCase();
    
    // Get innings-specific overs for proper settlement detection
    const scoreboards = fixture.scoreboards || [];
    
    // ✅ IMPROVED INNINGS DETECTION: Handle all out scenarios in ODI
    // Problem: If 1st innings ends at 36 overs (all out), old logic thought it was still 1st innings
    const maxOversForFormat = matchType.toUpperCase().includes('ODI') ? 50 : 
                              matchType.toUpperCase().includes('T10') ? 10 : 20;
    
    let innings1Overs = 0;
    let innings2Overs = 0;
    
    // Strategy: Use fixture.status to determine innings state
    const is2ndInningsOrLater = statusUpper.includes('2ND INNINGS') || 
                                 statusUpper.includes('INNINGS BREAK') ||
                                 statusUpper.includes('FINISHED') ||
                                 statusUpper.includes('STUMPS') ||
                                 statusUpper.includes('ENDED');
    
    if (scoreboards.length === 0) {
      // No scoreboards, no settlement possible
      innings1Overs = 0;
      innings2Overs = 0;
    } else if (scoreboards.length === 1) {
      // Only 1 scoreboard = 1st innings ongoing
      innings1Overs = Number(scoreboards[0]?.overs || 0);
      innings2Overs = 0;
    } else if (scoreboards.length >= 2) {
      // 2 scoreboards exist
      
      if (is2ndInningsOrLater) {
        // ✅ FIX: We're in 2nd innings or match finished
        // Higher overs = 1st innings (completed, might be all out)
        // Lower overs = 2nd innings (batting or completed)
        const sorted = [...scoreboards].sort((a: any, b: any) => (b.overs || 0) - (a.overs || 0));
        innings1Overs = Number(sorted[0]?.overs || 0);
        innings2Overs = Number(sorted[1]?.overs || 0);
        
      } else {
        // Match is in 1st innings with multiple scoreboards
        // ✅ CRITICAL FIX: Find scoreboard with overs data (not all scoreboards have overs initially)
        const boardWithOvers = scoreboards.find((sb: any) => sb.overs && sb.overs > 0);
        innings1Overs = boardWithOvers ? Number(boardWithOvers.overs) : 0;
        innings2Overs = 0;
        
      }
    }
    
    // Group legs by option for batch settlement
    const byOption: Record<string, typeof overUnderLegs> = {};
    
    for (const leg of overUnderLegs) {
      const optionKey = leg.offer?.optionKey;
      if (!optionKey) continue; // Skip if no option key
      
      // ✅ DISABLE AUTO SETTLEMENT: Skip FIRST_INNINGS_TOTAL - manual settlement only
      // This prevents incorrect auto settlement. Manual settlement is available via manualSettlementController
      // CRITICAL FIX: Use startsWith to match all FIRST_INNINGS_TOTAL variants (with or without meta JSON)
      if (optionKey.startsWith('FIRST_INNINGS_TOTAL')) {
        continue; // Skip auto settlement for FIRST_INNINGS_TOTAL
      }
      
      const innings = leg.offer?.innings || 1;
      
      // Parse meta from optionKey if needed
      let meta: any = {};
      try {
        const hyphenIdx = optionKey.indexOf('-');
        if (hyphenIdx > 0) {
          const metaStr = optionKey.slice(hyphenIdx + 1);
          meta = JSON.parse(metaStr);
        }
      } catch {
        meta = {};
      }
      
      // ✅ CRITICAL SAFETY: Prevent 2nd innings bets from settling with 1st innings data
      const relevantOvers = (innings === 1) ? innings1Overs : innings2Overs;
      
      // ✅ ABSOLUTE SAFETY CHECK: 2nd innings bets MUST NOT settle if 2nd innings hasn't started
      if (innings === 2 && innings2Overs < 0.5) {
        continue; // Skip this bet - DO NOT attempt settlement
      }
      
      
      // Check if this option is ready for settlement
      const canSettle = canSettleOption(
        optionKey,
        meta,
        relevantOvers,
        status,
        matchType
      );
      
      if (!canSettle) {
        if (optionKey.includes('MULTI_OVER_TOTAL')) {
        }
        continue; // Not ready yet
      }

      // Create unique key for this option (use ||| as separator to avoid conflicts with : in keys)
      const key = `${innings}|||${optionKey}`;
      
      if (!byOption[key]) {
        byOption[key] = [];
      }
      byOption[key].push(leg);
    }

    // Settle each option group
    for (const [key, optionLegs] of Object.entries(byOption)) {
      const [inningsStr, optionKey] = key.split('|||');
      if (!optionKey || !inningsStr) {
        continue;
      }
      
      const innings = Number(inningsStr);
      const sampleLeg = optionLegs[0];
      if (!sampleLeg) continue;
      
      // Parse meta from optionKey
      let meta: any = {};
      try {
        const hyphenIdx = optionKey.indexOf('-');
        if (hyphenIdx > 0) {
          const metaStr = optionKey.slice(hyphenIdx + 1);
          meta = JSON.parse(metaStr);
        }
      } catch (parseErr) {
        meta = {};
      }

      // Extract actual runs with comprehensive validation
      const runsResult = await getActualRunsForOption(
        fixture,
        optionKey,
        innings,
        meta
      );

      if (!runsResult.success || runsResult.actualRuns === null) {
        continue; // Skip this option, will retry on next cycle
      }

      const actualRuns = runsResult.actualRuns;

      // Perform settlement with comprehensive error handling
      try {
        const results = await settleOverUnderOption(
          fixtureId,
          innings,
          optionKey,
          actualRuns
        );

      } catch (settlementError: any) {
        
        // Don't throw - continue with other options
        // Failed legs remain in 'live' state for manual review
      }
    }

  } catch (error: any) {
    // Don't throw - let processor continue with other fixtures
  }
}


