import React from 'react';
import type { BettingOption } from './types';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';

interface OptionsGridProps {
  groupedOptions: Record<string, BettingOption[]>;
  onCreateBet: (option: BettingOption) => void;
}

const OptionsGrid: React.FC<OptionsGridProps> = ({ groupedOptions, onCreateBet }) => {
  return (
    <div className='space-y-4 md:space-y-6'>
      {Object.entries(groupedOptions).map(([category, options]) => (
        <div key={category}>
          <h3 className='text-base md:text-xl font-semibold text-gray-100 mb-3 md:mb-4 capitalize'>
            {category.replace('-', ' ')} Betting Options
          </h3>
          <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-3'>
            {options.map((option) => (
              <Card
                key={option.id}
                className='bg-gray-800 border-gray-700 hover:border-[#00d084] transition-all duration-300 cursor-pointer'
                onClick={() => onCreateBet(option)}
              >
                <CardContent className='p-3 md:p-4'>
                  <div className='flex items-center space-x-2 md:space-x-3 mb-2 md:mb-3'>
                    <div className='text-[#00d084] text-sm md:text-base'>{option.icon}</div>
                    <div className='flex-1'>
                      <h4 className='font-semibold text-gray-100 text-xs md:text-sm'>
                        {option.title}
                      </h4>
                      <p className='text-[10px] md:text-xs text-gray-400'>
                        {option.description}
                      </p>
                    </div>
                  </div>
                  <Button
                    className='w-full bg-[#00d084] hover:bg-[#00b874] text-white font-medium py-1.5 md:py-2 text-xs md:text-sm'
                    onClick={(e) => {
                      e.stopPropagation();
                      onCreateBet(option);
                    }}
                  >
                    Create Bet Offer
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default OptionsGrid;


