/**
 * Commission intake endpoint
 * Accepts fire-and-forget settlement commission notifications from booki11-backend
 * Distributes commission based on promo codes and stores in database
 * 
 * Distribution rules:
 * - 0 promo codes: 100% to admin
 * - 1 promo code: 10% to partner, 90% to admin
 * - 2+ promo codes: 20% split equally among partners, 80% to admin
 * 
 * Security: Validates API key from booki11-backend
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { apiLogger as logger } from '@/utils/logger';
import prisma from '@/lib/prisma';
import { calculateCommissionDistribution, roundAmount } from '@/utils/commissionUtils';
import { getWeekStartDate } from '@/utils/dateUtils';

// Zod schema to validate incoming payload
const CommissionSchema = z.object({
  promo: z.array(z.string()).default([]),
  commissionAmount: z.number().nonnegative(),
  metadata: z.any().optional(),
});

export async function POST(req: NextRequest) {
  const startTime = Date.now();
  
  try {
    // Verify API key from backend for security
    const apiKey = req.headers.get('x-api-key');
    const expectedKey = process.env.BACKEND_API_KEY || 'bara11-backend-secret-key';
    
    if (apiKey !== expectedKey) {
      logger.warn(`[Commission] ❌ Unauthorized request - Invalid API key provided`);
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401 }
      );
    }

    const json = await req.json().catch(() => ({}));
    
    // ✅ Log raw request for debugging
    logger.info(`[Commission] 📥 Incoming request: amount=$${json.commissionAmount}, promos=${JSON.stringify(json.promo || [])}`);
    
    // ✅ Gracefully handle invalid commission
    if (json.commissionAmount === undefined || json.commissionAmount === null || json.commissionAmount <= 0) {
      logger.warn(`[Commission] ⚠️ Skipping - invalid commission amount: ${json.commissionAmount}`);
      return NextResponse.json({
        success: true,
        message: 'Skipped - invalid commission amount'
      });
    }
    
    const payload = CommissionSchema.parse(json);

    // Get the week start date for this commission
    const weekStartDate = getWeekStartDate();

    // Find admin user (first admin found)
    const adminUser = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
      select: { id: true, email: true },
    });

    if (!adminUser) {
      logger.error('[Commission] ❌ CRITICAL: No admin user found in database!');
      return NextResponse.json(
        { success: false, message: 'Admin user not found' },
        { status: 500 }
      );
    }

    // Build promo code to user ID map
    const promoCodeToUserMap = new Map<string, string>();
    
    if (payload.promo.length > 0) {
      const partners = await prisma.user.findMany({
        where: {
          promoCode: { in: payload.promo },
          role: 'PARTNER',
          status: 'APPROVED', // Only approved partners get commission
        },
        select: {
          id: true,
          promoCode: true,
          email: true,
        },
      });

      for (const partner of partners) {
        if (partner.promoCode) {
          promoCodeToUserMap.set(partner.promoCode, partner.id);
        }
      }
      
      if (partners.length > 0) {
        logger.info(`[Commission] 👥 Found ${partners.length} valid partner(s): ${partners.map(p => p.email).join(', ')}`);
      } else {
        logger.info(`[Commission] 👤 No valid partners found - 100% goes to Admin`);
      }
    } else {
      logger.info(`[Commission] 👤 No promo codes provided - 100% goes to Admin`);
    }

    // Calculate commission distribution
    const distributions = calculateCommissionDistribution(
      payload.promo,
      payload.commissionAmount,
      adminUser.id,
      promoCodeToUserMap
    );

    // Create commission records in database
    const commissionRecords = await Promise.all(
      distributions.map(dist =>
        prisma.commission.create({
          data: {
            userId: dist.userId,
            amount: roundAmount(dist.amount),
            currency: 'USD',
            promoCode: dist.promoCode,
            percentage: dist.percentage,
            totalAmount: payload.commissionAmount,
            status: 'PENDING',
            weekStartDate,
            metadata: (payload.metadata || {}) as Prisma.JsonObject,
          },
        })
      )
    );

    const processingTime = Date.now() - startTime;
    
    // ✅ Detailed success log
    const distributionSummary = distributions.map(d => 
      `${d.isAdmin ? 'Admin' : `Partner(${d.promoCode})`}: $${roundAmount(d.amount).toFixed(2)} (${d.percentage || 100}%)`
    ).join(' | ');
    
    logger.info(
      `[Commission] ✅ SUCCESS in ${processingTime}ms | Total: $${payload.commissionAmount.toFixed(2)} | Distribution: ${distributionSummary}`
    );

    // Respond success
    return NextResponse.json({
      success: true,
      distributionCount: commissionRecords.length,
      distributions: distributions.map(d => ({
        type: d.isAdmin ? 'admin' : 'partner',
        amount: roundAmount(d.amount),
        percentage: d.percentage
      })),
      processingTime: `${processingTime}ms`
    });
  } catch (error: any) {
    const processingTime = Date.now() - startTime;
    
    // Validation or unexpected error
    logger.error(`[Commission] ❌ ERROR in ${processingTime}ms: ${error?.message || 'unknown'}`);
    if (error?.stack) {
      logger.error(`[Commission] Stack: ${error.stack}`);
    }
    
    return NextResponse.json(
      { success: false, message: 'Failed to process commission' },
      { status: 500 }
    );
  }
}


