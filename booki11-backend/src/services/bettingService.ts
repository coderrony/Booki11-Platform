import { BetType } from '../types';

export class BettingService {
  static calculateAcceptorStake(creatorStake: number, creatorOdds: number): number {
    if (creatorOdds > 0) {
      return creatorStake * (1 + Math.abs(creatorOdds) / 100);
    } else {
      return creatorStake * (1 - Math.abs(creatorOdds) / 100);
    }
  }

  static calculatePayout(stake: number, odds: number, isWinner: boolean): number {
    if (!isWinner) return 0;
    
    if (odds > 0) {
      const profit = stake * (odds / 100);
      return stake + profit;
    } else {
      const profit = stake * (100 / Math.abs(odds)) - stake;
      return stake + profit;
    }
  }

  static calculatePartialAcceptance(
    originalCreatorStake: number,
    originalOdds: number,
    partialStake: number
  ) {
    const requiredAcceptorStake = this.calculateAcceptorStake(partialStake, originalOdds);
    
    return {
      acceptedCreatorStake: partialStake,
      requiredAcceptorStake,
      remainingCreatorStake: originalCreatorStake - partialStake,
      potSize: partialStake + requiredAcceptorStake
    };
  }

  static validateBetCreation(
    betType: BetType,
    stake: number,
    odds: number,
    targetValue?: number
  ): { isValid: boolean; error?: string } {
    if (stake < 1) {
      return { isValid: false, error: 'Minimum stake is 1 coin' };
    }

    if (stake > 10000) {
      return { isValid: false, error: 'Maximum stake is 10,000 coins' };
    }

    if (Math.abs(odds) > 500) {
      return { isValid: false, error: 'Odds must be between -500% and +500%' };
    }

    if (odds === 0) {
      return { isValid: false, error: 'Odds cannot be 0%' };
    }

    if (betType === BetType.OVER_UNDER) {
      if (!targetValue || targetValue < 0) {
        return { isValid: false, error: 'Target value must be positive for over/under bets' };
      }
      
      if (targetValue > 1000) {
        return { isValid: false, error: 'Target value cannot exceed 1000' };
      }
    }

    return { isValid: true };
  }

  static adjustOverUnderTarget(targetValue: number): number {
    return targetValue + 0.5;
  }

  static getOppositeOdds(odds: number): number {
    return -odds;
  }

  static calculateCommission(winnings: number, commissionRate: number = 0.05): number {
    return winnings * commissionRate;
  }
}
