import React from 'react';
import type { Bet } from '@/types/betting';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';

interface AcceptOffersCardProps {
  offers: Bet[];
  onAccept: (bet: Bet, type: 'full' | 'partial') => void;
}

const AcceptOffersCard: React.FC<AcceptOffersCardProps> = ({ offers, onAccept }) => {
  return (
    <Card className='bg-gray-800 border-gray-700'>
      <CardHeader>
        <CardTitle className='text-[#00d084]'>Accept Offers</CardTitle>
      </CardHeader>
      <CardContent>
        {offers.length === 0 ? (
          <div className='text-center py-8'>
            <p className='text-gray-400'>No offers available for this option</p>
          </div>
        ) : (
          <div className='space-y-3 max-h-96 overflow-y-auto'>
            {offers.map((bet) => (
              <div key={bet.id} className='bg-gray-700 p-3 rounded space-y-2'>
                <div className='text-sm text-gray-300'>
                  <div><strong>Creator:</strong> {bet.creator.firstName} {bet.creator.lastName}</div>
                  <div><strong>Selection:</strong> {bet.selection}</div>
                  <div><strong>Odds:</strong> {bet.oddsPercentage > 0 ? '+' : ''}{bet.oddsPercentage}%</div>
                  <div><strong>Available:</strong> {bet.remainingStake} Coins</div>
                </div>
                <div className='flex space-x-2'>
                  <Button
                    size='sm'
                    onClick={() => onAccept(bet, 'full')}
                    className='flex-1 bg-[#00d084] hover:bg-[#00b874] text-white'
                  >
                    Accept Full
                  </Button>
                  <Button
                    size='sm'
                    variant='outline'
                    onClick={() => onAccept(bet, 'partial')}
                    className='flex-1 border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white'
                  >
                    Accept Partial
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AcceptOffersCard;


