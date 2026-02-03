/**
 * Settlement Monitoring Service
 * 
 * Purpose: Monitor settlement health and alert on issues
 * This helps identify stuck bets and settlement failures quickly
 */

import prisma from '../../config/database';
import logger from '../../utils/logger';

interface SettlementHealth {
  healthy: boolean;
  metrics: {
    totalLiveLegs: number;
    oldLiveLegs: number; // Stuck for > 1 hour
    veryOldLiveLegs: number; // Stuck for > 24 hours
    settledLast1Hour: number;
    cancelledLast1Hour: number;
    averageSettlementTime: number | null; // in minutes
  };
  alerts: string[];
}

/**
 * Check settlement system health
 */
export async function checkSettlementHealth(): Promise<SettlementHealth> {
  try {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    // Count live legs by age
    const [totalLive, oldLive, veryOldLive] = await Promise.all([
      prisma.betAcceptLeg.count({ where: { status: 'live' } }),
      prisma.betAcceptLeg.count({ 
        where: { 
          status: 'live',
          createdAt: { lt: oneHourAgo }
        } 
      }),
      prisma.betAcceptLeg.count({ 
        where: { 
          status: 'live',
          createdAt: { lt: oneDayAgo }
        } 
      })
    ]);

    // Count recent settlements and cancellations
    const [settledRecent, cancelledRecent] = await Promise.all([
      prisma.betAcceptLeg.count({
        where: {
          status: 'settled',
          settledAt: { gte: oneHourAgo }
        }
      }),
      prisma.betAcceptLeg.count({
        where: {
          status: 'cancelled',
          settledAt: { gte: oneHourAgo }
        }
      })
    ]);

    // Calculate average settlement time
    const recentSettled = await prisma.betAcceptLeg.findMany({
      where: {
        status: 'settled',
        settledAt: { gte: oneHourAgo },
        createdAt: { gte: oneDayAgo }
      },
      select: {
        createdAt: true,
        settledAt: true
      },
      take: 100
    });

    let averageSettlementTime: number | null = null;
    if (recentSettled.length > 0) {
      const times = recentSettled
        .filter(l => l.settledAt)
        .map(l => (l.settledAt!.getTime() - l.createdAt.getTime()) / 60000); // minutes
      
      averageSettlementTime = times.reduce((a, b) => a + b, 0) / times.length;
    }

    // Generate alerts
    const alerts: string[] = [];
    
    if (veryOldLive > 0) {
      alerts.push(`🚨 CRITICAL: ${veryOldLive} legs stuck for > 24 hours - IMMEDIATE ACTION REQUIRED`);
    }
    
    if (oldLive > 10) {
      alerts.push(`⚠️  WARNING: ${oldLive} legs stuck for > 1 hour - Review recommended`);
    }
    
    if (totalLive > 100) {
      alerts.push(`⚠️  WARNING: High number of live legs (${totalLive}) - Check settlement processor`);
    }
    
    if (averageSettlementTime && averageSettlementTime > 30) {
      alerts.push(`⚠️  WARNING: Slow settlement time (${averageSettlementTime.toFixed(1)} min avg)`);
    }
    
    if (settledRecent === 0 && totalLive > 0) {
      alerts.push(`⚠️  WARNING: No settlements in last hour but ${totalLive} legs pending`);
    }

    const healthy = alerts.length === 0;

    const health: SettlementHealth = {
      healthy,
      metrics: {
        totalLiveLegs: totalLive,
        oldLiveLegs: oldLive,
        veryOldLiveLegs: veryOldLive,
        settledLast1Hour: settledRecent,
        cancelledLast1Hour: cancelledRecent,
        averageSettlementTime
      },
      alerts
    };

    // Log if unhealthy
    if (!healthy) {
    } else {
    }

    return health;

  } catch (error: any) {
    return {
      healthy: false,
      metrics: {
        totalLiveLegs: 0,
        oldLiveLegs: 0,
        veryOldLiveLegs: 0,
        settledLast1Hour: 0,
        cancelledLast1Hour: 0,
        averageSettlementTime: null
      },
      alerts: ['Health check failed: ' + error?.message]
    };
  }
}

/**
 * Get detailed information about stuck bets for investigation
 */
export async function getStuckBets(): Promise<any[]> {
  try {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    
    const stuckLegs = await prisma.betAcceptLeg.findMany({
      where: {
        status: 'live',
        createdAt: { lt: oneHourAgo }
      },
      include: {
        offer: true,
        maker: { select: { id: true, firstName: true, lastName: true, email: true } },
        taker: { select: { id: true, firstName: true, lastName: true, email: true } }
      },
      orderBy: { createdAt: 'asc' },
      take: 50
    });

    const enriched = stuckLegs.map(leg => ({
      legId: leg.id,
      offerId: leg.offerId,
      publicId: leg.offer?.publicId || 'N/A',
      fixtureId: leg.offer?.fixtureId,
      optionKey: leg.offer?.optionKey,
      innings: leg.offer?.innings,
      maker: `${leg.maker.firstName} ${leg.maker.lastName}`,
      taker: `${leg.taker.firstName} ${leg.taker.lastName}`,
      amount: (leg.amount as any)?.toNumber?.() || Number(leg.amount),
      createdAt: leg.createdAt,
      ageMinutes: Math.floor((Date.now() - leg.createdAt.getTime()) / 60000),
      termsSnapshot: leg.termsSnapshot
    }));

    return enriched;

  } catch (error: any) {
    return [];
  }
}

/**
 * Start background monitoring (runs every 5 minutes)
 */
export function startSettlementMonitoring(): void {
  const MONITOR_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

  setInterval(async () => {
    try {
      // ✅ OPTIMIZATION: Only check health if we have live bets
      // Avoid unnecessary work when no matches are happening
      const liveBetsCount = await prisma.betAcceptLeg.count({
        where: { status: 'live' }
      });
      
      if (liveBetsCount === 0) {
        return;
      }
      
      const health = await checkSettlementHealth();
      
      if (!health.healthy) {
        // Get stuck bets for investigation
        const stuckBets = await getStuckBets();
      }
      
    } catch (error: any) {
    }
  }, MONITOR_INTERVAL_MS);

}

