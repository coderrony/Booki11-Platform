
import cricketDataService from './cricketDataService';
import { CommissionService } from './payments/commissionService';
import { EscrowService } from './payments/escrowService';
import redis from '../config/redis';
import prisma from '../config/database';

const SETTLEMENT_DELAY_MS = parseInt(process.env.SETTLEMENT_DELAY_MS || '180000'); // 3 minutes default
const SETTLEMENT_QUEUE_KEY = 'settlement:queue';

interface SettlementItem {
  id: string;
  fixtureId: number;
  optionType: string;
  optionMeta?: any;
  betAcceptanceIds: string[];
  scheduledAt: number;
  dueAt: number;
}

export async function scheduleSettlement(
  fixtureId: number,
  optionType: string,
  optionMeta: any,
  betAcceptanceIds: string[]
): Promise<void> {
  try {
    const now = Date.now();
    const dueAt = now + SETTLEMENT_DELAY_MS;
    
    const settlementItem: SettlementItem = {
      id: `${fixtureId}-${optionType}-${JSON.stringify(optionMeta)}-${now}`,
      fixtureId,
      optionType,
      optionMeta,
      betAcceptanceIds,
      scheduledAt: now,
      dueAt
    };
    
    await redis.zadd(SETTLEMENT_QUEUE_KEY, dueAt, JSON.stringify(settlementItem));
    
  } catch (error) {
  }
}

export async function processSettlementQueue(): Promise<void> {
  try {
    const now = Date.now();
    
    const dueItems = await redis.zrangebyscore(SETTLEMENT_QUEUE_KEY, 0, now, 'WITHSCORES');
    
    for (let i = 0; i < dueItems.length; i += 2) {
      const itemData = dueItems[i] as string;
      const score = dueItems[i + 1];
      
      try {
        const settlementItem: SettlementItem = JSON.parse(itemData);
        await processSettlement(settlementItem);
        
        await redis.zrem(SETTLEMENT_QUEUE_KEY, itemData);
      } catch (error) {
        await redis.zrem(SETTLEMENT_QUEUE_KEY, itemData);
      }
    }
  } catch (error) {
  }
}

async function processSettlement(item: SettlementItem): Promise<void> {
  try {
    const { fixtureId, optionType, optionMeta, betAcceptanceIds } = item;
    
    const actualValue = await fetchActualValue(fixtureId, optionType, optionMeta);
    if (actualValue === null) {
      return;
    }
    
    const betAcceptances = await prisma.betAcceptance.findMany({
      where: {
        id: { in: betAcceptanceIds },
        status: 'ACTIVE'
      },
      include: {
        bet: true,
        acceptor: true
      }
    });
    
    for (const acceptance of betAcceptances) {
      await settleBetAcceptance(acceptance, actualValue);
    }
    
  } catch (error) {
  }
}

async function fetchActualValue(fixtureId: number, optionType: string, optionMeta: any): Promise<number | null> {
  try {
    switch (optionType) {
      case 'MATCH_WINNER':
        return await getMatchWinner(fixtureId);
      
      case 'FIRST_OVER_TOTAL':
        return await getOverRuns(fixtureId, 1, 1);
      
      case 'OVER_TOTAL':
        const over = optionMeta?.over || 1;
        return await getOverRuns(fixtureId, 1, over);
      
      case 'FIRST_INNINGS_TOTAL':
        return await getFirstInningsTotal(fixtureId);
      
      case 'MULTI_OVER_TOTAL':
        const start = optionMeta?.start || 1;
        const end = optionMeta?.end || 12;
        return await getRangeRuns(fixtureId, 1, start, end);
      
      default:
        return null;
    }
  } catch (error) {
    return null;
  }
}

async function getMatchWinner(fixtureId: number): Promise<number | null> {
  try {
    const fixture = await cricketDataService.getFixtureById(fixtureId);
    if (fixture?.winnerTeamId) {
      return Number(fixture.winnerTeamId);
    }
    return null;
  } catch (error) {
    return null;
  }
}

async function getOverRuns(fixtureId: number, innings: number, over: number): Promise<number | null> {
  try {
    const fixture = await cricketDataService.getFixtureById(fixtureId);
    
    if (!fixture?.scoreboards) return null;
    
    const targetScoreboard = fixture.scoreboards.find((sb: any) => 
      sb.type === (innings === 1 ? 'home' : 'away')
    );
    
    if (!targetScoreboard?.score) return null;
    
    return targetScoreboard.score;
  } catch (error) {
    return null;
  }
}

