import { Request, Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from '../middleware/auth';
import { EscrowService } from '../services/payments/escrowService';
import { getIO } from '../realtime/io';
import { buildOptionRoom, OfferRedisRecord } from '../types/offers';
import { writeOffer, getOffer, acceptInRedis, OfferKeys, removeOffer, isOptionActive } from '../services/offers/redisOfferStore';
import { v4 as uuidv4 } from 'uuid';
import logger from '../utils/logger';
import { generateOptionLabel } from '../services/bettingOptions/optionLabels';
import { BettingOptionType } from '../services/bettingOptions/types';

function generatePublicId(): string {
  // 6-8 digit numeric ID, collision reduced by checking DB later if needed
  const n = Math.floor(100000 + Math.random() * 90000000);
  return String(n).slice(0, 8);
}

export async function createOffer(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if user account is active and email is verified
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, emailVerified: true, firstName: true },
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (!user.emailVerified) {
      res.status(403).json({ 
        success: false, 
        message: 'Please verify your email address before creating offers. Logout and login to verify.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ 
        success: false, 
        message: 'Your account is currently inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const rawBody: any = (req as any).body;
    const body: any = typeof rawBody === 'string' ? (rawBody ? JSON.parse(rawBody) : {}) : (rawBody || {});
    // Fallback to query params if body is empty due to client/proxy issues
    const { fixtureId: bFixtureId, innings: bInnings, optionKey: bOptionKey, side: bSide, expectedValue: bExpected, amountTotal: bAmount, oddsType: bOddsType, takeProfit: bTakeProfit, expectedReturn: bExpectedReturn, localteamName: bLocalteam, visitorteamName: bVisitorteam } = body as any;
    const { fixtureId: qFixtureId, innings: qInnings, optionKey: qOptionKey, side: qSide, expectedValue: qExpected, amountTotal: qAmount, oddsType: qOddsType, takeProfit: qTakeProfit, expectedReturn: qExpectedReturn, localteamName: qLocalteam, visitorteamName: qVisitorteam } = (req.query as any) || {};
    const fixtureId = Number(bFixtureId ?? qFixtureId);
    const optionKey = String((bOptionKey ?? qOptionKey) || '');
    
    // CRITICAL FIX: Extract innings from optionKey meta if present (for 2nd innings options)
    let innings = Number(bInnings ?? qInnings ?? 1);
    try {
      const hyphenIdx = optionKey.indexOf('-');
      if (hyphenIdx > 0) {
        const metaStr = optionKey.slice(hyphenIdx + 1);
        const meta = JSON.parse(metaStr);
        if (meta.innings && Number(meta.innings) > 0) {
          innings = Number(meta.innings);
        }
      }
    } catch (e) {
      // If meta parsing fails, use the innings from request or default
    }
    
    // ✅ CRITICAL: Always check fixture status to determine innings if not explicitly in optionKey
    // This is crucial during Innings Break when 2nd innings options are shown
    if (innings === 1 || innings === undefined || innings === null) {
      try {
        const fixture = await prisma.fixture.findUnique({
          where: { id: fixtureId },
          include: {
            scoreboards: true
          }
        });
        if (fixture) {
          const status = String(fixture.status || '').toUpperCase();
          const matchType = String(fixture.type || 'T20').toUpperCase();
          
          // Determine max overs for the match type
          let maxOvers = 20;
          if (matchType.includes('ODI')) maxOvers = 50;
          else if (matchType.includes('T10')) maxOvers = 10;
          
          // ✅ Method 1: INNINGS BREAK always means 2nd innings options
          if (status.includes('INNINGS BREAK') || status.includes('INT') || status.includes('INTERRUPTED')) {
            innings = 2;
          }
          // Method 2: Explicit 2nd innings status
          else if (status.includes('2ND INNINGS') || 
              status.includes('SECOND INNINGS') ||
              status.includes('2ND INN')) {
            innings = 2;
          }
          // Method 2: CRITICAL - Check scoreboards (most reliable!)
          // If both teams have overs > 0, it's 2nd innings
          else if (fixture.scoreboards && Array.isArray(fixture.scoreboards)) {
            const teamsWithOvers = fixture.scoreboards.filter((sb: any) => {
              const overs = Number(sb.overs || 0);
              return overs > 0;
            }).length;
            
            if (teamsWithOvers >= 2) {
              innings = 2;
            }
            // Method 3: Check if one team completed innings
            else {
              const anyTeamCompletedInnings = fixture.scoreboards.some((sb: any) => {
                const overs = Number(sb.overs || 0);
                return Math.floor(overs) >= maxOvers;
              });
              
              const anyTeamBatting = fixture.scoreboards.some((sb: any) => {
                const overs = Number(sb.overs || 0);
                return overs > 0 && overs < maxOvers;
              });
              
              if (anyTeamCompletedInnings && anyTeamBatting) {
                innings = 2;
              }
            }
          }
        }
      } catch (e) {
      }
    }
    
    const side = String((bSide ?? qSide) || '');
    const expectedValue = bExpected != null ? Number(bExpected) : (qExpected != null ? Number(qExpected) : undefined);
    const amountTotal = Number(bAmount ?? qAmount);
    const oddsType = String((bOddsType ?? qOddsType) || 'positive');
    const takeProfit = bTakeProfit != null ? Number(bTakeProfit) : (qTakeProfit != null ? Number(qTakeProfit) : 0);
    const expectedReturn = bExpectedReturn != null ? Number(bExpectedReturn) : (qExpectedReturn != null ? Number(qExpectedReturn) : 0);
    const localteamNameFromClient = String(bLocalteam ?? qLocalteam ?? '');
    const visitorteamNameFromClient = String(bVisitorteam ?? qVisitorteam ?? '');
    
    // Extract team IDs from request (for Match Winner)
    const { makerTeamId: bMakerTeamId, localteamId: bLocalteamId, visitorteamId: bVisitorteamId } = body || {};
    const { makerTeamId: qMakerTeamId, localteamId: qLocalteamId, visitorteamId: qVisitorteamId } = req.query || {};
    const makerTeamIdFromClient = bMakerTeamId != null ? Number(bMakerTeamId) : (qMakerTeamId != null ? Number(qMakerTeamId) : null);
    const localteamIdFromClient = bLocalteamId != null ? Number(bLocalteamId) : (qLocalteamId != null ? Number(qLocalteamId) : null);
    const visitorteamIdFromClient = bVisitorteamId != null ? Number(bVisitorteamId) : (qVisitorteamId != null ? Number(qVisitorteamId) : null);

    // ✅ PRODUCTION SECURITY: Comprehensive input validation and sanitization
    const normalizedSide = String(side || '').toUpperCase().trim();
    const validNum = (n: any) => Number.isFinite(n) && !Number.isNaN(n) && n > 0;
    
    // ✅ SECURITY: Validate and sanitize all inputs
    const securityValidation: string[] = [];
    
    // Validate fixtureId (positive integer, reasonable range)
    if (!validNum(fixtureId) || fixtureId <= 0 || fixtureId > 999999999) {
      securityValidation.push('fixtureId must be valid positive integer');
    }
    
    // Validate innings (must be 1 or 2)
    if (!validNum(innings) || (innings !== 1 && innings !== 2)) {
      securityValidation.push('innings must be 1 or 2');
    }
    
    // Validate optionKey (only allowed types, no script injection)
    const allowedOptionKeyPrefixes = ['MATCH_WINNER', 'FIRST_OVER_TOTAL', 'FIRST_INNINGS_TOTAL', 'OVER_TOTAL', 'MULTI_OVER_TOTAL'];
    const isValidOptionKey = allowedOptionKeyPrefixes.some(prefix => optionKey === prefix || optionKey.startsWith(prefix + '-'));
    if (!optionKey || !isValidOptionKey || optionKey.length > 200) {
      securityValidation.push('invalid or suspicious optionKey');
    }
    
    // Validate side (only allowed values)
    const allowedSides = ['OVER', 'UNDER', 'LOCALTEAM', 'VISITORTEAM'];
    if (!normalizedSide || !allowedSides.includes(normalizedSide)) {
      securityValidation.push('side must be OVER, UNDER, LOCALTEAM, or VISITORTEAM');
    }
    
    // Validate amountTotal (positive number, reasonable limits for safety)
    if (!validNum(amountTotal) || amountTotal <= 0 || amountTotal > 1000000) {
      securityValidation.push('amountTotal must be between 0 and 1,000,000');
    }
    
    // Validate expectedValue if provided (reasonable cricket runs range)
    // ✅ SKIP validation for MATCH_WINNER since expectedValue = team ID (not runs)
    if (expectedValue !== undefined && expectedValue !== null && optionKey !== 'MATCH_WINNER') {
      if (!Number.isFinite(expectedValue) || expectedValue < 0 || expectedValue > 500) {
        securityValidation.push('expectedValue must be between 0 and 500 runs');
      }
    }
    
    // Validate takeProfit (percentage, reasonable range up to 500%)
    if (takeProfit !== undefined && takeProfit !== null) {
      if (!Number.isFinite(takeProfit) || takeProfit < -500 || takeProfit > 500) {
        securityValidation.push('takeProfit must be between -500% and +500%');
      }
    }
    
    // ✅ SECURITY: Sanitize string inputs to prevent injection
    const sanitizeString = (str: string): string => {
      return str
        .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove script tags
        .replace(/<[^>]+>/g, '') // Remove HTML tags
        .replace(/javascript:/gi, '') // Remove javascript: protocol
        .replace(/on\w+\s*=/gi, '') // Remove event handlers
        .trim()
        .substring(0, 100); // Limit length
    };
    
    if (securityValidation.length > 0) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid or suspicious input detected. Please check your values and try again.' 
      });
      return;
    }

    // Use team names from client if provided, otherwise try to fetch from fixture
    let localteamName: string | null = localteamNameFromClient || null;
    let visitorteamName: string | null = visitorteamNameFromClient || null;
    let matchType: string | undefined;
    
    // If team names not provided by client, try to fetch from fixture
    if (!localteamName || !visitorteamName) {
      try {
        const fixture = await prisma.fixture.findUnique({
          where: { id: fixtureId },
          include: {
            localteam: true,
            visitorteam: true,
            league: true,
          },
        });
        if (fixture) {
          localteamName = localteamName || fixture.localteam?.name || null;
          visitorteamName = visitorteamName || fixture.visitorteam?.name || null;
          matchType = (fixture as any).type || fixture.league?.name || undefined;
        }
      } catch (e) {
      }
    }

    // ✅ LOG FINAL INNINGS VALUE (after all detection logic)
    
    // Generate option name
    let optionName: string | undefined;
    try {
      // Parse optionKey to extract type and metadata
      const hyphenIdx = optionKey.indexOf('-');
      let optionType: BettingOptionType;
      let metadata: Record<string, any> | undefined;
      
      if (hyphenIdx > 0) {
        optionType = optionKey.slice(0, hyphenIdx) as BettingOptionType;
        const metaStr = optionKey.slice(hyphenIdx + 1);
        try {
          metadata = JSON.parse(metaStr);
        } catch {
          metadata = undefined;
        }
      } else {
        optionType = optionKey as BettingOptionType;
      }
      
      optionName = generateOptionLabel(optionType, metadata, matchType);
    } catch (e) {
      optionName = optionKey; // Fallback to optionKey if generation fails
    }

    // Enforce active option before locking escrow (tolerant to meta key order and optional innings in meta)
    const candidateKeys: string[] = (() => {
      const keys: string[] = [optionKey];
      const hyphenIdx = optionKey.indexOf('-');
      if (hyphenIdx > 0) {
        const type = optionKey.slice(0, hyphenIdx);
        const metaStr = optionKey.slice(hyphenIdx + 1);
        try {
          const meta = JSON.parse(metaStr);
          const withInnings = { ...meta, innings } as any;
          const altWithInnings = { innings, ...(meta || {}) } as any;
          const sorted = (obj: any) => {
            const out: any = {};
            Object.keys(obj).sort().forEach(k => { out[k] = obj[k]; });
            return out;
          };
          keys.push(`${type}-${JSON.stringify(sorted(meta))}`);
          keys.push(`${type}-${JSON.stringify(sorted(withInnings))}`);
          keys.push(`${type}-${JSON.stringify(withInnings)}`);
          keys.push(`${type}-${JSON.stringify(altWithInnings)}`);
        } catch {}
      }
      return Array.from(new Set(keys));
    })();

    let chosenOptionKey = '';
    for (const k of candidateKeys) {
      try {
        const isActive = await isOptionActive(fixtureId, innings, k);
        if (isActive) { chosenOptionKey = k; break; }
      } catch (e) {
      }
    }
    if (!chosenOptionKey) {
      res.status(400).json({ success: false, message: 'Option is not active' });
      return;
    }
    // Fixture FK removed from schema; no need to verify or sync

    // Ensure sufficient wallet balance and create DB row + escrow hold
    const offerId = uuidv4();
    const publicId = generatePublicId();

    // Store team IDs for ALL options (useful for display and settlement)
    let makerTeamId = null;
    let takerTeamId = null;
    let matchLocalteamId = localteamIdFromClient;
    let matchVisitorteamId = visitorteamIdFromClient;
    
    if (optionKey === 'MATCH_WINNER') {
      // For Match Winner: set maker's selected team and calculate taker's team
      makerTeamId = makerTeamIdFromClient || (expectedValue ? Number(expectedValue) : null);
      
      // Calculate taker's team (opposite of maker)
      if (matchLocalteamId && matchVisitorteamId && makerTeamId) {
        if (makerTeamId === matchLocalteamId) {
          takerTeamId = matchVisitorteamId;
        } else if (makerTeamId === matchVisitorteamId) {
          takerTeamId = matchLocalteamId;
        }
      }
      
    } else {
      // For other options: just store match team IDs (no maker/taker concept)
    }
    
    // ✅ CRITICAL FIX: Combine escrow lock + bet creation in SINGLE ATOMIC TRANSACTION
    // This prevents race conditions where escrow is locked but bet creation fails
    try {
      await prisma.$transaction(async (tx) => {
        // Step 1: Get wallet and validate balance
        const wallet = await tx.wallet.findUnique({ where: { userId } });
        
        if (!wallet) {
          throw new Error('Wallet not found');
        }
        
        const currentBalance = wallet.balance.toNumber();
        
        if (currentBalance < amountTotal) {
          throw new Error(`Insufficient balance. Required: ${amountTotal}, Available: ${currentBalance}`);
        }
        
        // Step 2: ATOMIC lock coins using increment/decrement
        const updatedWallet = await tx.wallet.update({
          where: { userId },
          data: {
            balance: { decrement: amountTotal },
            lockedBalance: { increment: amountTotal },
          },
        });
        
        // Safety check: balance should not go negative
        if (updatedWallet.balance.toNumber() < 0) {
          throw new Error('Insufficient balance - concurrent modification detected');
        }
        
        // Step 3: Create escrow lock transaction record
        await tx.transaction.create({
          data: {
            userId,
            walletId: wallet.id,
            type: 'ESCROW_LOCK',
            amount: -amountTotal,
            balanceBefore: currentBalance,
            balanceAfter: updatedWallet.balance.toNumber(),
            referenceId: offerId,
            referenceType: 'BET_OFFER',
            description: `Escrow lock: ${amountTotal} coins for bet offer`,
            status: 'COMPLETED',
          },
        });
        
        // Step 4: Create bet offer (within same transaction)
        await tx.betOffer.create({
          data: {
            id: offerId,
            publicId,
            userId,
            fixtureId,
            innings,
            optionKey,
            side: normalizedSide,
            expectedValue: expectedValue ?? null,
            amountTotal,
            amountOpen: amountTotal,
            status: 'open',
            oddsType,
            takeProfit,
            expectedReturn,
            localteamName,
            visitorteamName,
            // Match Winner team IDs
            makerTeamId,
            takerTeamId,
            localteamId: matchLocalteamId,
            visitorteamId: matchVisitorteamId,
          },
        });
      }, {
        // Use Serializable isolation for maximum safety
        isolationLevel: 'Serializable',
        maxWait: 5000,
        timeout: 15000,
      });
      
    } catch (dbErr: any) {
      // Transaction already rolled back - no manual refund needed
      throw dbErr;
    }

    const record: OfferRedisRecord = {
      offerId,
      userId,
      fixtureId,
      innings,
      optionKey,
      optionName,
      side: normalizedSide,
      expectedValue,
      amountOpen: amountTotal,
      amountTotal,
      createdAt: Date.now(),
      publicId,
      oddsType,
      takeProfit,
      expectedReturn,
      localteamName: localteamName || undefined,
      visitorteamName: visitorteamName || undefined,
    };
    
    try {
      await writeOffer(record);
    } catch (e: any) {
      // Silently fail if Redis write fails
    }

    // Broadcast new offer and balance update
    try {
      const io = getIO();
      
      // Fetch fixture data for socket payload
      let fixtureData: any = null;
      try {
        const cricketDataService = (await import('../services/cricketDataService')).default;
        fixtureData = await cricketDataService.getFixtureById(fixtureId, 'localteam,visitorteam,league');
      } catch (err) {
      }
      
      const offerPayload = {
        offerId,
        publicId,
        amountOpen: amountTotal,
        amountTotal,
        side: normalizedSide,
        expectedValue: expectedValue ?? null,
        userId,
        oddsType,
        takeProfit,
        expectedReturn,
        createdAt: Date.now(),
        localteamName,
        visitorteamName,
        optionName,
        fixtureId,
        innings,
        optionKey,
        // Add match metadata for better display
        isLive: fixtureData?.live || false,
        matchType: fixtureData?.type || null,
        leagueName: fixtureData?.league?.name || null,
      };
      
      // ✅ CRITICAL FIX: Broadcast to specific option room (for Live Offers section)
      io.to(buildOptionRoom(fixtureId, innings, optionKey)).emit('offer:new', offerPayload);
      
      // ✅ NEW: Also broadcast to global match room (for More Betting Opportunities section)
      io.to(`match_${fixtureId}`).emit('global_offer:new', offerPayload);
      
      
      // Broadcast balance update to user's room
      const updatedWallet = await prisma.wallet.findUnique({ where: { userId } });
      if (updatedWallet) {
        io.to(`user_${userId}`).emit('balance_updated', {
          balance: updatedWallet.balance.toNumber(),
          lockedBalance: updatedWallet.lockedBalance.toNumber(),
        });
      }
    } catch (err: any) {
    }

    res.json({ success: true, data: { offerId, publicId } });
  } catch (error: any) {
    const friendlyMsg = error?.message?.includes('Insufficient') ? 'Insufficient balance' : 
                        error?.message?.includes('Wallet not found') ? 'Wallet not found' :
                        'Failed to create offer';
    res.status(400).json({ success: false, message: friendlyMsg });
  }
}

