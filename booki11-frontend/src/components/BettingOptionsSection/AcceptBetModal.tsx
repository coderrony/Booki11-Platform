import React from 'react';
import type { Bet } from '@/types/betting';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { calculateOppositeOdds, calculateRequiredStake } from '@/utils/bettingUtils';

interface AcceptBetModalProps {
  bet: Bet;
  acceptanceType: 'full' | 'partial';
  partialAmount: string;
  userBalance: number;
  error: string;
  loading: boolean;
  onChangeAcceptanceType: (value: 'full' | 'partial') => void;
  onChangePartialAmount: (value: string) => void;
  onCancel: () => void;
  onConfirm: () => void;
}

const AcceptBetModal: React.FC<AcceptBetModalProps> = ({
  bet,
  acceptanceType,
  partialAmount,
  userBalance,
  error,
  loading,
  onChangeAcceptanceType,
  onChangePartialAmount,
  onCancel,
  onConfirm,
}) => {
  const acceptedStake = acceptanceType === 'full' ? bet.remainingStake : (parseFloat(partialAmount) || 0);
  const youWillStake = calculateRequiredStake(bet.oddsPercentage, acceptedStake);

  return (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-[#1a1f2e] rounded-lg max-w-md w-full max-h-[90vh] overflow-y-auto'>
        <div className='p-4 border-b border-[#2c3e50]'>
          <h3 className='text-lg font-semibold text-[#00d084]'>Accept Bet Offer</h3>
        </div>
        <div className='p-4 space-y-4'>
          <div className='bg-gray-700 p-3 rounded'>
            <div className='text-sm text-gray-300 space-y-1'>
              <div><strong>Creator:</strong> {bet.creator.firstName} {bet.creator.lastName}</div>
              <div><strong>Selection:</strong> {bet.selection}</div>
              <div><strong>Odds:</strong> {bet.oddsPercentage > 0 ? '+' : ''}{bet.oddsPercentage}%</div>
              <div><strong>Available Stake:</strong> {bet.remainingStake} Coins</div>
              <div><strong>Your Balance:</strong> {userBalance.toFixed(2)} Coins</div>
            </div>
          </div>

          <div>
            <label className='text-sm text-gray-400 mb-2 block'>Acceptance Type</label>
            <Select value={acceptanceType} onValueChange={(value: 'full' | 'partial') => onChangeAcceptanceType(value)}>
              <SelectTrigger className='bg-gray-700 border-gray-600 text-gray-100'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='full'>Accept Full Amount</SelectItem>
                <SelectItem value='partial'>Accept Partial Amount</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {acceptanceType === 'partial' && (
            <div>
              <label className='text-sm text-gray-400 mb-2 block'>Partial Amount (Coins)</label>
              <div className='relative'>
                <Input
                  type='number'
                  placeholder={`Max: ${bet.remainingStake}`}
                  value={partialAmount}
                  onChange={e => onChangePartialAmount(e.target.value)}
                  className='bg-gray-700 border-gray-600 text-gray-100 pr-[72px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none'
                  max={bet.remainingStake}
                />
                <button
                  type='button'
                  onClick={() => {
                    onChangePartialAmount(bet.remainingStake.toFixed(2));
                  }}
                  className='absolute right-1 top-1/2 -translate-y-1/2 px-3 py-1 bg-[#00d084] hover:bg-[#00b874] text-white text-sm font-semibold rounded transition-colors'
                >
                  Max
                </button>
              </div>
            </div>
          )}

          <div className='bg-gray-700 p-3 rounded'>
            <div className='text-sm text-gray-300'>
              <div><strong>You will stake:</strong> {youWillStake.toFixed(2)} Coins</div>
              <div><strong>Opposite odds:</strong> {calculateOppositeOdds(bet.oddsPercentage, 0)}%</div>
            </div>
          </div>

          {error && (
            <div className='bg-red-900/20 border border-red-600 text-red-400 px-3 py-2 rounded text-sm'>
              {error}
            </div>
          )}
        </div>

        <div className='p-4 border-t border-[#2c3e50] flex space-x-2'>
          <Button
            variant='outline'
            onClick={onCancel}
            className='flex-1'
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            className='flex-1 bg-[#00d084] hover:bg-[#00b874] text-white'
            disabled={loading}
          >
            {loading ? 'Processing...' : 'Accept Bet'}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AcceptBetModal;


