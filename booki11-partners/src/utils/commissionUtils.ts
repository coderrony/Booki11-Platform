/**
 * Commission calculation utilities
 * Handles distribution logic based on promo code count
 */

export interface CommissionDistribution {
  userId: string;
  promoCode: string | null;
  amount: number;
  percentage: number | null;
  isAdmin: boolean;
}

/**
 * Calculate commission distribution based on promo codes
 * 
 * Distribution rules:
 * - 0 promo codes: 100% to admin
 * - 1 promo code: 10% to partner, 90% to admin
 * - 2+ promo codes: 20% split equally among partners, 80% to admin
 * 
 * @param promoCodes - Array of promo codes
 * @param totalCommission - Total commission amount
 * @param adminUserId - Admin user ID
 * @param promoCodeToUserMap - Map of promo code to user ID
 * @returns Array of commission distributions
 */
export function calculateCommissionDistribution(
  promoCodes: string[],
  totalCommission: number,
  adminUserId: string,
  promoCodeToUserMap: Map<string, string>
): CommissionDistribution[] {
  const distributions: CommissionDistribution[] = [];
  
  // Case 1: No promo codes - 100% to admin
  if (promoCodes.length === 0) {
    distributions.push({
      userId: adminUserId,
      promoCode: null,
      amount: totalCommission,
      percentage: null, // 100%, but we use null to indicate full amount
      isAdmin: true,
    });
    return distributions;
  }
  
  // Filter valid promo codes that have matching users
  const validPromoCodes = promoCodes.filter(code => promoCodeToUserMap.has(code));
  
  if (validPromoCodes.length === 0) {
    // No valid promo codes found, give everything to admin
    distributions.push({
      userId: adminUserId,
      promoCode: null,
      amount: totalCommission,
      percentage: null,
      isAdmin: true,
    });
    return distributions;
  }
  
  // Case 2: 1 promo code - 10% to partner, 90% to admin
  if (validPromoCodes.length === 1) {
    const promoCode = validPromoCodes[0];
    const userId = promoCodeToUserMap.get(promoCode)!;
    const partnerAmount = totalCommission * 0.1;
    const adminAmount = totalCommission * 0.9;
    
    // Partner commission
    distributions.push({
      userId,
      promoCode,
      amount: partnerAmount,
      percentage: 10,
      isAdmin: false,
    });
    
    // Admin commission
    distributions.push({
      userId: adminUserId,
      promoCode: null,
      amount: adminAmount,
      percentage: 90,
      isAdmin: true,
    });
    
    return distributions;
  }
  
  // Case 3: 2+ promo codes - 20% split equally among partners, 80% to admin
  const partnerTotalPercentage = 20;
  const adminPercentage = 80;
  const perPartnerPercentage = partnerTotalPercentage / validPromoCodes.length;
  const perPartnerAmount = (totalCommission * partnerTotalPercentage / 100) / validPromoCodes.length;
  const adminAmount = totalCommission * adminPercentage / 100;
  
  // Partner commissions
  for (const promoCode of validPromoCodes) {
    const userId = promoCodeToUserMap.get(promoCode)!;
    distributions.push({
      userId,
      promoCode,
      amount: perPartnerAmount,
      percentage: perPartnerPercentage,
      isAdmin: false,
    });
  }
  
  // Admin commission
  distributions.push({
    userId: adminUserId,
    promoCode: null,
    amount: adminAmount,
    percentage: adminPercentage,
    isAdmin: true,
  });
  
  return distributions;
}

/**
 * Round amount to 2 decimal places (for USD)
 */
export function roundAmount(amount: number): number {
  return Math.round(amount * 100) / 100;
}