export async function acceptOffer(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Check if user account is active and email is verified
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { isActive: true, emailVerified: true, firstName: true },
    });

    if (!user) {
      res.status(404).json({ success: false, message: 'User not found' });
      return;
    }

    if (!user.emailVerified) {
      res.status(403).json({ 
        success: false, 
        message: 'Please verify your email address before accepting offers. Logout and login to verify.',
        code: 'EMAIL_NOT_VERIFIED',
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ 
        success: false, 
        message: 'Your account is currently inactive. Please contact support.',
        code: 'ACCOUNT_INACTIVE',
      });
      return;
    }

    const rawBody2: any = (req as any).body;
    const body2: any = typeof rawBody2 === 'string' ? (rawBody2 ? JSON.parse(rawBody2) : {}) : (rawBody2 || {});
    const { offerId: bOfferId, amountToAccept: bAmt } = body2 as any;
    const { offerId: qOfferId, amountToAccept: qAmt } = (req.query as any) || {};
    const offerId = String((bOfferId ?? qOfferId) || '').trim();
    const amountToAccept = Number(bAmt ?? qAmt); // This is the taker's stake (not maker's amountOpen)
    
    // ✅ PRODUCTION SECURITY: Comprehensive validation for accept offer
    const acceptValidation: string[] = [];
    
    // Validate offerId (must be valid cuid/uuid format with hyphens allowed)
    if (!offerId || offerId.length < 8 || offerId.length > 50 || !/^[a-z0-9_-]+$/i.test(offerId)) {
      acceptValidation.push('invalid offerId format');
    }
    
    // Validate amountToAccept (positive number, reasonable limits)
    if (!Number.isFinite(amountToAccept) || Number.isNaN(amountToAccept) || amountToAccept <= 0) {
      acceptValidation.push('amountToAccept must be positive number');
    }
    
    // ✅ SECURITY: Prevent huge amounts (anti-exploit)
    if (Number.isFinite(amountToAccept) && amountToAccept > 1000000) {
      acceptValidation.push('amountToAccept exceeds maximum limit (1,000,000)');
    }
    
    // ✅ SECURITY: Prevent micro amounts (anti-spam)
    if (Number.isFinite(amountToAccept) && amountToAccept > 0 && amountToAccept < 0.01) {
      acceptValidation.push('amountToAccept must be at least 0.01');
    }
    
    if (acceptValidation.length > 0) {
      res.status(400).json({ 
        success: false, 
        message: 'Invalid or suspicious input detected. Please check your values.' 
      });
      return;
    }

    const redisOffer = await getOffer(offerId);
    if (!redisOffer) {
      res.status(404).json({ success: false, message: 'Offer not found' });
      return;
    }

    if (redisOffer.userId === userId) {
      res.status(400).json({ success: false, message: 'Cannot accept your own offer' });
      return;
    }

    // Calculate taker's actual stake based on P2P logic
    // IMPORTANT: Must use proportional expected return based on remaining amount
    const makerStakeRemaining = redisOffer.amountOpen;
    const originalMakerStake = redisOffer.amountTotal;
    const originalExpectedReturn = redisOffer.expectedReturn || (originalMakerStake * 2);
    
    // Calculate proportional expected return based on remaining stake
    const proportionalExpectedReturn = originalMakerStake > 0
      ? (makerStakeRemaining / originalMakerStake) * originalExpectedReturn
      : makerStakeRemaining * 2;
    
    const takerRequiredStake = proportionalExpectedReturn - makerStakeRemaining;
    
    // Use the taker's calculated stake
    let takerActualStake = amountToAccept;
    
    // Handle floating point precision: if amounts are very close (within 0.02), use the exact required stake
    if (Math.abs(takerActualStake - takerRequiredStake) < 0.02) {
      takerActualStake = takerRequiredStake;
    }
    
    // Verify taker has enough balance for their actual stake
    if (takerActualStake > takerRequiredStake) {
      res.status(400).json({ success: false, message: `Maximum stake is ${takerRequiredStake.toFixed(2)} coins` });
      return;
    }
    
    // Calculate how much of maker's offer is being matched (proportional)
    let makerPortionMatched = takerRequiredStake > 0
      ? (takerActualStake / takerRequiredStake) * makerStakeRemaining
      : 0;
    
    // Handle floating point precision for makerPortionMatched
    // If very close to makerStakeRemaining, use exact makerStakeRemaining
    if (Math.abs(makerPortionMatched - makerStakeRemaining) < 0.02) {
      makerPortionMatched = makerStakeRemaining;
    }
    
    // Round to 2 decimal places
    makerPortionMatched = Math.round(makerPortionMatched * 100) / 100;
    
    // ✅ CRITICAL FIX: Combine escrow lock + acceptance in SINGLE ATOMIC TRANSACTION
    // First check Redis, then do everything in one DB transaction
    
    // Atomic decrement in Redis (use maker portion matched)
    const dec = await acceptInRedis(redisOffer, makerPortionMatched);
    if ('error' in dec) {
      res.status(400).json({ success: false, message: dec.error });
      return;
    }

    // Reflect acceptance in DB with atomic escrow lock
    const acceptance = await prisma.$transaction(async (tx) => {
      // Step 1: Lock taker's coins atomically
      const takerWallet = await tx.wallet.findUnique({ where: { userId } });
      
      if (!takerWallet) {
        throw new Error('Wallet not found');
      }
      
      const takerBalance = takerWallet.balance.toNumber();
      
      if (takerBalance < takerActualStake) {
        throw new Error(`Insufficient balance. Required: ${takerActualStake}, Available: ${takerBalance}`);
      }
      
      // ATOMIC: Lock taker's coins
      const updatedTakerWallet = await tx.wallet.update({
        where: { userId },
        data: {
          balance: { decrement: takerActualStake },
          lockedBalance: { increment: takerActualStake },
        },
      });
      
      // Safety check
      if (updatedTakerWallet.balance.toNumber() < 0) {
        throw new Error('Insufficient balance - concurrent modification detected');
      }
      
      // Record escrow lock transaction
      await tx.transaction.create({
        data: {
          userId,
          walletId: takerWallet.id,
          type: 'ESCROW_LOCK',
          amount: -takerActualStake,
          balanceBefore: takerBalance,
          balanceAfter: updatedTakerWallet.balance.toNumber(),
          referenceId: offerId,
          referenceType: 'BET_ACCEPT',
          description: `Escrow lock: ${takerActualStake} coins for bet acceptance`,
          status: 'COMPLETED',
        },
      });
      
      // Step 2: Now process the offer acceptance
      const offer = await tx.betOffer.findUnique({ where: { id: offerId } });
      if (!offer) {
        throw new Error('Offer not found');
      }
      const offerOpen = (offer.amountOpen as any)?.toNumber ? (offer.amountOpen as any).toNumber() : Number(offer.amountOpen as any);
      if (offer.status === 'closed' || offerOpen <= 0) {
        throw new Error('Offer already closed');
      }
      
      // Handle floating point precision in validation
      // Allow small difference (0.02 coins)
      if (offerOpen < makerPortionMatched - 0.02) {
        throw new Error(`Insufficient open amount. Available: ${offerOpen.toFixed(2)}, Requested: ${makerPortionMatched.toFixed(2)}`);
      }

      // For Match Winner, use team IDs from BetOffer (now properly stored)
      let takerTeamId = null;
      let takerSide = null;
      let makerTeamName = null;
      let takerTeamName = null;
      
      if (offer.optionKey === 'MATCH_WINNER') {
        const makerSide = String(offer.side || '').toUpperCase();
        
        // Use stored team IDs from BetOffer table
        const storedMakerTeamId = (offer as any).makerTeamId;
        const storedTakerTeamId = (offer as any).takerTeamId;
        const storedLocalteamId = (offer as any).localteamId;
        const storedVisitorteamId = (offer as any).visitorteamId;
        
        // Taker is on opposite side
        if (makerSide === 'LOCALTEAM') {
          takerSide = 'VISITORTEAM';
          makerTeamName = offer.localteamName;
          takerTeamName = offer.visitorteamName;
          takerTeamId = storedTakerTeamId || storedVisitorteamId; // Use stored or inferred
        } else if (makerSide === 'VISITORTEAM') {
          takerSide = 'LOCALTEAM';
          makerTeamName = offer.visitorteamName;
          takerTeamName = offer.localteamName;
          takerTeamId = storedTakerTeamId || storedLocalteamId; // Use stored or inferred
        }
        
      }
      
      // Get team IDs from BetOffer for Match Winner
      const legMakerTeamId = offer.optionKey === 'MATCH_WINNER' ? ((offer as any).makerTeamId || null) : null;
      const legTakerTeamId = takerTeamId || ((offer as any).takerTeamId || null);
      
      const leg = await tx.betAcceptLeg.create({
        data: {
          offerId,
          makerUserId: offer.userId,
          takerUserId: userId,
          amount: takerActualStake, // Store taker's actual stake
          // Store team IDs directly in columns (not just termsSnapshot)
          makerTeamId: legMakerTeamId,
          takerTeamId: legTakerTeamId,
          termsSnapshot: JSON.stringify({
            fixtureId: offer.fixtureId,
            innings: offer.innings,
            optionKey: offer.optionKey,
            side: offer.side, // Maker's side
            expectedValue: offer.expectedValue, // Maker's prediction
            makerStake: makerPortionMatched,
            takerStake: takerActualStake,
            makerTeamId: legMakerTeamId,
            takerTeamId: legTakerTeamId,
            makerSide: offer.optionKey === 'MATCH_WINNER' ? offer.side : undefined,
            takerSide: takerSide,
            makerTeamName: makerTeamName,
            takerTeamName: takerTeamName,
          }),
          status: 'live',
        },
      });
      
      let newOpen = offerOpen - makerPortionMatched;
      
      // Round to 2 decimal places
      newOpen = Math.round(newOpen * 100) / 100;
      
      // If newOpen is very small (< 0.01), consider it closed
      if (newOpen < 0.01) {
        newOpen = 0;
      }
      
      await tx.betOffer.update({
        where: { id: offerId },
        data: { amountOpen: newOpen, status: newOpen > 0 ? 'partially_filled' : 'closed' },
      });

      return { legId: leg.id, newOpen };
    }, {
      // Use Serializable isolation for maximum safety against race conditions
      isolationLevel: 'Serializable',
      maxWait: 5000,
      timeout: 15000,
    });

    // Update Redis with new amountOpen
    try {
      const updatedRedisOffer = await getOffer(offerId);
      if (updatedRedisOffer) {
        // Redis should already be updated by acceptInRedis, just verify
      }
    } catch (err: any) {
    }

    // Broadcast update and balance updates for both maker and taker
    try {
      const io = getIO();
      const room = buildOptionRoom(redisOffer.fixtureId, redisOffer.innings, redisOffer.optionKey);
      
      // Calculate matched portions for the offer after this acceptance
      const offerAfterAccept = await prisma.betOffer.findUnique({
        where: { id: offerId },
        include: {
          acceptLegs: {
            where: { status: 'live' }
          }
        }
      });
      
      let totalMatchedMakerStake = 0;
      let matchedLegsCount = 0;
      
      if (offerAfterAccept?.acceptLegs) {
        matchedLegsCount = offerAfterAccept.acceptLegs.length;
        offerAfterAccept.acceptLegs.forEach((leg: any) => {
          try {
            const terms = JSON.parse(leg.termsSnapshot || '{}');
            totalMatchedMakerStake += Number(terms.makerStake || 0);
          } catch {}
        });
      }
      
      const amountTotal = offerAfterAccept?.amountTotal 
        ? (typeof offerAfterAccept.amountTotal.toNumber === 'function' ? offerAfterAccept.amountTotal.toNumber() : Number(offerAfterAccept.amountTotal))
        : redisOffer.amountTotal;
      
      const expectedReturn = redisOffer.expectedReturn || (redisOffer.amountTotal * 2);
      const matchedExpectedReturn = amountTotal > 0 
        ? (totalMatchedMakerStake / amountTotal) * expectedReturn 
        : 0;
      
      
      const updatePayload = {
        offerId,
        userId: redisOffer.userId, // ✅ Add userId for frontend filtering
        amountOpen: acceptance.newOpen,
        amountTotal: redisOffer.amountTotal,
        status: acceptance.newOpen > 0 ? 'partially_filled' : 'closed',
        amountMatched: totalMatchedMakerStake,
        matchedLegsCount,
        matchedExpectedReturn,
      };
      
      // Broadcast offer update to all users in the option room
      
      // ✅ Broadcast to specific option room (for Live Offers section)
      io.to(room).emit('offer:update', updatePayload);
      
      // ✅ NEW: Also broadcast to global match room (for More Betting Opportunities section)
      io.to(`match_${redisOffer.fixtureId}`).emit('global_offer:update', updatePayload);
      
      // Also broadcast to maker's user room (for My Bets page) - with full details
      io.to(`user_${redisOffer.userId}`).emit('offer:update', updatePayload);
      
      // Broadcast balance to taker
      const takerWallet = await prisma.wallet.findUnique({ where: { userId } });
      if (takerWallet) {
        io.to(`user_${userId}`).emit('balance_updated', {
          balance: takerWallet.balance.toNumber(),
          lockedBalance: takerWallet.lockedBalance.toNumber(),
        });
      }
      
      // Broadcast balance to maker
      const makerWallet = await prisma.wallet.findUnique({ where: { userId: redisOffer.userId } });
      if (makerWallet) {
        io.to(`user_${redisOffer.userId}`).emit('balance_updated', {
          balance: makerWallet.balance.toNumber(),
          lockedBalance: makerWallet.lockedBalance.toNumber(),
        });
      }
    } catch (err: any) {
    }

    res.json({ success: true, data: { legId: acceptance.legId, newOpen: acceptance.newOpen } });
  } catch (error: any) {
    // ✅ Transaction already handles rollback automatically
    // No manual refund needed since we use atomic transactions
    logger.error(`[acceptOffer] Error: ${error?.message}`, { userId: req.user?.id, error });
    
    const friendlyMsg = error?.message || 'Failed to accept offer';
    res.status(400).json({ success: false, message: friendlyMsg });
  }
}

