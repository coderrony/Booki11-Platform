export enum BetType {
  MATCH_WINNER = 'MATCH_WINNER',
  OVER_UNDER = 'OVER_UNDER',
  TOSS = 'TOSS'
}

export enum BetStatus {
  OPEN = 'OPEN',
  MATCHED = 'MATCHED',
  SETTLED = 'SETTLED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED'
}

export enum BetAcceptanceStatus {
  ACTIVE = 'ACTIVE',
  SETTLED = 'SETTLED',
  CANCELLED = 'CANCELLED'
}

export interface CreateMatchWinnerBetRequest {
  fixtureId: number;
  selectedTeam: string;
  oddsPercentage: number;
  stake: number;
}

export interface CreateOverUnderBetRequest {
  fixtureId: number;
  targetValue: number;
  isOver: boolean;
  oddsPercentage: number;
  stake: number;
  description: string;
}

export interface AcceptBetRequest {
  betId: string;
  acceptanceType: 'full' | 'partial';
  acceptedStake?: number;
}

export interface Bet {
  id: string;
  creatorId: string;
  fixtureId: number;
  betType: BetType;
  selection: string;
  targetValue?: number;
  oddsPercentage: number;
  creatorStake: number;
  requiredAcceptorStake: number;
  totalPot: number;
  remainingStake: number;
  status: BetStatus;
  description?: string;
  createdAt: string;
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  fixture: {
    id: number;
    localteam: { name: string; code: string };
    visitorteam: { name: string; code: string };
    startingAt: string;
    status: string;
  };
  acceptances?: BetAcceptance[];
}

export interface BetAcceptance {
  id: string;
  betId: string;
  acceptorId: string;
  acceptedStake: number;
  acceptorStake: number;
  acceptorOddsPercentage: number;
  status: BetAcceptanceStatus;
  createdAt: string;
  acceptor: {
    id: string;
    firstName: string;
    lastName: string;
  };
}

export interface WalletBalance {
  balance: number;
  lockedBalance: number;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  description?: string;
  status: string;
  createdAt: string;
}
