export const calculateOppositeOdds = (originalOdds: number, takeProfit: number): number => {
  if (takeProfit === 0) return originalOdds;
  return originalOdds > 0 ? -Math.abs(originalOdds) : Math.abs(originalOdds);
};

export const calculateRequiredStake = (oddsPercentage: number, acceptedAmount: number): number => {
  return acceptedAmount * (Math.abs(oddsPercentage) / 100);
};