export async function cancelOffer(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Parse body with fallback (same pattern as other endpoints)
    const rawBody: any = (req as any).body;
    const body: any = typeof rawBody === 'string' ? (rawBody ? JSON.parse(rawBody) : {}) : (rawBody || {});
    const { offerId: bodyOfferId } = body;
    const { offerId: queryOfferId } = (req.query as any) || {};
    const offerId = String(bodyOfferId ?? queryOfferId ?? '');
    
    if (!offerId) {
      res.status(400).json({ success: false, message: 'Offer ID is required' });
      return;
    }

    const offer = await prisma.betOffer.findUnique({ where: { id: offerId } });
    if (!offer) {
      res.status(404).json({ success: false, message: 'Offer not found' });
      return;
    }
    
    if (offer.userId !== userId) {
      res.status(403).json({ success: false, message: 'You can only cancel your own offers' });
      return;
    }

    const openAmt = (offer.amountOpen as any)?.toNumber ? (offer.amountOpen as any).toNumber() : Number(offer.amountOpen as any);
    
    if (offer.status === 'cancelled') {
      res.status(400).json({ success: false, message: 'This offer is already cancelled' });
      return;
    }
    
    if (openAmt <= 0 || offer.status === 'closed') {
      res.status(400).json({ success: false, message: 'This offer has been fully matched and cannot be cancelled' });
      return;
    }

    // Refund maker for open amount and mark cancelled
    // ✅ CRITICAL FIX: Use atomic operations to prevent race conditions
    
    await prisma.$transaction(async (tx) => {
      const wallet = await tx.wallet.findUnique({ where: { userId } });
      if (!wallet) {
        throw new Error('Wallet not found');
      }
      
      const currentLocked = wallet.lockedBalance.toNumber();
      const currentBalance = wallet.balance.toNumber();
      
      // Ensure we don't refund more than what's locked
      const amountToRefund = Math.min(openAmt, currentLocked);
      
      if (amountToRefund > 0) {
        // ATOMIC: Refund locked coins to available balance
        const updatedWallet = await tx.wallet.update({ 
          where: { userId }, 
          data: { 
            lockedBalance: { decrement: amountToRefund },
            balance: { increment: amountToRefund },
          } 
        });
        
        // Safety check: locked balance should not go negative
        if (updatedWallet.lockedBalance.toNumber() < 0) {
          throw new Error('Locked balance went negative - concurrent modification detected');
        }
        
        // Record refund transaction
        await tx.transaction.create({
          data: {
            userId,
            walletId: wallet.id,
            type: 'ESCROW_RELEASE',
            amount: amountToRefund,
            balanceBefore: currentBalance,
            balanceAfter: updatedWallet.balance.toNumber(),
            referenceId: offerId,
            referenceType: 'BET_OFFER_CANCEL',
            description: `Escrow refund: ${amountToRefund} coins from cancelled offer`,
            status: 'COMPLETED',
          },
        });
      }
      
      await tx.betOffer.update({ 
        where: { id: offerId }, 
        data: { 
          amountOpen: 0, 
          status: 'cancelled' 
        } 
      });
    }, {
      isolationLevel: 'Serializable',
      maxWait: 5000,
      timeout: 10000,
    });

    // Remove from Redis book and broadcast cancellation + balance
    const r = await getOffer(offerId);
    if (r) {
      await removeOffer(r);
      try {
        const io = getIO();
        const room = buildOptionRoom(r.fixtureId, r.innings, r.optionKey);
        
        // Broadcast to option room
        io.to(room).emit('offer:cancelled', { offerId });
        
        // Also broadcast to maker's user room (for My Bets page)
        io.to(`user_${userId}`).emit('offer:cancelled', { offerId });
        
        // Broadcast balance update to maker
        const makerWallet = await prisma.wallet.findUnique({ where: { userId } });
        if (makerWallet) {
          io.to(`user_${userId}`).emit('balance_updated', {
            balance: makerWallet.balance.toNumber(),
            lockedBalance: makerWallet.lockedBalance.toNumber(),
          });
        }
      } catch {}
    }

    res.json({ success: true, message: 'Offer cancelled successfully' });
  } catch (error: any) {
    
    const friendlyMsg = error?.message?.includes('Wallet not found') 
      ? 'Wallet error. Please contact support.' 
      : error?.message || 'Failed to cancel offer. Please try again.';
    
    res.status(400).json({ success: false, message: friendlyMsg });
  }
}

