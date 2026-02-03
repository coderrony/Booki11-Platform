import type { ReactNode } from 'react';
import type { CricketFixture } from '@/types/cricket';

export interface BettingOption {
  id: string;
  title: string;
  description: string;
  betType: 'MATCH_WINNER' | 'OVER_UNDER' | 'TOSS';
  selection?: string;
  targetValue?: number;
  isOver?: boolean;
  category: 'pre-match' | 'live' | 'powerplay' | 'over-specific';
  expiresAt?: string;
  icon: ReactNode;
  helpText?: string;
}

export interface FormData {
  oddsType: 'positive' | 'negative';
  takeProfit: string;
  stakeAmount: string;
  side: string;
  expectedRuns: string;
  overUnder: 'over' | 'under' | '';
  expectedReturn: number;
}

export interface FormErrors {
  side: string;
  overUnder: string;
  expectedRuns: string;
  stakeAmount: string;
}

export interface BettingOptionsSectionProps {
  fixture: CricketFixture;
  bettingOptions?: any[];
}


