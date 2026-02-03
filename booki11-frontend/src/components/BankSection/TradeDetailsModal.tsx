'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { X, User, DollarSign, AlertTriangle } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import P2PChatComponent from './P2PChatComponent';

interface P2POrder {
  id: string;
  creatorId: string;
  orderType: 'BUY' | 'SELL';
  coinAmount: number;
  pricePerCoin: number;
  totalAmount: number;
  minLimit?: number;
  maxLimit?: number;
  paymentMethods: Record<string, string>;
  description?: string;
  creator: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
}

interface TradeDetailsModalProps {
  order: P2POrder;
  onClose: () => void;
  onTradeCreated: () => void;
}

export default function TradeDetailsModal({ order, onClose, onTradeCreated }: TradeDetailsModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [currentTrade, setCurrentTrade] = useState<any>(null);
  const [showChat, setShowChat] = useState(false);
  const [sellerPaymentMethods, setSellerPaymentMethods] = useState<any[]>([]);
  const [, setExistingTrade] = useState<any>(null);
  const [balance, setBalance] = useState<number>(0);
  const { user } = useAuth();

  // Use full order amount (no partial trades)
  const tradeAmount = order.coinAmount;

  // Calculate charge for selling (if user is selling to a BUY order)
  const TRANSFER_CHARGE_RATE = 0.20;
  const isSelling = order.orderType === 'BUY'; // User sells to BUY order
  const chargeAmount = isSelling ? Math.round((tradeAmount / 10) * TRANSFER_CHARGE_RATE * 100) / 100 : 0;
  const totalRequired = isSelling ? tradeAmount + chargeAmount : 0;

  const fetchBalance = useCallback(async () => {
    try {
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setBalance(data.data.balance || 0);
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    }
  }, []);

  const fetchSellerPaymentMethods = useCallback(async () => {
    try {
      // For BUY orders: user is selling, show user's payment methods
      // For SELL orders: user is buying, show order creator's payment methods (already in order.paymentMethods)
      if (order.orderType === 'BUY') {
        // User is selling - show user's payment methods
        const data = await walletApi.getPaymentMethods() as any;
        if (data.success) {
          setSellerPaymentMethods(data.data || []);
        }
      } else {
        // User is buying - convert order's payment methods to array format
        const methodsArray = Object.entries(order.paymentMethods).map(([id, name]) => ({
          id,
          methodName: name as string,
          accountNumber: '', // Will be filled from trade
          paymentDetails: ''
        }));
        setSellerPaymentMethods(methodsArray);
      }
    } catch {
      console.error('Failed to fetch payment methods');
    }
  }, [order.orderType, order.paymentMethods]);

  const checkExistingTrade = useCallback(async () => {
    try {
      const data = await walletApi.getMyTrades() as any;
      if (data.success) {
        const existing = data.data.find((trade: any) => 
          trade.orderId === order.id && 
          (trade.buyerId === user?.id || trade.sellerId === user?.id) &&
          trade.status !== 'CANCELLED'
        );
        if (existing) {
          setExistingTrade(existing);
          setCurrentTrade(existing);
          setShowChat(true);
        }
      }
    } catch {
      console.error('Failed to check existing trades');
    }
  }, [order.id, user?.id]);

  useEffect(() => {
    fetchBalance();
    fetchSellerPaymentMethods();
    checkExistingTrade();
  }, [fetchBalance, fetchSellerPaymentMethods, checkExistingTrade]);

  const handleCreateTrade = async () => {
    if (!selectedPaymentMethod) {
      setError('Please select a payment method');
      return;
    }

    // Validate balance for sellers (selling to BUY order)
    if (isSelling) {
      if (balance < totalRequired) {
        setError(`Insufficient balance. You need ${totalRequired.toFixed(2)} coins (${tradeAmount} coins + ${chargeAmount.toFixed(2)} charge) but have ${balance.toFixed(2)} coins.`);
        return;
      }
    }

    setLoading(true);
    setError('');

    try {
      const data = await walletApi.createP2PTrade(order.id, {
        tradeAmount: tradeAmount, // Full order amount
        paymentMethod: selectedPaymentMethod
      }) as any;

      if (data.success) {
        // console.log('[TradeDetailsModal] Trade created successfully:', data.data.id);
        
        // CRITICAL: Trigger global balance refresh immediately
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        // Wait a moment for backend to save properly
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Fetch fresh balance to update local state
        await fetchBalance();
        
        // Fetch fresh trade data to get complete payment details
        const tradesData = await walletApi.getMyTrades({ limit: 50, offset: 0 }) as any;
        if (tradesData.success) {
          const freshTrade = tradesData.data.find((t: any) => t.id === data.data.id);
          if (freshTrade) {
            setCurrentTrade(freshTrade);
          } else {
            setCurrentTrade(data.data);
          }
        } else {
          setCurrentTrade(data.data);
        }
        
        // Trigger another refresh after trade is fully loaded
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        setShowChat(true);
        onTradeCreated();
      } else {
        setError(data.message || 'Failed to create trade');
      }
    } catch (err: any) {
      console.error('Trade creation error:', err);
      const errorMessage = err?.message || err?.data?.message || 'Network error. Please try again.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  if (showChat && currentTrade) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
        <div className="bg-[#1a1f2e] border-[#2c3e50] border rounded-lg w-full max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden">
          <div className="flex items-center justify-between p-3 sm:p-4 border-b border-[#2c3e50]">
            <h2 className="text-lg sm:text-xl font-bold text-[#00d084]">Trade in Progress</h2>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-[#00d084]">
              <X className="w-4 h-4" />
            </Button>
          </div>
          <P2PChatComponent trade={currentTrade} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-2 sm:p-4">
      <Card className="bg-[#1a1f2e] border-[#2c3e50] w-full max-w-2xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[#00d084] flex items-center space-x-2">
                <Badge 
                  variant="outline" 
                  className={`${order.orderType === 'BUY' 
                    ? 'border-green-600 text-green-600' 
                    : 'border-red-600 text-red-600'
                  }`}
                >
                  {order.orderType}
                </Badge>
                <span>Trade Details</span>
              </CardTitle>
              <div className="flex items-center space-x-2 text-gray-400 mt-2">
                <User className="w-4 h-4" />
                <span>{order.creator.firstName} {order.creator.lastName}</span>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-[#00d084]">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 sm:space-y-6 p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <div className="text-sm text-gray-400">{order.orderType === 'BUY' ? 'User Wants to Buy' : 'User is Selling'}</div>
            <div className="text-2xl font-bold text-[#00d084]">{order.coinAmount} Coins</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Price per Coin</div>
            <div className="text-2xl font-bold text-[#00d084]">৳ {order.pricePerCoin}</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Total Value</div>
            <div className="text-2xl font-bold text-white">৳ {order.totalAmount.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-sm text-gray-400">Your Action</div>
            <div className={`text-lg font-bold ${order.orderType === 'BUY' ? 'text-red-400' : 'text-green-400'}`}>
              {order.orderType === 'BUY' ? '🔽 Sell Coins' : '🔼 Buy Coins'}
            </div>
          </div>
        </div>

          <div>
            <div className="text-sm text-gray-400 mb-2">
              {order.orderType === 'BUY' ? 'Your Payment Methods (for receiving payment)' : 'Seller\'s Accepted Payment Methods'}
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(order.paymentMethods).map(([methodId, methodName]) => (
                <Badge key={methodId} variant="outline" className="bg-[#2c3e50] border-[#00d084] text-[#00d084]">
                  <DollarSign className="w-3 h-3 mr-1" />
                  {methodName}
                </Badge>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-2">
              {order.orderType === 'BUY' 
                ? 'Buyer will send payment to your selected method'
                : 'You will send payment to seller using one of these methods'}
            </p>
          </div>

          {order.description && (
            <div>
              <div className="text-sm text-gray-400 mb-2">Description</div>
              <div className="text-gray-300 bg-[#2c3e50] p-3 rounded-md">
                {order.description}
              </div>
            </div>
          )}

          <div className="space-y-4 border-t border-[#2c3e50] pt-4">
            <h3 className="text-lg font-semibold text-[#00d084]">
              {order.orderType === 'BUY' ? 'Sell Your Coins' : 'Buy These Coins'}
            </h3>

            {/* Charge Preview for Sellers (selling to BUY order) */}
            {isSelling && (
              <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-600/30 p-4 rounded-md space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Coins to Sell:</span>
                  <span className="text-white font-semibold">{tradeAmount.toFixed(2)} coins</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-yellow-400">Selling Charge:</span>
                  <span className="text-yellow-400 font-semibold">{chargeAmount.toFixed(2)} coins</span>
                </div>
                <div className="border-t border-yellow-600/30 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold">Total Required:</span>
                    <span className="text-[#00d084] font-bold">{totalRequired.toFixed(2)} coins</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 italic">
                  Your balance: {balance.toFixed(2)} coins
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="paymentMethod" className="text-gray-300">
                {isSelling ? 'Your Payment Method (to receive payment) *' : 'Select Payment Method (to send payment) *'}
              </Label>
              <select
                id="paymentMethod"
                value={selectedPaymentMethod}
                onChange={(e) => setSelectedPaymentMethod(e.target.value)}
                className="w-full bg-[#2c3e50] border border-[#34495e] text-white rounded-md px-3 py-2"
              >
                <option value="">
                  {isSelling ? 'Choose where buyer will send payment' : 'Choose how you will send payment'}
                </option>
                {isSelling ? (
                  sellerPaymentMethods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.methodName} - {method.accountNumber}
                    </option>
                  ))
                ) : (
                  Object.entries(order.paymentMethods).map(([methodId, methodName]) => (
                    <option key={methodId} value={methodId}>{methodName}</option>
                  ))
                )}
              </select>
              <p className="text-xs text-gray-500">
                {isSelling 
                  ? 'Buyer will send payment to this method'
                  : 'You will send payment using this method to seller'}
              </p>
              {isSelling && sellerPaymentMethods.length === 0 && (
                <p className="text-xs text-yellow-600">
                  You need to add payment methods first. Go to Payment Methods tab to add one.
                </p>
              )}
            </div>

            {/* Trade Summary */}
            <div className="bg-[#2c3e50] p-4 rounded-md">
              <div className="text-sm text-gray-400 mb-2">Trade Summary</div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-300">Amount:</span>
                  <span className="text-white font-semibold">{tradeAmount} Coins</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-300">Price per Coin:</span>
                  <span className="text-white font-semibold">৳ {order.pricePerCoin}</span>
                </div>
                <div className="border-t border-gray-600 pt-2 flex justify-between font-bold">
                  <span className="text-white">Total Payment:</span>
                  <span className="text-[#00d084] text-lg">৳ {(tradeAmount * order.pricePerCoin).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-900/20 border border-red-600/30 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                  <span className="text-red-400 font-semibold">Unable to Create Trade</span>
                </div>
                <p className="text-red-300 text-sm">
                  {error}
                </p>
                {error.includes('already being traded') && (
                  <p className="text-yellow-300 text-xs mt-2">
                    💡 This order has been accepted by another user. Please choose a different order from the list.
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 border-[#2c3e50]  hover:bg-[#2c3e50] text-black hover:text-white cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateTrade}
                disabled={loading || !selectedPaymentMethod || sellerPaymentMethods.length === 0}
                className={`flex-1 text-white cursor-pointer ${
                  order.orderType === 'BUY' 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {loading ? 'Processing...' : `${order.orderType === 'BUY' ? 'Sell' : 'Buy'} ${tradeAmount} Coins`}
              </Button>
            </div>
          </div>

          <div className="bg-yellow-900/20 border border-yellow-600 p-3 rounded-md">
            <div className="text-yellow-600 text-sm font-semibold mb-1">⚠️ Important Notice</div>
            <div className="text-yellow-200 text-xs">
              • Only trade with trusted users
              • Verify payment details before proceeding
              • Contact support via Telegram if you encounter issues: @booki11support
              • Transaction ID will be generated for dispute resolution
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
