export type BettingOptionType =
  | 'MATCH_WINNER'
  | 'FIRST_OVER_TOTAL'
  | 'OVER_TOTAL'
  | 'FIRST_INNINGS_TOTAL'
  | 'MULTI_OVER_TOTAL';

export type BettingOption = {
  type: BettingOptionType;
  description: string;
  active: boolean;
  expiresAt: string | null;
  meta?: {
    over?: number;
    start?: number;
    end?: number;
    innings?: 1 | 2;
    targetValue?: number;
  };
};


