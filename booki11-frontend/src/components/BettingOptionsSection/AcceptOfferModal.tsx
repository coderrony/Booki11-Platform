import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  sanitizeDecimal, 
  formatToTwoDecimals,
  isSafeInput 
} from '@/utils/inputValidation';

interface AcceptOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (amount: number) => void;
  offer: {
    publicId: string;
    amountOpen: number;
    amountTotal: number;
    side: string;
    expectedValue?: number;
    oddsType?: string;
    takeProfit?: number;
    expectedReturn?: number;
    takerStake?: number; // Calculated taker stake
    counterExpectedReturn?: number; // Taker's expected return
  };
  userBalance: number;
  loading?: boolean;
}

const AcceptOfferModal: React.FC<AcceptOfferModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  offer,
  userBalance,
  loading = false,
}) => {
  const [acceptType, setAcceptType] = useState<'full' | 'partial'>('full');
  const [partialAmount, setPartialAmount] = useState('');
  const [error, setError] = useState('');

  // Calculate dynamic expected return for partial amount
  const calculatePartialReturn = (stake: number): number => {
    const fullStake = offer.takerStake || offer.amountOpen;
    const fullReturn = offer.counterExpectedReturn || offer.expectedReturn || 0;
    
    // Proportional calculation: (stake / fullStake) * fullReturn
    if (fullStake > 0) {
      return (stake / fullStake) * fullReturn;
    }
    return 0;
  };

  const currentStake = acceptType === 'full' 
    ? (offer.takerStake || offer.amountOpen) 
    : parseFloat(partialAmount) || 0;
  
  const currentExpectedReturn = acceptType === 'full'
    ? (offer.counterExpectedReturn || offer.expectedReturn || 0)
    : calculatePartialReturn(currentStake);
  
  const currentProfit = currentExpectedReturn - currentStake;

  const handleConfirm = () => {
    setError('');
    
    // Use calculated taker stake for full accept
    const fullStake = offer.takerStake || offer.amountOpen;
    let amount = acceptType === 'full' ? fullStake : parseFloat(partialAmount);
    
    // ✅ PRODUCTION SECURITY: Comprehensive validation before submission
    
    // Validate amount is a valid number
    if (!amount || isNaN(amount) || !isFinite(amount) || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    
    // ✅ CRITICAL: Check minimum amount is 1 coin
    if (amount < 1) {
      setError('Minimum amount is 1 coin. Please enter at least 1 coin.');
      return;
    }
    
    // ✅ SECURITY: Check maximum reasonable limit (anti-exploit)
    if (amount > 1000000) {
      setError('Amount exceeds maximum limit (1,000,000 coins)');
      return;
    }
    
    const maxStake = offer.takerStake || offer.amountOpen;
    
    // If amount is very close to maxStake (within 0.02 difference), use exact maxStake
    // This handles floating point precision issues
    if (Math.abs(amount - maxStake) < 0.02) {
      amount = maxStake;
    }
    
    // Check if amount exceeds available stake
    if (amount > maxStake) {
      setError(`Amount cannot exceed ${maxStake.toFixed(2)} coins`);
      return;
    }
    
    // Check if user has sufficient balance
    if (amount > userBalance) {
      setError(`Insufficient balance. You have ${userBalance.toFixed(2)} coins`);
      return;
    }
    
    // Round to 2 decimal places to avoid floating point issues
    const finalAmount = Math.round(amount * 100) / 100;
    
    // ✅ SECURITY: Final validation before calling API
    if (finalAmount < 1 || finalAmount > maxStake || finalAmount > userBalance) {
      setError('Invalid amount. Please check and try again.');
      return;
    }
    
    onConfirm(finalAmount);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gray-800 border-gray-700 text-gray-100 max-w-[95vw] sm:max-w-md p-4 sm:p-6">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-lg sm:text-2xl text-[#00d084]">Accept Bet Offer</DialogTitle>
          <DialogDescription className="text-gray-400 text-xs sm:text-sm">
            Review and choose amount to accept
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 mt-2">
          {/* Offer Details - Compact for mobile */}
          <div className="bg-gray-700 p-3 rounded-lg space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-400 text-xs">Offer ID:</span>
              <span className="font-semibold text-xs">{offer.publicId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 text-xs">Max Stake:</span>
              <span className="font-semibold text-[#00d084]">{(offer.takerStake || offer.amountOpen).toFixed(2)} coins</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-400 text-xs">Your Balance:</span>
              <span className="font-semibold">{userBalance.toFixed(2)} coins</span>
            </div>
          </div>

          {/* Dynamic Calculation Display - Compact for mobile */}
          {currentStake > 0 && (
            <div className="bg-gradient-to-r from-[#00d084]/10 to-green-500/10 p-3 rounded-lg border border-[#00d084]/30">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] sm:text-xs text-gray-400">Stake</div>
                  <div className="font-bold text-sm sm:text-lg text-[#00d084]">{currentStake.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs text-gray-400">Return</div>
                  <div className="font-bold text-sm sm:text-lg text-green-400">{currentExpectedReturn.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-[10px] sm:text-xs text-gray-400">Profit</div>
                  <div className={`font-bold text-sm sm:text-lg ${currentProfit > 0 ? 'text-yellow-400' : 'text-gray-400'}`}>
                    +{currentProfit.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Accept Type Selection - Compact for mobile */}
          <div className="space-y-2">
            <Label className="text-gray-300 text-xs sm:text-sm">Choose type:</Label>
            
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setAcceptType('full')}
                className={`p-2 sm:p-3 rounded-lg border-2 transition-all ${
                  acceptType === 'full'
                    ? 'border-[#00d084] bg-[#00d084]/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
              >
                <div className="font-semibold text-sm">Full</div>
                <div className="text-xs text-gray-400">{(offer.takerStake || offer.amountOpen).toFixed(2)}</div>
              </button>
              
              <button
                onClick={() => setAcceptType('partial')}
                className={`p-2 sm:p-3 rounded-lg border-2 transition-all ${
                  acceptType === 'partial'
                    ? 'border-[#00d084] bg-[#00d084]/10'
                    : 'border-gray-600 hover:border-gray-500'
                }`}
              >
                <div className="font-semibold text-sm">Partial</div>
                <div className="text-xs text-gray-400">Custom</div>
              </button>
            </div>
          </div>

          {/* Partial Amount Input */}
          {acceptType === 'partial' && (
            <div className="space-y-2">
              <Label htmlFor="partial-amount" className="text-gray-300">
                Enter Amount <span className="text-gray-500">(minimum 1 coin, max {(offer.takerStake || offer.amountOpen).toFixed(2)} coins)</span>
              </Label>
              <div className="relative">
                <Input
                  id="partial-amount"
                  type="text"
                  inputMode="decimal"
                  placeholder="Enter amount (min 1 coin)"
                  value={partialAmount}
                  onChange={(e) => {
                    const value = e.target.value;
                    
                    // 🔒 SECURITY: Block dangerous input patterns
                    if (!isSafeInput(value)) {
                      setError('Invalid characters detected');
                      return;
                    }
                    
                    const maxStake = offer.takerStake || offer.amountOpen;
                    
                    // ✅ PRODUCTION SECURITY: Validate and sanitize with proper limits
                    const sanitized = sanitizeDecimal(value, 0, maxStake, false);
                    
                    if (sanitized !== '' || value === '') {
                      setPartialAmount(sanitized);
                      setError(''); // Clear error on valid input
                      
                      // Show warning if less than minimum
                      const num = parseFloat(sanitized);
                      if (!isNaN(num) && num > 0 && num < 1) {
                        setError('Amount must be at least 1 coin');
                      } else if (!isNaN(num) && num > maxStake) {
                        setError(`Amount cannot exceed ${maxStake.toFixed(2)} coins`);
                      }
                    }
                  }}
                  onBlur={(e) => {
                    // Format to 2 decimal places on blur if valid number >= 1
                    const value = e.target.value;
                    if (value && value !== '.') {
                      const num = parseFloat(value);
                      if (!isNaN(num) && num >= 1) {
                        setPartialAmount(formatToTwoDecimals(num));
                        setError('');
                      } else if (!isNaN(num) && num > 0 && num < 1) {
                        setError('Minimum amount is 1 coin. Please enter at least 1 coin.');
                      }
                    }
                  }}
                  onPaste={(e) => {
                    // ✅ SECURITY: Validate pasted content
                    e.preventDefault();
                    const pastedText = e.clipboardData.getData('text');
                    
                    // Security check for pasted content
                    if (!isSafeInput(pastedText)) {
                      setError('Invalid content pasted');
                      return;
                    }
                    
                    const numValue = parseFloat(pastedText);
                    const maxStake = offer.takerStake || offer.amountOpen;
                    
                    if (!isNaN(numValue) && numValue >= 1 && numValue <= maxStake) {
                      setPartialAmount(formatToTwoDecimals(numValue));
                      setError('');
                    } else if (!isNaN(numValue) && numValue < 1) {
                      setError('Minimum amount is 1 coin');
                    } else if (!isNaN(numValue) && numValue > maxStake) {
                      setError(`Amount cannot exceed ${maxStake.toFixed(2)} coins`);
                    } else {
                      setError('Invalid amount pasted');
                    }
                  }}
                  className="bg-gray-700 border-gray-600 text-gray-100 text-lg font-semibold pr-[72px]"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => {
                    const maxStake = offer.takerStake || offer.amountOpen;
                    // Use formatToTwoDecimals for consistent formatting
                    setPartialAmount(formatToTwoDecimals(maxStake));
                    setError('');
                  }}
                  className="absolute right-1 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#00d084] hover:bg-[#00b874] text-white text-sm font-semibold rounded transition-colors"
                >
                  Max
                </button>
              </div>
              {partialAmount && parseFloat(partialAmount) >= 1 && !error && (
                <p className="text-sm text-[#00d084]">
                  ✓ Valid amount - see calculation below
                </p>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-900/20 border border-red-500 text-red-400 px-4 py-2 rounded">
              {error}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 mt-6">
            <Button
              onClick={onClose}
              variant="outline"
              className="flex-1 border-red-600 text-red-500 hover:bg-red-950 hover:text-red-400 hover:border-red-500"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              className="flex-1 bg-[#00d084] hover:bg-[#00b874] text-white font-semibold"
              disabled={loading}
            >
              {loading ? 'Processing...' : 'Confirm Accept'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AcceptOfferModal;

