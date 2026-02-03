import { AcceptBetRequest, Bet, BetAcceptance, CreateMatchWinnerBetRequest, CreateOverUnderBetRequest } from "@/types/betting";
import { apiRequest } from "./index";

export const bettingApi = {
  createMatchWinnerBet: (data: CreateMatchWinnerBetRequest): Promise<{ success: boolean; data: Bet }> => apiRequest('/api/v1/bets/create-match-winner', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  createOverUnderBet: (data: CreateOverUnderBetRequest): Promise<{ success: boolean; data: Bet }> => apiRequest('/api/v1/bets/create-over-under', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  acceptBet: (betId: string, data: AcceptBetRequest): Promise<{ success: boolean; data: BetAcceptance }> => apiRequest(`/api/v1/bets/${betId}/accept`, {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  getBets: (params?: {
    fixtureId?: number;
    betType?: string;
    status?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ success: boolean; data: Bet[]; total: number }> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]: [string, any]) => {
        if (value !== undefined) queryParams.append(key, value.toString());
      });
    }
    const queryString = queryParams.toString();
    return apiRequest(`/api/v1/bets${queryString ? `?${queryString}` : ''}`);
  },

  getMyBets: (): Promise<{ success: boolean; data: { createdBets: Bet[]; acceptedBets: BetAcceptance[] } }> => apiRequest('/api/v1/bets/my-bets'),

  getBetDetails: (id: string): Promise<{ success: boolean; data: Bet }> => apiRequest(`/api/v1/bets/${id}/details`),
};
