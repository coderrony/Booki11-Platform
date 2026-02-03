'use client';
import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Send, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { walletApi } from '@/lib/apis/walletApi';

interface TransferResponse {
  success: boolean;
  data?: {
    transferId: string;
    message: string;
    chargeAmount?: number;
    totalDeduction?: number;
  };
  message?: string;
}

interface TransferCoinsSectionProps {
  onBack: () => void;
  onTransferComplete?: () => void; // Callback to refresh stats
}

type TransferStep = 'form' | 'otp' | 'success';

const TRANSFER_CHARGE_RATE = 0.20; // 20 cents per 10 USD
const MIN_TRANSFER_AMOUNT = 3; // Minimum 3 coins/USD

// Formula: Charge = (Amount ÷ 10) × TRANSFER_CHARGE_RATE
// Example: 10 USD → (10 ÷ 10) × 0.20 = 0.20 USD
const calculateChargeAmount = (amount: number): number => {
  // Calculate with 2 decimal precision
  return Math.round((amount / 10) * TRANSFER_CHARGE_RATE * 100) / 100;
};

export default function TransferCoinsSection({ onBack, onTransferComplete }: TransferCoinsSectionProps) {
  const { } = useAuth();
  const [step, setStep] = useState<TransferStep>('form');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [transferData, setTransferData] = useState({
    recipientEmail: '',
    amount: '',
    transferId: '',
    otp: '',
    chargeAmount: 0,
    totalDeduction: 0
  });

  const handleInitiateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await walletApi.initiateTransfer({
        recipientEmail: transferData.recipientEmail,
        amount: parseFloat(transferData.amount)
      }) as TransferResponse;

      if (data.success && data.data) {
        setTransferData(prev => ({ 
          ...prev, 
          transferId: data.data!.transferId,
          chargeAmount: data.data!.chargeAmount || 0,
          totalDeduction: data.data!.totalDeduction || 0
        }));
        setStep('otp');
      } else {
        setError(data.message || 'Transfer initiation failed');
      }
    } catch (err: any) {
      setError(err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await walletApi.verifyTransfer({
        transferId: transferData.transferId,
        otp: transferData.otp
      }) as TransferResponse;

      if (data.success) {
        setStep('success');
        // Trigger callback to refresh balance and stats
        if (onTransferComplete) {
          setTimeout(() => {
            onTransferComplete();
          }, 1000);
        }
      } else {
        setError(data.message || 'OTP verification failed');
      }
    } catch (err: any) {
      console.error('OTP Verification Error:', err);
      // Extract error message from ApiError or regular error
      let errorMessage = 'Network error. Please try again.';
      
      if (err.message) {
        errorMessage = err.message;
      }
      
      if (err.data && err.data.message) {
        errorMessage = err.data.message;
      }
      
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const currentCharge = transferData.amount ? calculateChargeAmount(parseFloat(transferData.amount)) : 0;
  const currentTotal = transferData.amount ? Math.round((parseFloat(transferData.amount) + currentCharge) * 100) / 100 : 0;

  const renderForm = () => (
    <Card className="bg-[#1a1f2e] border-[#2c3e50]">
      <CardHeader>
        <div className="flex items-center space-x-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="text-gray-400 hover:text-[#00d084]">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <CardTitle className="text-[#00d084]">Transfer Coins</CardTitle>
            <CardDescription className="text-gray-400">
              Send coins to another Booki11 user
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleInitiateTransfer} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="recipientEmail" className="text-gray-300">Recipient Email</Label>
            <Input
              id="recipientEmail"
              type="email"
              placeholder="Enter recipient's email address"
              value={transferData.recipientEmail}
              onChange={(e) => {
                const value = e.target.value.toLowerCase().trim();
                setTransferData(prev => ({ ...prev, recipientEmail: value }));
              }}
              onBlur={(e) => {
                // Validate email format on blur
                const email = e.target.value;
                if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                  setError('Please enter a valid email address');
                } else {
                  setError('');
                }
              }}
              className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
              required
              maxLength={254}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-gray-300">Amount (Coins)</Label>
            <Input
              id="amount"
              type="number"
              min={MIN_TRANSFER_AMOUNT}
              step="0.01"
              placeholder={`Enter amount (min ${MIN_TRANSFER_AMOUNT} coins)`}
              value={transferData.amount}
              onChange={(e) => {
                const value = e.target.value;
                // Only allow numbers and decimal point
                if (value === '' || /^\d*\.?\d{0,2}$/.test(value)) {
                  setTransferData(prev => ({ ...prev, amount: value }));
                }
              }}
              className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
              required
            />
            <p className="text-xs text-gray-400">Minimum transfer: {MIN_TRANSFER_AMOUNT} coins</p>
          </div>

          {/* Charge Preview */}
          {transferData.amount && parseFloat(transferData.amount) > 0 && (
            <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-600/30 p-4 rounded-md space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-300">Transfer Amount:</span>
                <span className="text-white font-semibold">{parseFloat(transferData.amount).toFixed(2)} coins</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-yellow-400">Transfer Charge:</span>
                <span className="text-yellow-400 font-semibold">{currentCharge.toFixed(2)} coins</span>
              </div>
              <div className="border-t border-yellow-600/30 pt-2 mt-2">
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">Total Deduction:</span>
                  <span className="text-[#00d084] font-bold text-lg">{currentTotal.toFixed(2)} coins</span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="text-red-400 text-sm bg-red-900/20 p-3 rounded-md border border-red-600/30">
              {error}
            </div>
          )}

          <div className="bg-[#2c3e50] p-4 rounded-md">
            <div className="flex items-center space-x-2 text-[#00d084] mb-2">
              <Shield className="w-4 h-4" />
              <span className="font-medium">Security Notice</span>
            </div>
            <p className="text-gray-400 text-sm">
              A 6-digit OTP will be sent to your email for verification before the transfer is completed.
            </p>
          </div>

          <Button
            type="submit"
            disabled={
              loading || 
              !transferData.recipientEmail || 
              !transferData.amount || 
              parseFloat(transferData.amount) < MIN_TRANSFER_AMOUNT ||
              error !== ''
            }
            className="w-full bg-[#00d084] hover:bg-[#00b874] text-white disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Processing...' : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Send Transfer Request
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );

  const renderOTP = () => {
    // Calculate OTP expiry time (3 minutes from now)
    const expiryTime = new Date();
    expiryTime.setMinutes(expiryTime.getMinutes() + 3);
    const timeString = expiryTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

    return (
      <Card className="bg-[#1a1f2e] border-[#2c3e50]">
        <CardHeader>
          <CardTitle className="text-[#00d084]">Verify Transfer</CardTitle>
          <CardDescription className="text-gray-400">
            Enter the 6-digit OTP sent to your email
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleVerifyOTP} className="space-y-6">
            <div className="text-center space-y-2">
              <p className="text-gray-300">
                Transferring <span className="font-bold text-[#00d084]">{transferData.amount} coins</span> to
              </p>
              <p className="font-bold text-[#00d084] text-lg">{transferData.recipientEmail}</p>
            </div>

            {/* Charge Summary */}
            <div className="bg-gradient-to-r from-yellow-900/20 to-orange-900/20 border border-yellow-600/30 p-4 rounded-md space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-300">Transfer:</span>
                <span className="text-white font-semibold">{parseFloat(transferData.amount).toFixed(2)} coins</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-yellow-400">Charge:</span>
                <span className="text-yellow-400 font-semibold">{transferData.chargeAmount.toFixed(2)} coins</span>
              </div>
              <div className="border-t border-yellow-600/30 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-white font-semibold">Total:</span>
                  <span className="text-[#00d084] font-bold">{transferData.totalDeduction.toFixed(2)} coins</span>
                </div>
              </div>
            </div>

            {/* OTP Expiry Notice */}
            <div className="bg-blue-900/20 border border-blue-600/30 p-3 rounded-md">
              <p className="text-blue-300 text-sm text-center">
                ⏱️ OTP expires at <span className="font-bold">{timeString}</span> (3 minutes)
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="otp" className="text-gray-300">Verification Code</Label>
              <Input
                id="otp"
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={transferData.otp}
                onChange={(e) => setTransferData(prev => ({ ...prev, otp: e.target.value.replace(/\D/g, '') }))}
                className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400 text-center text-2xl tracking-widest"
                required
              />
              <p className="text-xs text-gray-400 text-center">Check your email for the 6-digit code</p>
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/20 p-3 rounded-md border border-red-600/30">
                {error}
              </div>
            )}

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep('form')}
                className="flex-1 border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
              >
                Back
              </Button>
              <Button
                type="submit"
                disabled={loading || transferData.otp.length !== 6}
                className="flex-1 bg-[#00d084] hover:bg-[#00b874] text-white"
              >
                {loading ? 'Verifying...' : 'Verify & Transfer'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    );
  };

  const renderSuccess = () => (
    <Card className="bg-[#1a1f2e] border-[#2c3e50]">
      <CardContent className="text-center py-8 space-y-6">
        <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto">
          <Send className="w-8 h-8 text-white" />
        </div>
        
        <div>
          <h3 className="text-2xl font-bold text-[#00d084] mb-2">Transfer Successful!</h3>
          <p className="text-gray-400">
            {parseFloat(transferData.amount).toFixed(2)} coins have been successfully transferred to
          </p>
          <p className="text-[#00d084] font-semibold mt-1">{transferData.recipientEmail}</p>
        </div>

        {/* Transaction Summary */}
        <div className="bg-[#2c3e50]/50 p-4 rounded-lg space-y-2 max-w-md mx-auto">
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Transfer Amount:</span>
            <span className="text-white">{parseFloat(transferData.amount).toFixed(2)} coins</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-400">Transfer Charge:</span>
            <span className="text-yellow-400">{transferData.chargeAmount.toFixed(2)} coins</span>
          </div>
          <div className="border-t border-gray-600 pt-2 flex justify-between font-semibold">
            <span className="text-white">Total Deducted:</span>
            <span className="text-red-400">{transferData.totalDeduction.toFixed(2)} coins</span>
          </div>
        </div>

        {/* Message Notification */}
        <div className="bg-blue-900/20 border border-blue-600/30 p-4 rounded-lg">
          <p className="text-blue-300 text-sm">
            📨 A notification message has been sent to your Messages page with transaction details.
          </p>
        </div>

        <Button onClick={onBack} className="bg-[#00d084] hover:bg-[#00b874] text-white w-full max-w-xs">
          Back to Bank
        </Button>
      </CardContent>
    </Card>
  );

  return (
    <div className="max-w-2xl mx-auto">
      {step === 'form' && renderForm()}
      {step === 'otp' && renderOTP()}
      {step === 'success' && renderSuccess()}
    </div>
  );
}
