export function calculateExpectedReturn(
  stakeAmount: number,
  oddsType: 'positive' | 'negative',
  takeProfit: number = 0
): number {
  if (!stakeAmount || stakeAmount <= 0) return 0;
  
  if (takeProfit === 0) {
    return stakeAmount * 2;
  }
  
  if (oddsType === 'positive') {
    const profitAmount = stakeAmount * (takeProfit / 100);
    return stakeAmount + profitAmount + stakeAmount;
  } else {
    const profitAmount = stakeAmount * (takeProfit / 100);
    return (stakeAmount - profitAmount) + stakeAmount;
  }
}

/**
 * Calculate counter-bet expected return for P2P betting
 * If maker has +20% odds with 10 stake (22 return), taker sees -20% with 10 stake (18 return)
 */
export function calculateCounterExpectedReturn(
  stakeAmount: number,
  oddsType: 'positive' | 'negative',
  profitPercentage: number
): number {
  // Reverse the odds type
  const counterOddsType = oddsType === 'positive' ? 'negative' : 'positive';
  return calculateExpectedReturn(stakeAmount, counterOddsType, profitPercentage);
}

/**
 * Get relative time string (e.g., "2 mins ago", "3 hours ago")
 */
export function getRelativeTime(timestamp: string | number): string {
  const now = Date.now();
  const createdTime = typeof timestamp === 'string' ? new Date(timestamp).getTime() : timestamp;
  const diffMs = now - createdTime;
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) return `${diffSec} sec${diffSec !== 1 ? 's' : ''} ago`;
  if (diffMin < 60) return `${diffMin} min${diffMin !== 1 ? 's' : ''} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour !== 1 ? 's' : ''} ago`;
  return `${diffDay} day${diffDay !== 1 ? 's' : ''} ago`;
}