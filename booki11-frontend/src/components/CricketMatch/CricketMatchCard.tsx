'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CricketFixture } from '@/types/cricket';
import { getFlagUrl } from '@/utils/teamFlags';
import { Clock } from 'lucide-react';
import FallbackImage from '@/components/ui/FallbackImage';

interface CricketMatchCardProps {
  fixture: CricketFixture;
  onClick: () => void;
  className?: string;
}

export default function CricketMatchCard({ fixture, onClick, className = '' }: CricketMatchCardProps) {
  const formatMatchTime = (startingAt: string, isLive: boolean = false) => {
    if (!startingAt) return 'TBD';
    
    const date = new Date(startingAt);
    
    if (isNaN(date.getTime())) {
      // console.warn('Invalid date format:', startingAt);
      return 'TBD';
    }
    
    if (isLive) {
      return 'Live Now';
    }
    
    try {
      const now = new Date();
      const nowDhaka = new Date(now.toLocaleString("en-US", {timeZone: "Asia/Dhaka"}));
      const matchTimeDhaka = new Date(date.toLocaleString("en-US", {timeZone: "Asia/Dhaka"}));
      
      const isToday = matchTimeDhaka.toDateString() === nowDhaka.toDateString();
      const isTomorrow = new Date(nowDhaka.getTime() + 24 * 60 * 60 * 1000).toDateString() === matchTimeDhaka.toDateString();
      
      if (isToday) {
        return 'Today ' + date.toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Dhaka'
        });
      }
      
      if (isTomorrow) {
        return 'Tomorrow ' + date.toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Dhaka'
        });
      }
      
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Dhaka'
      });
    } catch (error) {
      console.error('Error formatting time for Dhaka timezone:', error);
      return date.toLocaleString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    }
  };


  const getScoreDisplay = (fixture: CricketFixture) => {
    if (!fixture.live || !fixture.scoreboards || fixture.scoreboards.length === 0) {
      return null;
    }

    const homeScore = fixture.scoreboards.find(s => s.type === 'home');
    const awayScore = fixture.scoreboards.find(s => s.type === 'away');

    const formatScore = (scoreboard: any) => {
      if (!scoreboard) return null;
      
      const score = scoreboard.score ?? null;
      const wickets = scoreboard.wickets ?? null;
      const overs = scoreboard.overs ?? null;
      
      if (score === null && wickets === null && overs === null) return null;
      
      return `${score ?? '–'}-${wickets ?? '–'} (${overs ?? '–'})`;
    };

    return {
      home: formatScore(homeScore),
      away: formatScore(awayScore)
    };
  };

  const scoreDisplay = getScoreDisplay(fixture);

  if (fixture.live) {
    return (
      <Card 
        className={`bg-gray-800 border-gray-700 hover:border-[#00d084] transition-all duration-300 cursor-pointer hover:shadow-lg hover:shadow-[#00d084]/20 h-full ${className}`}
        onClick={onClick}
      >
        <CardContent className="p-4 h-full flex flex-col">
          <div className="space-y-3 flex-1 flex flex-col">
            {/* Match format and live badge */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-300">
                {fixture.type} • {fixture.league?.name}
              </span>
              <Badge className="bg-red-600 hover:bg-red-700 text-white animate-pulse">
                <div className="w-2 h-2 bg-white rounded-full mr-1"></div>
                LIVE
              </Badge>
            </div>

            {/* Teams with flags and scores */}
            <div className="space-y-2">
              {/* Home team */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FallbackImage 
                    src={getFlagUrl(fixture.localteam?.name || '', 'w20')} 
                    alt={`${fixture.localteam?.name} flag`}
                    width={20}
                    height={12}
                    className="w-5 h-3 object-cover rounded-sm"
                  />
                  <span className="text-white font-medium">
                    {fixture.localteam?.code || fixture.localteam?.name}
                  </span>
                </div>
                {scoreDisplay && scoreDisplay.home && (
                  <span className="text-white font-bold text-lg">
                    {scoreDisplay.home}
                  </span>
                )}
              </div>

              {/* Away team */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FallbackImage 
                    src={getFlagUrl(fixture.visitorteam?.name || '', 'w20')} 
                    alt={`${fixture.visitorteam?.name} flag`}
                    width={20}
                    height={12}
                    className="w-5 h-3 object-cover rounded-sm"
                  />
                  <span className="text-white font-medium">
                    {fixture.visitorteam?.code || fixture.visitorteam?.name}
                  </span>
                </div>
                {scoreDisplay && scoreDisplay.away && (
                  <span className="text-white font-bold text-lg">
                    {scoreDisplay.away}
                  </span>
                )}
              </div>
            </div>

            {/* Match note/status - with fixed height to prevent jumping */}
            <div className="min-h-[40px] flex items-center justify-center">
              {fixture.note && (
                <div className="text-sm text-gray-400 border-t border-gray-700 pt-2 line-clamp-2">
                  {fixture.note}
                </div>
              )}
            </div>

            {/* View betting options - pushed to bottom */}
            <div className="flex items-center justify-center pt-2 mt-auto">
              <span className="text-xs text-[#00d084] hover:text-[#00b874] transition-colors font-medium">
                View Betting Options →
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  } else {
    return (
      <Card 
        className={`bg-gray-800 border-gray-700 hover:border-[#00d084] transition-all duration-300 cursor-pointer hover:shadow-lg hover:shadow-[#00d084]/20 h-full ${className}`}
        onClick={onClick}
      >
        <CardContent className="p-4 h-full flex flex-col">
          <div className="space-y-3 flex-1 flex flex-col">
            {/* Match format and status */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-300">
                {fixture.type} • {fixture.league?.name}
              </span>
              <Badge variant="outline" className="border-gray-600 text-gray-300">
                <Clock className="w-3 h-3 mr-1" />
                Upcoming
              </Badge>
            </div>

            {/* Teams with flags */}
            <div className="space-y-2">
              {/* Home team */}
              <div className="flex items-center space-x-2">
                <FallbackImage 
                  src={getFlagUrl(fixture.localteam?.name || '', 'w20')} 
                  alt={`${fixture.localteam?.name} flag`}
                  width={20}
                  height={12}
                  className="w-5 h-3 object-cover rounded-sm"
                />
                <span className="text-white font-medium">
                  {fixture.localteam?.name}
                </span>
              </div>

              {/* Away team */}
              <div className="flex items-center space-x-2">
                <FallbackImage 
                  src={getFlagUrl(fixture.visitorteam?.name || '', 'w20')} 
                  alt={`${fixture.visitorteam?.name} flag`}
                  width={20}
                  height={12}
                  className="w-5 h-3 object-cover rounded-sm"
                />
                <span className="text-white font-medium">
                  {fixture.visitorteam?.name}
                </span>
              </div>
            </div>

            {/* Start time */}
            <div className="text-center text-sm text-gray-400 border-t border-gray-700 pt-2">
              {formatMatchTime(fixture.starting_at, fixture.live)}
            </div>

            {/* Match note - with fixed space to prevent jumping */}
            <div className="min-h-[40px] flex items-center justify-center">
              {fixture.note && (
                <div className="text-sm text-gray-400 line-clamp-2">
                  {fixture.note}
                </div>
              )}
            </div>

            {/* View betting options - pushed to bottom */}
            <div className="flex items-center justify-center pt-2 mt-auto">
              <span className="text-xs text-[#00d084] hover:text-[#00b874] transition-colors font-medium">
                View Betting Options →
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }
}
