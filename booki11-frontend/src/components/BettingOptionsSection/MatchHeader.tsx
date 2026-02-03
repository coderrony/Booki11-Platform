import React from 'react';
import type { CricketFixture } from '@/types/cricket';
import { Badge } from '../ui/badge';

interface MatchHeaderProps {
  fixture: CricketFixture;
}

const MatchHeader: React.FC<MatchHeaderProps> = ({ fixture }) => {
  return (
    <div className='text-center'>
      <h1 className='text-4xl font-bold text-gray-100 mb-4'>
        {fixture.localteam?.name} vs {fixture.visitorteam?.name}
      </h1>
      <div className='flex items-center justify-center space-x-4'>
        <Badge
          className={
            fixture.live
              ? 'bg-red-600 text-white animate-pulse'
              : 'bg-gray-700 text-gray-300'
          }
        >
          {fixture.live ? 'LIVE' : fixture.status}
        </Badge>
        <span className='text-gray-400'>{fixture.type}</span>
        <span className='text-gray-400'>{fixture.league?.name}</span>
      </div>
    </div>
  );
};

export default MatchHeader;


