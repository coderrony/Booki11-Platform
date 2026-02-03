import { apiRequest } from './index';

export const offersApi = {
  list: (params: { fixtureId: number; innings: number; optionKey: string; limit?: number }) =>
    apiRequest(`/api/v1/offers?${new URLSearchParams({
      fixtureId: String(params.fixtureId),
      innings: String(params.innings),
      optionKey: params.optionKey,
      ...(params.limit ? { limit: String(params.limit) } : {})
    })}`),

  create: (data: { 
    fixtureId: number; 
    innings: number; 
    optionKey: string; 
    side: string; 
    expectedValue?: number; 
    amountTotal: number; 
    oddsType?: string; 
    takeProfit?: number; 
    expectedReturn?: number; 
    localteamName?: string; 
    visitorteamName?: string;
    makerTeamId?: number;
    localteamId?: number;
    visitorteamId?: number;
  }) => {
    const qs = new URLSearchParams({
      fixtureId: String(data.fixtureId),
      innings: String(data.innings),
      optionKey: data.optionKey,
      side: data.side,
      ...(data.expectedValue != null ? { expectedValue: String(data.expectedValue) } : {}),
      amountTotal: String(data.amountTotal),
      ...(data.oddsType ? { oddsType: data.oddsType } : {}),
      ...(data.takeProfit != null ? { takeProfit: String(data.takeProfit) } : {}),
      ...(data.expectedReturn != null ? { expectedReturn: String(data.expectedReturn) } : {}),
      ...(data.localteamName ? { localteamName: data.localteamName } : {}),
      ...(data.visitorteamName ? { visitorteamName: data.visitorteamName } : {}),
      ...(data.makerTeamId != null ? { makerTeamId: String(data.makerTeamId) } : {}),
      ...(data.localteamId != null ? { localteamId: String(data.localteamId) } : {}),
      ...(data.visitorteamId != null ? { visitorteamId: String(data.visitorteamId) } : {}),
    }).toString();
    return apiRequest(`/api/v1/offers/create?${qs}`, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : String(Date.now()) }
    });
  },

  accept: (data: { offerId: string; amountToAccept: number }) => {
    // Round to 2 decimal places to avoid floating point issues
    const roundedAmount = Math.round(data.amountToAccept * 100) / 100;
    
    // Send via both query params and body for compatibility
    const qs = new URLSearchParams({
      offerId: data.offerId,
      amountToAccept: roundedAmount.toFixed(2), // Use toFixed to ensure 2 decimal places in string
    }).toString();
    
    return apiRequest(`/api/v1/offers/accept?${qs}`, {
      method: 'POST',
      body: JSON.stringify({ ...data, amountToAccept: roundedAmount }),
      headers: { 'Idempotency-Key': (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : String(Date.now()) }
    });
  },

  cancel: (data: { offerId: string }) => {
    // Send via both query params and body for compatibility
    const qs = new URLSearchParams({
      offerId: data.offerId,
    }).toString();
    
    return apiRequest(`/api/v1/offers/cancel?${qs}`, {
      method: 'POST',
      body: JSON.stringify(data),
      headers: { 'Idempotency-Key': (typeof crypto !== 'undefined' && 'randomUUID' in crypto) ? crypto.randomUUID() : String(Date.now()) }
    });
  },

  getMyOffers: (params?: { timeRange?: '24h' | '48h' | '7d' | '30d' }) => {
    const queryParams = params?.timeRange ? `?timeRange=${params.timeRange}` : '?timeRange=24h';
    return apiRequest(`/api/v1/offers/my-offers${queryParams}`);
  },

  getGlobalOffers: (params?: { limit?: number; offset?: number; excludeUserId?: string; fixtureId?: number }) => {
    const queryParams = new URLSearchParams({
      ...(params?.limit ? { limit: String(params.limit) } : {}),
      ...(params?.offset !== undefined ? { offset: String(params.offset) } : {}),
      ...(params?.excludeUserId ? { excludeUserId: params.excludeUserId } : {}),
      ...(params?.fixtureId ? { fixtureId: String(params.fixtureId) } : {}),
    }).toString();
    return apiRequest(`/api/v1/offers/global${queryParams ? `?${queryParams}` : ''}`);
  },
};