async function getFirstInningsTotal(fixtureId: number): Promise<number | null> {
  try {
    const fixture = await cricketDataService.getFixtureById(fixtureId);
    
    if (!fixture?.scoreboards) return null;
    
    const firstInningsScore = fixture.scoreboards.find((sb: any) => 
      sb.type === 'home'
    );
    
    return firstInningsScore?.score || null;
  } catch (error) {
    return null;
  }
}

async function getRangeRuns(fixtureId: number, innings: number, startOver: number, endOver: number): Promise<number | null> {
  try {
    const fixture = await cricketDataService.getFixtureById(fixtureId);
    
    if (!fixture?.scoreboards) return null;
    
    const targetScoreboard = fixture.scoreboards.find((sb: any) => 
      sb.type === (innings === 1 ? 'home' : 'away')
    );
    
    return targetScoreboard?.score || null;
  } catch (error) {
    return null;
  }
}

async function settleBetAcceptance(acceptance: any, actualValue: number): Promise<void> {
  try {
    const { bet, acceptor } = acceptance;
    const targetValue = bet.targetValue || 0;
    const isOverBet = bet.selection === 'OVER';
    const isWinner = isOverBet ? actualValue > targetValue : actualValue < targetValue;
    
    const winnerId = isWinner ? acceptance.acceptorId : bet.creatorId;
    const winnerStake = isWinner ? acceptance.acceptorStake : bet.creatorStake;
    const loserStake = isWinner ? bet.creatorStake : acceptance.acceptorStake;
    
    const totalPot = winnerStake + loserStake;
    const profit = loserStake;
    const commissionRate = await CommissionService.getCurrentCommissionRate();
    const commission = profit * commissionRate;
    const netPayout = totalPot - commission;
    
    await prisma.betAcceptance.update({
      where: { id: acceptance.id },
      data: {
        status: 'SETTLED',
        winnerId,
        creatorPayout: winnerId === bet.creatorId ? netPayout : 0,
        acceptorPayout: winnerId === acceptance.acceptorId ? netPayout : 0,
        commissionDeducted: commission,
        settledAt: new Date()
      }
    });
    
    await EscrowService.releaseEscrowCoins(
      winnerId === bet.creatorId ? acceptance.acceptorId : bet.creatorId,
      winnerId,
      netPayout,
      acceptance.id,
      'BET_SETTLEMENT'
    );
    
  } catch (error) {
  }
}

export async function handleAbandonedMatch(fixtureId: number): Promise<void> {
  try {
    const activeAcceptances = await prisma.betAcceptance.findMany({
      where: {
        bet: { fixtureId },
        status: 'ACTIVE'
      },
      include: { bet: true }
    });
    
    for (const acceptance of activeAcceptances) {
      const betMeta = (acceptance.bet as any).meta || {};
      const canSettle = await canSettleOption(acceptance.bet.betType, betMeta, fixtureId);
      
      if (canSettle) {
        await scheduleSettlement(
          fixtureId,
          acceptance.bet.betType,
          betMeta,
          [acceptance.id]
        );
      } else {
        await refundBetAcceptance(acceptance);
      }
    }
    
  } catch (error) {
  }
}

async function canSettleOption(optionType: string, optionMeta: any, fixtureId: number): Promise<boolean> {
  try {
    const actualValue = await fetchActualValue(fixtureId, optionType, optionMeta);
    return actualValue !== null;
  } catch (error) {
    return false;
  }
}

async function refundBetAcceptance(acceptance: any): Promise<void> {
  try {
    await prisma.betAcceptance.update({
      where: { id: acceptance.id },
      data: {
        status: 'CANCELLED',
        settledAt: new Date()
      }
    });
    
    await EscrowService.releaseEscrowCoins(
      acceptance.acceptorId,
      acceptance.bet.creatorId,
      acceptance.bet.creatorStake,
      acceptance.id,
      'BET_REFUND'
    );
    await EscrowService.releaseEscrowCoins(
      acceptance.bet.creatorId,
      acceptance.acceptorId,
      acceptance.acceptorStake,
      acceptance.id,
      'BET_REFUND'
    );
    
  } catch (error) {
  }
}

export function startSettlementProcessor(): void {
  setInterval(async () => {
    await processSettlementQueue();
  }, 30000); // Process every 30 seconds
  
}
