/**
 * Zod-like runtime types for offers (placeholder typed interfaces)
 * We will validate inputs in controllers using explicit checks for now to match existing middleware style.
 */

export interface CreateOfferInput {
  fixtureId: number;
  innings: number;
  optionKey: string; // e.g., 'match_winner' or 'over_1_runs'
  side: 'FOR' | 'AGAINST' | 'OVER' | 'UNDER';
  expectedValue?: number; // e.g., 8 for runs
  amountTotal: number; // maker stake
}

export interface AcceptOfferInput {
  offerId: string;
  amountToAccept: number; // taker stake against maker
}

export interface OfferRedisRecord {
  offerId: string;
  userId: string;
  fixtureId: number;
  innings: number;
  optionKey: string;
  optionName?: string;
  side: string;
  expectedValue?: number;
  amountOpen: number;
  amountTotal: number;
  createdAt: number;
  publicId: string; // 6-8 digits
  oddsType?: string;
  takeProfit?: number;
  expectedReturn?: number;
  localteamName?: string;
  visitorteamName?: string;
}

export function buildOptionRoom(fixtureId: number, innings: number, optionKey: string): string {
  return `match:${fixtureId}:${innings}:${optionKey}`;
}


