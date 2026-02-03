'use client';
import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { X, Plus } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import PaymentMethodModal from './PaymentMethodModal';

interface CreateP2POrderModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreateP2POrderModal({ onClose, onSuccess }: CreateP2POrderModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [balance, setBalance] = useState<number>(0);
  const [paymentMethods, setPaymentMethods] = useState<any[]>([]);
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [orderData, setOrderData] = useState({
    orderType: '' as 'BUY' | 'SELL' | '',
    coinAmount: '',
    pricePerCoin: '',
    paymentMethods: [] as string[],
    description: ''
  });

  const MIN_ORDER_AMOUNT = 3; // Minimum amount for both BUY and SELL orders
  const TRANSFER_CHARGE_RATE = 0.20;

  const calculateCharge = (amount: number) => {
    return Math.round((amount / 10) * TRANSFER_CHARGE_RATE * 100) / 100;
  };

  const currentCharge = orderData.orderType === 'SELL' && orderData.coinAmount 
    ? calculateCharge(parseFloat(orderData.coinAmount)) 
    : 0;
  const totalRequired = orderData.orderType === 'SELL' && orderData.coinAmount
    ? parseFloat(orderData.coinAmount) + currentCharge
    : 0;

  useEffect(() => {
    fetchBalance();
    fetchPaymentMethods();
  }, []);

  const fetchBalance = async () => {
    try {
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setBalance(data.data.balance || 0);
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    }
  };

  const fetchPaymentMethods = async () => {
    try {
      const data = await walletApi.getPaymentMethods() as any;
      if (data.success) {
        setPaymentMethods(data.data || []);
      }
    } catch (error) {
      console.error('Failed to fetch payment methods:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (!orderData.orderType || !orderData.coinAmount || !orderData.pricePerCoin || orderData.paymentMethods.length === 0) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }

      const coinAmount = parseFloat(orderData.coinAmount);
      
      // Minimum amount validation for both BUY and SELL orders
      if (coinAmount < MIN_ORDER_AMOUNT) {
        setError(`Minimum order amount is ${MIN_ORDER_AMOUNT} coins`);
        setLoading(false);
        return;
      }

      // Calculate charge for SELL orders
      const charge = orderData.orderType === 'SELL' ? calculateCharge(coinAmount) : 0;
      const totalRequired = orderData.orderType === 'SELL' ? coinAmount + charge : 0;

      if (orderData.orderType === 'SELL' && balance < totalRequired) {
        setError(`Insufficient balance. You need ${totalRequired} coins (${coinAmount} for order + ${charge} charge) but have ${balance} coins.`);
        setLoading(false);
        return;
      }

      const paymentMethodsData = orderData.paymentMethods.reduce((acc, methodId) => {
        const method = paymentMethods.find(m => m.id === methodId);
        if (method) {
          acc[methodId] = method.methodName;
        }
        return acc;
      }, {} as Record<string, string>);

      const data = await walletApi.createP2POrder({
        orderType: orderData.orderType,
        coinAmount,
        pricePerCoin: parseFloat(orderData.pricePerCoin),
        paymentMethods: paymentMethodsData,
        description: orderData.description || undefined
      }) as any;

      if (data.success) {
        onSuccess();
      } else {
        setError(data.message || 'Failed to create order');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="bg-[#1a1f2e] border-[#2c3e50] w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[#00d084]">Create P2P Order</CardTitle>
              <CardDescription className="text-gray-400">
                Create a buy or sell order for coin trading
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-[#00d084]">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label className="text-gray-300">Order Type *</Label>
              <Select value={orderData.orderType} onValueChange={(value: 'BUY' | 'SELL') => 
                setOrderData(prev => ({ ...prev, orderType: value }))}>
                <SelectTrigger className="bg-[#2c3e50] border-[#34495e] text-white">
                  <SelectValue placeholder="Select order type" />
                </SelectTrigger>
                <SelectContent className="bg-[#2c3e50] border-[#34495e]">
                  <SelectItem value="BUY" className="text-white hover:bg-[#34495e]">Buy Coins</SelectItem>
                  <SelectItem value="SELL" className="text-white hover:bg-[#34495e]">Sell Coins</SelectItem>
                </SelectContent>
              </Select>
              {!orderData.orderType && error && (
                <p className="text-red-400 text-sm">Order type is required</p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="coinAmount" className="text-gray-300">Coin Amount *</Label>
                <Input
                  id="coinAmount"
                  type="number"
                  min={MIN_ORDER_AMOUNT}
                  max={1000000}
                  step="0.01"
                  placeholder={`Min ${MIN_ORDER_AMOUNT} coins`}
                  value={orderData.coinAmount}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Only allow numbers with max 2 decimals
                    if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
                      const numValue = parseFloat(value);
                      if (!value || numValue <= 1000000) {
                        setOrderData(prev => ({ ...prev, coinAmount: value }));
                      }
                    }
                  }}
                  className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
                  required
                />
                <p className="text-xs text-gray-400">Minimum: {MIN_ORDER_AMOUNT} coins</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pricePerCoin" className="text-gray-300">Price per Coin (৳) *</Label>
                <Input
                  id="pricePerCoin"
                  type="number"
                  min="0.01"
                  max={1000000}
                  step="0.01"
                  placeholder="Price per coin"
                  value={orderData.pricePerCoin}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Only allow numbers with max 2 decimals
                    if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
                      const numValue = parseFloat(value);
                      if (!value || numValue <= 1000000) {
                        setOrderData(prev => ({ ...prev, pricePerCoin: value }));
                      }
                    }
                  }}
                  className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
                  required
                />
              </div>
            </div>

            {/* Charge Preview for SELL Orders */}
            {orderData.orderType === 'SELL' && orderData.coinAmount && parseFloat(orderData.coinAmount) >= MIN_ORDER_AMOUNT && (
              <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-600/30 p-4 rounded-md space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-300">Coins to Sell:</span>
                  <span className="text-white font-semibold">{parseFloat(orderData.coinAmount).toFixed(2)} coins</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-yellow-400">Selling Charge:</span>
                  <span className="text-yellow-400 font-semibold">{currentCharge.toFixed(2)} coins</span>
                </div>
                <div className="border-t border-yellow-600/30 pt-2">
                  <div className="flex items-center justify-between">
                    <span className="text-white font-semibold">Total Required:</span>
                    <span className="text-[#00d084] font-bold">{totalRequired.toFixed(2)} coins</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 italic">
                  Current balance: {balance.toFixed(2)} coins
                </p>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="paymentMethods" className="text-gray-300">Payment Methods *</Label>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">Select multiple payment methods:</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowPaymentMethodModal(true)}
                    className="border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Method
                  </Button>
                </div>
                
                {paymentMethods.length === 0 ? (
                  <div className="text-center py-4 text-gray-400 bg-[#2c3e50] rounded-md">
                    No payment methods available. Add one to continue.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-32 overflow-y-auto bg-[#2c3e50] p-3 rounded-md">
                    {paymentMethods.map((method) => (
                      <label key={method.id} className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={orderData.paymentMethods.includes(method.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setOrderData(prev => ({
                                ...prev,
                                paymentMethods: [...prev.paymentMethods, method.id]
                              }));
                            } else {
                              setOrderData(prev => ({
                                ...prev,
                                paymentMethods: prev.paymentMethods.filter(id => id !== method.id)
                              }));
                            }
                          }}
                          className="w-4 h-4 text-[#00d084] bg-[#34495e] border-[#34495e] rounded focus:ring-[#00d084]"
                        />
                        <span className="text-white text-sm">
                          {method.methodName} - {method.accountNumber}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                
                {orderData.paymentMethods.length > 0 && (
                  <div className="text-sm text-[#00d084]">
                    {orderData.paymentMethods.length} payment method(s) selected
                  </div>
                )}
              </div>
            </div>


            <div className="space-y-2">
              <Label htmlFor="description" className="text-gray-300">Description (Optional)</Label>
              <Input
                id="description"
                type="text"
                maxLength={500}
                placeholder="Additional notes (max 500 characters)"
                value={orderData.description}
                onChange={(e) => {
                  const value = e.target.value;
                  // Prevent special characters that could cause XSS
                  const sanitized = value.replace(/<|>|{|}|\[|\]|`/g, '');
                  if (sanitized.length <= 500) {
                    setOrderData(prev => ({ ...prev, description: sanitized }));
                  }
                }}
                className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
              />
              <p className="text-xs text-gray-400">{orderData.description.length}/500 characters</p>
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/20 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 border-[#2c3e50] text-black hover:text-white hover:bg-[#2c3e50] cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !orderData.orderType || !orderData.coinAmount || !orderData.pricePerCoin || orderData.paymentMethods.length === 0}
                className="flex-1 bg-[#00d084] hover:bg-[#00b874] text-white cursor-pointer"
              >
                {loading ? 'Creating...' : 'Create Order'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {showPaymentMethodModal && (
        <PaymentMethodModal
          onClose={() => setShowPaymentMethodModal(false)}
          onSuccess={() => {
            setShowPaymentMethodModal(false);
            fetchPaymentMethods();
          }}
        />
      )}
    </div>
  );
}
