import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { ScrollArea } from '../ui/scroll-area';
import { getRelativeTime } from '@/lib/bettingCalculations';
import { Copy, Check } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface OptionOffersPanelProps {
  offers: Array<{
    offerId: string;
    publicId: string;
    amountOpen: number;
    amountTotal: number;
    side: string;
    expectedValue?: number;
    userId: string;
    oddsType?: string;
    takeProfit?: number;
    expectedReturn?: number;
    createdAt?: number;
    localteamName?: string;
    visitorteamName?: string;
    optionName?: string;
  }>;
  onAccept: (offer: any) => void;
  onCancel: (offerId: string) => void;
  myUserId?: string;
  isMatchWinner?: boolean;
  localteamName?: string;
  visitorteamName?: string;
}

const OptionOffersPanel: React.FC<OptionOffersPanelProps> = ({ offers, onAccept, myUserId, isMatchWinner = false, localteamName, visitorteamName }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { isAuthenticated } = useAuth();
  
  // Filter out user's own offers, offers with 0 stake, and sort others by creation time (oldest first for FIFO matching)
  const filtered = [...(offers || [])].filter(o => {
    // Filter out own offers
    if (myUserId && o.userId === myUserId) return false;
    // Filter out offers with 0 or very small remaining amount (< 0.01)
    if (!o.amountOpen || o.amountOpen < 0.01) return false;
    return true;
  });
  const sorted = filtered.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  const hasOffers = sorted.length > 0;

  // Helper to copy offer ID
  const copyOfferId = async (publicId: string) => {
    try {
      await navigator.clipboard.writeText(publicId);
      setCopiedId(publicId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  // Helper to reverse side
  const getOppositeSide = (side: string): string => {
    if (side === 'OVER') return 'UNDER';
    if (side === 'UNDER') return 'OVER';
    if (side === 'LOCALTEAM') return 'VISITORTEAM';
    if (side === 'VISITORTEAM') return 'LOCALTEAM';
    return side;
  };

  // Helper to get team name based on side
  const getTeamName = (side: string, offerData?: any): string => {
    if (side === 'LOCALTEAM') {
      return offerData?.localteamName || localteamName || 'Local Team';
    } else if (side === 'VISITORTEAM') {
      return offerData?.visitorteamName || visitorteamName || 'Visitor Team';
    }
    return side;
  };

  // Helper to reverse odds type
  const getOppositeOddsType = (oddsType: string): string => {
    return oddsType === 'positive' ? 'negative' : 'positive';
  };

  return (
    <Card className='bg-gray-800 border-gray-700'>
      <CardHeader>
        <CardTitle className='text-[#00d084]'>Live Offers</CardTitle>
      </CardHeader>
      <CardContent>
        {!hasOffers ? (
          <div className='text-center py-8'>
            <p className='text-gray-400'>No live offers for this option</p>
          </div>
        ) : (
          <ScrollArea className='h-96 pr-2'>
            <div className='space-y-3'>
            {sorted.map((o) => {
              const takeProfit = o.takeProfit || 0;
              const oddsType = o.oddsType || 'positive';
              
              // Use amountOpen (remaining) instead of amountTotal for calculations
              const makerStakeRemaining = o.amountOpen;
              const originalMakerStake = o.amountTotal;
              const originalMakerExpectedReturn = o.expectedReturn || (originalMakerStake * 2);
              
              // Calculate proportional expected return based on remaining amount
              const proportionalExpectedReturn = originalMakerStake > 0
                ? (makerStakeRemaining / originalMakerStake) * originalMakerExpectedReturn
                : makerStakeRemaining * 2;
              
              // P2P Logic: Taker stake = Proportional expected return - Remaining maker stake
              // ✅ FIX: Round to 2 decimal places to avoid floating-point precision errors
              const takerStake = Math.round((proportionalExpectedReturn - makerStakeRemaining) * 100) / 100;
              
              // Counter odds type (opposite)
              const counterOddsType = getOppositeOddsType(oddsType);
              
              // Expected return for taker = proportional pot
              // ✅ FIX: Round to 2 decimal places to avoid floating-point precision errors
              const counterExpectedReturn = Math.round(proportionalExpectedReturn * 100) / 100;
              
              // For Expected Runs: subtract 0.5 and show opposite side
              const displayExpectedValue = typeof o.expectedValue === 'number' 
                ? (o.expectedValue - 0.5).toFixed(1)
                : null;
              const displaySide = getOppositeSide(o.side);
              
              // Relative time
              const timeAgo = o.createdAt ? getRelativeTime(o.createdAt) : '';

              return (
                <div key={o.offerId} className='bg-gray-700 p-4 rounded-lg space-y-3 border border-gray-600 hover:border-[#00d084] transition-colors'>
                  {o.optionName && (
                    <div className='mb-2 pb-2 border-b border-gray-600'>
                      <p className='text-[#00d084] font-semibold text-sm'>{o.optionName}</p>
                    </div>
                  )}
                  <div className='grid grid-cols-2 gap-3 text-sm'>
                    <div>
                      <p className='text-gray-400 text-xs'>Offer ID</p>
                      <div className='flex items-center gap-2'>
                        <p className='font-semibold text-gray-200'>{o.publicId}</p>
                        <button
                          onClick={() => copyOfferId(o.publicId)}
                          className='text-gray-400 hover:text-[#00d084] transition-colors'
                          title='Copy Offer ID'
                        >
                          {copiedId === o.publicId ? (
                            <Check className='w-3 h-3 text-green-400' />
                          ) : (
                            <Copy className='w-3 h-3' />
                          )}
                        </button>
                      </div>
                    </div>
                    {!isMatchWinner && (
                      <div>
                        <p className='text-gray-400 text-xs'>Selected</p>
                        <p className='font-semibold text-gray-200'>{displaySide}</p>
                      </div>
                    )}
                    <div>
                      <p className='text-gray-400 text-xs'>Stake Amount</p>
                      <p className='font-semibold text-gray-200'>{takerStake.toFixed(2)} coins</p>
                    </div>
                    {takeProfit !== undefined && (
                      <div>
                        <p className='text-gray-400 text-xs'>Betting Odds</p>
                        <p className='font-semibold text-[#00d084]'>
                          {counterOddsType === 'positive' ? '+' : '-'}{takeProfit.toFixed(2)}%
                        </p>
                      </div>
                    )}
                    {isMatchWinner ? (
                      <div>
                        <p className='text-gray-400 text-xs'>Selected Team</p>
                        <p className='font-semibold text-[#00d084]'>{getTeamName(displaySide, o)}</p>
                      </div>
                    ) : displayExpectedValue && (
                      <div>
                        <p className='text-gray-400 text-xs'>Expected Runs</p>
                        <p className='font-semibold text-gray-200'>{displayExpectedValue} {displaySide}</p>
                      </div>
                    )}
                    {counterExpectedReturn !== undefined && (
                      <div>
                        <p className='text-gray-400 text-xs'>Expected Return</p>
                        <p className='font-semibold text-green-400'>{counterExpectedReturn.toFixed(2)} coins</p>
                      </div>
                    )}
                    {timeAgo && (
                      <div>
                        <p className='text-gray-400 text-xs'>Created</p>
                        <p className='font-semibold text-gray-300 text-xs'>{timeAgo}</p>
                      </div>
                    )}
                  </div>
                  <Button
                    size='sm'
                    onClick={() => onAccept({
                      ...o,
                      takerStake, // Pass calculated taker stake
                      counterExpectedReturn, // Pass taker's expected return
                    })}
                    disabled={!isAuthenticated}
                    className='w-full bg-[#00d084] hover:bg-[#00b874] text-white font-semibold disabled:opacity-70'
                  >
                    {!isAuthenticated ? 'Login to Accept' : 'Accept Offer'}
                  </Button>
                </div>
              );
            })}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
};

export default OptionOffersPanel;


