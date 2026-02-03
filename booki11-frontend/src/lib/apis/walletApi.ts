import { apiRequest } from './index';

export const walletApi = {
  getBalance: () => apiRequest('/api/v1/wallet/balance'),
  
  getTransactions: (params?: { limit?: number; offset?: number }) => 
    apiRequest(`/api/v1/wallet/transactions?${new URLSearchParams(params as any).toString()}`),

  initiateTransfer: (data: { recipientEmail: string; amount: number }) =>
    apiRequest('/api/v1/wallet/transfer-coins', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  verifyTransfer: (data: { transferId: string; otp: string }) =>
    apiRequest('/api/v1/wallet/verify-transfer', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getTransferHistory: (params?: { limit?: number; offset?: number }) =>
    apiRequest(`/api/v1/wallet/transfer-history?${new URLSearchParams(params as any).toString()}`),

  getP2POrders: (params?: { orderType?: 'BUY' | 'SELL'; limit?: number; offset?: number }) =>
    apiRequest(`/api/v1/p2p/orders?${new URLSearchParams(params as any).toString()}`),

  createP2POrder: (data: {
    orderType: 'BUY' | 'SELL';
    coinAmount: number;
    pricePerCoin: number;
    minLimit?: number;
    maxLimit?: number;
    paymentMethods: Record<string, string>;
    description?: string;
  }) =>
    apiRequest('/api/v1/p2p/create-order', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMyTrades: (params?: { limit?: number; offset?: number }) =>
    apiRequest(`/api/v1/p2p/my-trades?${new URLSearchParams(params as any).toString()}`),

  createPaymentMethod: (data: { methodName: string; accountNumber: string; paymentDetails: string }) =>
    apiRequest('/api/v1/wallet/payment-methods', {
      method: 'POST',
      body: JSON.stringify(data),
   
    }),

  getPaymentMethods: () =>
    apiRequest('/api/v1/wallet/payment-methods'),

  updatePaymentMethod: (paymentMethodId: string, data: { methodName?: string; accountNumber?: string; paymentDetails?: string }) =>
    apiRequest(`/api/v1/wallet/payment-methods/${paymentMethodId}`, {
      method: 'PUT',
      body: JSON.stringify(data),
      
    }),

  deletePaymentMethod: (paymentMethodId: string) =>
    apiRequest(`/api/v1/wallet/payment-methods/${paymentMethodId}`, {
      method: 'DELETE',
    }),

  deleteP2POrder: (orderId: string) =>
    apiRequest(`/api/v1/p2p/orders/${orderId}`, {
      method: 'DELETE',
    }),

  getMyP2POrders: (params?: { limit?: number; offset?: number }) =>
    apiRequest(`/api/v1/p2p/my-orders?${new URLSearchParams(params as any).toString()}`),

  sendP2PMessage: (tradeId: string, content: string, messageType?: string) =>
    apiRequest(`/api/v1/p2p/trades/${tradeId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content, messageType }),
    }),

  getP2PMessages: (tradeId: string) =>
    apiRequest(`/api/v1/p2p/trades/${tradeId}/messages`),

  createP2PTrade: (orderId: string, tradeData: { tradeAmount: number; paymentMethod: string }) =>
    apiRequest(`/api/v1/p2p/${orderId}/trade`, {
      method: 'POST',
      body: JSON.stringify(tradeData),
    }),

  confirmP2PPayment: (tradeId: string) =>
    apiRequest(`/api/v1/p2p/trades/${tradeId}/confirm-payment`, {
      method: 'POST',
    }),

  acceptP2PPayment: (tradeId: string) =>
    apiRequest(`/api/v1/p2p/trades/${tradeId}/accept-payment`, {
      method: 'POST',
    }),

  getBankStats: () => 
    apiRequest('/api/v1/bank/stats'),
};