export async function listOffers(req: Request, res: Response): Promise<void> {
  try {
    const { fixtureId, innings, optionKey, limit = 100 } = req.query as any;
    if (!fixtureId || !innings || !optionKey) {
      res.status(400).json({ success: false, message: 'fixtureId, innings and optionKey are required' });
      return;
    }
    const zkey = OfferKeys.offersByOption(Number(fixtureId), Number(innings), String(optionKey));
    const ids = await (await import('../config/redis')).default.zrange(zkey, 0, Number(limit) - 1);
    const records = [] as any[];
    for (const id of ids) {
      const r = await getOffer(id);
      if (r) records.push(r);
    }
    res.json({ success: true, data: records });
  } catch (error: any) {
    res.status(400).json({ success: false, message: 'Failed to load offers' });
  }
}

/**
 * Get global offers from all matches for marketplace display
 * Returns recent offers sorted by creation time
 */
export async function getGlobalOffers(req: Request, res: Response): Promise<void> {
  try {
    const { limit = 15, offset = 0, excludeUserId, fixtureId } = req.query as any;
    const maxLimit = Math.min(Number(limit), 50); // Cap at 50 per request for performance
    const offsetNum = Math.max(0, Number(offset) || 0);
    const fixtureIdFilter = fixtureId ? Number(fixtureId) : null;
    
    
    // Get all open AND partially_filled offers from database
    const offers = await prisma.betOffer.findMany({
      where: {
        status: { in: ['open', 'partially_filled'] }, // ✅ Include partially filled offers!
        amountOpen: { gt: 0.01 }, // Only offers with meaningful amount
        ...(excludeUserId ? { userId: { not: String(excludeUserId) } } : {}),
        ...(fixtureIdFilter ? { fixtureId: fixtureIdFilter } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: (maxLimit + offsetNum) * 3, // Get more to filter after joining with fixtures
    });
    
    
    if (offers.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }
    
    // Get unique fixture IDs
    const fixtureIds = [...new Set(offers.map(o => o.fixtureId))];
    
    // ✅ FIX: Use cricketDataService to get fixture data (not just database)
    // This ensures we get match data even if not synced to DB yet
    const cricketDataService = (await import('../services/cricketDataService')).default;
    
    const fixtureMap = new Map();
    
    // Fetch each fixture from API
    for (const fixtureId of fixtureIds) {
      try {
        const fixture = await cricketDataService.getFixtureById(
          fixtureId,
          'localteam,visitorteam,league'
        );
        
        if (fixture) {
          fixtureMap.set(fixtureId, fixture);
        }
      } catch (err) {
      }
    }
    
    
    // Join offers with fixture data and filter
    const offersWithFixtures = offers
      .map(offer => {
        const fixture = fixtureMap.get(offer.fixtureId);
        return { offer, fixture };
      })
      .filter(({ fixture }) => {
        // Filter out offers without fixture data or from finished matches
        if (!fixture) return false;
        const status = String(fixture.status || '').toUpperCase();
        const isFinished = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS'].some(s => status.includes(s));
        return !isFinished;
      });
    
    // Prioritize live matches
    const sorted = offersWithFixtures.sort((a, b) => {
      // Live matches first
      if (a.fixture?.live && !b.fixture?.live) return -1;
      if (!a.fixture?.live && b.fixture?.live) return 1;
      
      // Then by creation time (recent first)
      return new Date(b.offer.createdAt).getTime() - new Date(a.offer.createdAt).getTime();
    });
    
    // Get total count before pagination
    const totalCount = sorted.length;
    
    // Apply offset and limit for pagination
    const paginatedOffers = sorted.slice(offsetNum, offsetNum + maxLimit);
    const hasMore = (offsetNum + maxLimit) < totalCount;
    
    // Format response with match info
    const formatted = paginatedOffers.map(({ offer, fixture }) => ({
      offerId: offer.id,
      publicId: offer.publicId,
      fixtureId: offer.fixtureId,
      innings: offer.innings,
      optionKey: offer.optionKey,
      side: offer.side,
      expectedValue: offer.expectedValue?.toNumber(),
      amountOpen: offer.amountOpen.toNumber(),
      amountTotal: offer.amountTotal.toNumber(),
      userId: offer.userId,
      oddsType: offer.oddsType,
      takeProfit: offer.takeProfit?.toNumber(),
      expectedReturn: offer.expectedReturn?.toNumber(),
      createdAt: new Date(offer.createdAt).getTime(),
      // Match details - prefer offer table data (saved at creation), fallback to fixture
      localteamName: offer.localteamName || fixture?.localteam?.name || null,
      visitorteamName: offer.visitorteamName || fixture?.visitorteam?.name || null,
      localteamCode: fixture?.localteam?.code || null,
      visitorteamCode: fixture?.visitorteam?.code || null,
      matchType: fixture?.type || null,
      leagueName: fixture?.league?.name || null,
      isLive: fixture?.live || false,
      // Computed match name
      matchName: (offer.localteamName || fixture?.localteam?.name) && (offer.visitorteamName || fixture?.visitorteam?.name)
        ? `${offer.localteamName || fixture?.localteam?.name} vs ${offer.visitorteamName || fixture?.visitorteam?.name}`
        : null,
    }));
    
    
    res.json({ 
      success: true, 
      data: formatted,
      pagination: {
        total: totalCount,
        offset: offsetNum,
        limit: maxLimit,
        hasMore
      }
    });
    
  } catch (error: any) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to load offers. Please try again.' 
    });
  }
}

