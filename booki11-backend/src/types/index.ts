import { Decimal } from '@prisma/client/runtime/library';

export interface User {
  id: string;
  email: string;
  emailVerified: boolean;
  phone: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: Date | null;
  country?: string | null;
  isActive: boolean;
  referralCode?: string | null;
  referredBy?: string | null;
  specialCommissionRate?: Decimal | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone: string;
  dateOfBirth?: string;
  country?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  token?: string;
  user?: Omit<User, 'passwordHash'>;
}

export interface EmailVerificationRequest {
  token: string;
}

export interface ResendVerificationRequest {
  email: string;
}

export interface CricketFixture {
  id: number;
  league_id: number;
  season_id: number;
  stage_id?: number;
  round?: string;
  localteam_id: number;
  visitorteam_id: number;
  starting_at: string;
  type: string;
  live: boolean;
  status: string;
  note?: string;
  venue_id?: number;
  toss_won_team_id?: number;
  winner_team_id?: number;
  total_overs_played?: number;
  elected?: string;
  localteam?: CricketTeam;
  visitorteam?: CricketTeam;
  league?: CricketLeague;
  season?: CricketSeason;
  scoreboards?: CricketScoreboard[];
}

export interface CricketTeam {
  id: number;
  name: string;
  code?: string;
  image_path?: string;
  country_id?: number;
}

export interface CricketLeague {
  id: number;
  name: string;
  code?: string;
  image_path?: string;
  country_id?: number;
}

export interface CricketSeason {
  id: number;
  name: string;
  code?: string;
}

export interface CricketScoreboard {
  team_id: number;
  type: string;
  score?: number;
  wickets?: number;
  overs?: number;
}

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

export enum TransactionType {
  DEPOSIT = 'DEPOSIT',
  WITHDRAWAL = 'WITHDRAWAL',
  BET_STAKE = 'BET_STAKE',
  BET_PAYOUT = 'BET_PAYOUT',
  P2P_BUY = 'P2P_BUY',
  P2P_SELL = 'P2P_SELL',
  COMMISSION = 'COMMISSION',
  TRANSFER = 'TRANSFER',
  ESCROW_LOCK = 'ESCROW_LOCK',
  ESCROW_RELEASE = 'ESCROW_RELEASE'
}

export enum TransactionStatus {
  PENDING = 'PENDING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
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

export interface BetResponse {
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
  createdAt: Date;
  creator: {
    id: string;
    firstName: string;
    lastName: string;
  };
  fixture: {
    id: number;
    localteam: { name: string; code: string };
    visitorteam: { name: string; code: string };
    startingAt: Date;
    status: string;
  };
}

export interface BetAcceptanceResponse {
  id: string;
  betId: string;
  acceptorId: string;
  acceptedStake: number;
  acceptorStake: number;
  acceptorOddsPercentage: number;
  status: BetAcceptanceStatus;
  createdAt: Date;
}

export interface PartialAcceptanceCalculation {
  acceptedCreatorStake: number;
  requiredAcceptorStake: number;
  remainingCreatorStake: number;
  potSize: number;
}
