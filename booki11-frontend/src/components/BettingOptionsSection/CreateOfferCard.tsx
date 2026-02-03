import React from 'react';
import type { BettingOption, FormData, FormErrors } from './types';
import type { CricketFixture } from '@/types/cricket';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Input } from '../ui/input';
import { Button } from '../ui/button';
import { 
  sanitizeInteger, 
  sanitizeDecimal, 
  formatToTwoDecimals,
  isSafeInput 
} from '@/utils/inputValidation';

interface CreateOfferCardProps {
  fixture: CricketFixture;
  selectedOption: BettingOption;
  formData: FormData;
  formErrors: FormErrors;
  userBalance: number;
  loading: boolean;
  error: string;
  success: string;
  onChange: (update: Partial<FormData>) => void;
  onPlaceBet: () => void;
}

const CreateOfferCard: React.FC<CreateOfferCardProps> = ({
  fixture,
  selectedOption,
  formData,
  formErrors,
  userBalance,
  loading,
  error,
  success,
  onChange,
  onPlaceBet,
}) => {
  return (
    <Card className='bg-gray-800 border-gray-700'>
      <CardHeader className='p-4 md:p-6'>
        <CardTitle className='text-[#00d084] flex items-center space-x-2 text-base md:text-lg'>
          <div className='text-sm md:text-base'>{selectedOption.icon}</div>
          <span>Create Your Offer</span>
        </CardTitle>
      </CardHeader>
      <CardContent className='space-y-3 md:space-y-4 p-4 md:p-6 pt-0 md:pt-0'>
        {selectedOption.betType === 'MATCH_WINNER' && (
          <div>
            <label className='text-sm text-gray-400 mb-2 block'>
              Select Team
            </label>
            <Select
              value={formData.side}
              onValueChange={(value) => onChange({ side: value })}
            >
              <SelectTrigger className='bg-gray-700 border-gray-600 text-gray-100'>
                <SelectValue placeholder='Choose team' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='home'>
                  {fixture.localteam?.name || 'Home Team'}
                </SelectItem>
                <SelectItem value='away'>
                  {fixture.visitorteam?.name || 'Away Team'}
                </SelectItem>
              </SelectContent>
            </Select>
            {formErrors.side && (
              <p className='text-red-400 text-sm mt-1'>{formErrors.side}</p>
            )}
          </div>
        )}

        {selectedOption.betType === 'OVER_UNDER' && (
          <>
            <div>
              <label className='text-sm text-gray-400 mb-2 block'>
                Over/Under
              </label>
              <Select
                value={formData.overUnder}
                onValueChange={(value: 'over' | 'under') => onChange({ overUnder: value })}
              >
                <SelectTrigger className='bg-gray-700 border-gray-600 text-gray-100'>
                  <SelectValue placeholder='Select Over/Under' />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='over'>Over</SelectItem>
                  <SelectItem value='under'>Under</SelectItem>
                </SelectContent>
              </Select>
              {formErrors.overUnder && (
                <p className='text-red-400 text-sm mt-1'>{formErrors.overUnder}</p>
              )}
            </div>

            <div>
              <label className='text-sm text-gray-400 mb-2 block'>
                Expected Runs
              </label>
              <Input
                type='text'
                inputMode='numeric'
                placeholder='Enter expected runs (whole number only)'
                value={formData.expectedRuns}
                onChange={(e) => {
                  const value = e.target.value;
                  
                  // 🔒 SECURITY: Block dangerous input patterns
                  if (!isSafeInput(value)) {
                    return;
                  }
                  
                  // ✅ Only allow integers (no decimals, no characters)
                  const sanitized = sanitizeInteger(value, 0, 500);
                  onChange({ expectedRuns: sanitized });
                }}
                onBlur={(e) => {
                  // Ensure value is valid on blur
                  const value = e.target.value;
                  if (value && !/^\d+$/.test(value)) {
                    onChange({ expectedRuns: '' });
                  }
                }}
                className='bg-gray-700 border-gray-600 text-gray-100'
              />
              {formErrors.expectedRuns && (
                <p className='text-red-400 text-sm mt-1'>{formErrors.expectedRuns}</p>
              )}
            </div>
          </>
        )}

        <div className='flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-2'>
          <div className='flex-1'>
            <label className='text-xs md:text-sm text-gray-400 mb-1.5 md:mb-2 block'>
              Betting Odds
            </label>
            <Select
              value={formData.oddsType}
              onValueChange={(value: 'positive' | 'negative') => onChange({ oddsType: value })}
            >
              <SelectTrigger className='bg-gray-700 border-gray-600 text-gray-100 h-9 md:h-10 text-sm'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='positive'>+ Odds</SelectItem>
                <SelectItem value='negative'>- Odds</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='flex-1'>
            <label className='text-xs md:text-sm text-gray-400 mb-1.5 md:mb-2 block'>
              Take Profit (%) <span className='text-gray-500'>(optional)</span>
            </label>
            <Input
              type='text'
              inputMode='decimal'
              placeholder='0'
              value={formData.takeProfit}
              onChange={(e) => {
                const value = e.target.value;
                
                // 🔒 SECURITY: Block dangerous input patterns
                if (!isSafeInput(value)) {
                  return;
                }
                
                // ✅ Allow numbers and floats with 2 decimal places max (up to 500%)
                const sanitized = sanitizeDecimal(value, -500, 500, true);
                onChange({ takeProfit: sanitized });
              }}
              onBlur={(e) => {
                // Format to 2 decimal places on blur if valid number
                const value = e.target.value;
                if (value && value !== '-' && value !== '.') {
                  const num = parseFloat(value);
                  if (!isNaN(num)) {
                    onChange({ takeProfit: formatToTwoDecimals(num) });
                  }
                }
              }}
              className='bg-gray-700 border-gray-600 text-gray-100 h-9 md:h-10 text-sm'
            />
          </div>
        </div>

        <div>
          <label className='text-xs md:text-sm text-gray-400 mb-1.5 md:mb-2 block'>
            Stake Amount (Coins) <span className='text-gray-500'>(minimum 1 coin)</span>
          </label>
          <Input
            type='text'
            inputMode='decimal'
            placeholder='Enter stake amount (min 1 coin)'
            value={formData.stakeAmount}
            onChange={(e) => {
              const value = e.target.value;
              
              // 🔒 SECURITY: Block dangerous input patterns
              if (!isSafeInput(value)) {
                return;
              }
              
              // ✅ Allow numbers and floats with 2 decimal places max
              const sanitized = sanitizeDecimal(value, 0, 1000000, false);
              onChange({ stakeAmount: sanitized });
            }}
            onBlur={(e) => {
              // Format to 2 decimal places on blur if valid number >= 1
              const value = e.target.value;
              if (value && value !== '.') {
                const num = parseFloat(value);
                if (!isNaN(num) && num >= 1) {
                  onChange({ stakeAmount: formatToTwoDecimals(num) });
                }
                // ✅ DO NOT auto-correct < 1 to 1.00 anymore
                // Let validation handle it and show error message
              }
            }}
            className='bg-gray-700 border-gray-600 text-gray-100 h-9 md:h-10 text-sm'
          />
          {formErrors.stakeAmount && (
            <p className='text-red-400 text-xs md:text-sm mt-1'>{formErrors.stakeAmount}</p>
          )}
        </div>

        <div className='bg-gray-700 p-2.5 md:p-3 rounded'>
          <div className='text-xs md:text-sm text-gray-300 space-y-1'>
            <div><strong>Your Balance:</strong> {userBalance.toFixed(2)} Coins</div>
            <div><strong>Expected Return:</strong> {formData.expectedReturn.toFixed(2)} Coins</div>
          </div>
        </div>

        {error && (
          <div className='bg-red-900/20 border border-red-600 text-red-400 px-2.5 md:px-3 py-1.5 md:py-2 rounded text-xs md:text-sm'>
            {error}
          </div>
        )}

        {success && (
          <div className='bg-green-900/20 border border-green-600 text-green-400 px-2.5 md:px-3 py-1.5 md:py-2 rounded text-xs md:text-sm'>
            {success}
          </div>
        )}

        <Button
          onClick={onPlaceBet}
          disabled={loading}
          className='w-full bg-[#00d084] hover:bg-[#00b874] text-white font-medium py-2 md:py-2.5 text-sm md:text-base'
        >
          {loading ? 'Creating...' : 'Place Bet Offer'}
        </Button>
      </CardContent>
    </Card>
  );
};

export default CreateOfferCard;