export async function getMyOffers(req: AuthRequest, res: Response): Promise<void> {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    // Get time range from query params (default: 24 hours)
    const { timeRange = '24h' } = req.query as { timeRange?: string };
    
    // Calculate date filter based on time range
    const now = new Date();
    let dateFilter: Date | undefined;
    
    switch (timeRange) {
      case '24h':
        dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '48h':
        dateFilter = new Date(now.getTime() - 48 * 60 * 60 * 1000);
        break;
      case '7d':
        dateFilter = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        dateFilter = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      default:
        dateFilter = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    }

    // Fetch offers created by the user with time filter
    const createdOffers = await prisma.betOffer.findMany({
      where: {
        userId,
        ...(dateFilter ? { createdAt: { gte: dateFilter } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    // Fetch all legs where user is MAKER (to show matched portions)
    const makerLegs = await prisma.betAcceptLeg.findMany({
      where: {
        makerUserId: userId,
        ...(dateFilter ? { createdAt: { gte: dateFilter } } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    // Group maker legs by offerId to calculate matched amounts
    const legsByOfferId = makerLegs.reduce((acc, leg) => {
      if (!acc[leg.offerId]) {
        acc[leg.offerId] = [];
      }
      acc[leg.offerId]!.push(leg);
      return acc;
    }, {} as Record<string, any[]>);

    // Fetch fixture details for all created offers
    const fixtureIds = [...new Set(createdOffers.map(o => o.fixtureId))];
    const fixtures = await prisma.fixture.findMany({
      where: { id: { in: fixtureIds } },
      include: {
        localteam: true,
        visitorteam: true,
      },
    });
    const fixtureMap = new Map(fixtures.map(f => [f.id, f]));

    // Fetch all offer legs where user is TAKER (accepted offers from others)
    const acceptedLegs = await prisma.betAcceptLeg.findMany({
      where: {
        takerUserId: userId, // Only show offers this user accepted
        ...(dateFilter ? { createdAt: { gte: dateFilter } } : {}),
      },
      include: {
        offer: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    // Format created offers with match details and matched portions
    const formattedCreated = createdOffers.map((offer: any) => {
      // Use stored team names first, fallback to fixture lookup
      let localteamName = offer.localteamName;
      let visitorteamName = offer.visitorteamName;
      
      // If no stored names, try to get from fixture
      if (!localteamName || !visitorteamName) {
        const fixture = fixtureMap.get(offer.fixtureId);
        if (fixture) {
          localteamName = localteamName || fixture.localteam?.name;
          visitorteamName = visitorteamName || fixture.visitorteam?.name;
        }
      }
      
      // Final fallback
      localteamName = localteamName || 'Unknown Team';
      visitorteamName = visitorteamName || 'Unknown Team';
      const matchName = `${localteamName} vs ${visitorteamName}`;
      
      // Calculate matched portions from legs
      const legs = legsByOfferId[offer.id] || [];
      const matchedLegsCount = legs.length;
      
      // Calculate total matched amount (sum of all taker stakes in matched legs)
      let totalMatchedAmount = 0;
      let totalMatchedMakerStake = 0;
      
      legs.forEach((leg: any) => {
        const takerStake = typeof leg.amount?.toNumber === 'function' ? leg.amount.toNumber() : Number(leg.amount || 0);
        totalMatchedAmount += takerStake;
        
        // Parse termsSnapshot to get makerStake
        try {
          const terms = JSON.parse(leg.termsSnapshot || '{}');
          const makerStake = Number(terms.makerStake || 0);
          totalMatchedMakerStake += makerStake;
        } catch {}
      });
      
      const amountTotal = typeof offer.amountTotal?.toNumber === 'function' ? offer.amountTotal.toNumber() : Number(offer.amountTotal);
      const amountOpen = typeof offer.amountOpen?.toNumber === 'function' ? offer.amountOpen.toNumber() : Number(offer.amountOpen);
      const expectedReturn = typeof offer.expectedReturn?.toNumber === 'function' ? offer.expectedReturn.toNumber() : Number(offer.expectedReturn || 0);
      
      // Calculate matched expected return (proportional)
      const matchedExpectedReturn = amountTotal > 0 
        ? (totalMatchedMakerStake / amountTotal) * expectedReturn 
        : 0;
      
      // ✅ IMPROVED: Better status calculation
      let displayStatus = offer.status; // Start with database status
      const settledLegs = legs.filter((l: any) => l.status === 'settled');
      const liveLegs = legs.filter((l: any) => l.status === 'live');
      
      // Only override status if there are settled legs (for won/lost display)
      if (settledLegs.length > 0 && liveLegs.length === 0 && amountOpen <= 0.01) {
        const wonLegs = settledLegs.filter((l: any) => l.winnerId === userId);
        const lostLegs = settledLegs.filter((l: any) => l.loserId === userId);
        
        if (wonLegs.length > 0 && lostLegs.length === 0) {
          displayStatus = 'won';
        } else if (lostLegs.length > 0 && wonLegs.length === 0) {
          displayStatus = 'lost';
        } else if (wonLegs.length > 0 && lostLegs.length > 0) {
          displayStatus = 'mixed';
        } else {
          displayStatus = 'settled';
        }
      }
      // ✅ CRITICAL: Don't override to 'live' if offer is open/partially_filled
      // Keep the actual offer status (open, partially_filled, etc.) so cancel button shows
      
      return {
        id: offer.id,
        publicId: offer.publicId,
        fixtureId: offer.fixtureId,
        innings: offer.innings,
        optionKey: offer.optionKey,
        side: offer.side,
        expectedValue: offer.expectedValue,
        amountTotal,
        amountOpen,
        amountMatched: totalMatchedMakerStake,
        matchedLegsCount,
        matchedExpectedReturn,
        status: displayStatus,
        oddsType: offer.oddsType || 'positive',
        takeProfit: typeof offer.takeProfit?.toNumber === 'function' ? offer.takeProfit.toNumber() : Number(offer.takeProfit || 0),
        expectedReturn,
        createdAt: offer.createdAt,
        type: 'created' as const,
        matchName,
        localteamName,
        visitorteamName,
      };
    });

    // Format accepted legs with match details
    const formattedAccepted = acceptedLegs.map((leg: any) => {
      const offer = leg.offer;
      
      // Use stored team names from offer, fallback to fixture lookup
      let localteamName = offer?.localteamName;
      let visitorteamName = offer?.visitorteamName;
      
      if (!localteamName || !visitorteamName) {
        const fixtureId = offer?.fixtureId;
        const fixture = fixtureId ? fixtureMap.get(fixtureId) : null;
        localteamName = localteamName || fixture?.localteam?.name || 'Unknown Team';
        visitorteamName = visitorteamName || fixture?.visitorteam?.name || 'Unknown Team';
      }
      
      const matchName = `${localteamName} vs ${visitorteamName}`;
      
      // Calculate proportional expected return for partial accepts
      const takerStake = typeof leg.amount?.toNumber === 'function' ? leg.amount.toNumber() : Number(leg.amount);
      const makerStake = typeof offer?.amountTotal?.toNumber === 'function' ? offer.amountTotal.toNumber() : Number(offer?.amountTotal || 0);
      const makerExpectedReturn = typeof offer?.expectedReturn?.toNumber === 'function' ? offer.expectedReturn.toNumber() : Number(offer?.expectedReturn || 0);
      
      // P2P calculation: taker expected return = taker stake + maker portion matched
      const takerRequiredStake = makerExpectedReturn - makerStake;
      const makerPortionMatched = takerRequiredStake > 0 ? (takerStake / takerRequiredStake) * makerStake : 0;
      const takerExpectedReturn = takerStake + makerPortionMatched;
      
      let displayStatus = leg.status;
      if (leg.status === 'settled' && leg.winnerId && leg.loserId) {
        if (leg.winnerId === userId) {
          displayStatus = 'won';
        } else if (leg.loserId === userId) {
          displayStatus = 'lost';
        }
      }
      
      // Check if offer is refunded
      let finalDisplayStatus = displayStatus;
      if (displayStatus === 'cancelled' && offer?.status === 'refunded') {
        finalDisplayStatus = 'refunded';
      }
      
      // For Match Winner taker, determine their actual selected team
      let takerSelectedTeam = null;
      if (offer?.optionKey === 'MATCH_WINNER') {
        try {
          const terms = JSON.parse(leg.termsSnapshot || '{}');
          
          // BEST: Use stored takerTeamName (what user actually saw)
          if (terms.takerTeamName) {
            takerSelectedTeam = terms.takerTeamName;
          } else {
            // Fallback for old bets - calculate opposite from maker's side
            if (offer.side === 'LOCALTEAM') {
              takerSelectedTeam = visitorteamName;
            } else if (offer.side === 'VISITORTEAM') {
              takerSelectedTeam = localteamName;
            }
            
          }
        } catch (e) {
          // Fallback to opposite logic
          if (offer.side === 'LOCALTEAM') {
            takerSelectedTeam = visitorteamName;
          } else if (offer.side === 'VISITORTEAM') {
            takerSelectedTeam = localteamName;
          }
        }
      }
      
      return {
        id: leg.id,
        offerId: leg.offerId,
        publicId: offer?.publicId,
        fixtureId: offer?.fixtureId,
        innings: offer?.innings,
        optionKey: offer?.optionKey,
        side: offer?.side,
        expectedValue: offer?.expectedValue,
        amount: takerStake,
        status: finalDisplayStatus,
        createdAt: leg.createdAt,
        role: 'taker', // Always taker since we only fetch takerUserId matches
        type: 'accepted' as const,
        termsSnapshot: leg.termsSnapshot,
        // Betting details from offer
        oddsType: offer?.oddsType || 'positive',
        takeProfit: typeof offer?.takeProfit?.toNumber === 'function' ? offer.takeProfit.toNumber() : Number(offer?.takeProfit || 0),
        expectedReturn: takerExpectedReturn, // Use calculated proportional return
        // Match details
        matchName,
        localteamName,
        visitorteamName,
        takerSelectedTeam, // ✨ NEW: Explicit team name for taker
        winnerId: leg.winnerId,
        loserId: leg.loserId,
        actualValue: leg.actualValue,
        settledAt: leg.settledAt,
        commission: typeof leg.commission?.toNumber === 'function' ? leg.commission.toNumber() : Number(leg.commission || 0),
      };
    });

    res.json({
      success: true,
      data: {
        created: formattedCreated,
        accepted: formattedAccepted,
      },
    });
  } catch (error: any) {
    res.status(400).json({ success: false, message: 'Failed to load your offers' });
  }
}


