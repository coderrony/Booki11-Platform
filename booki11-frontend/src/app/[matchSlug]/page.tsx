'use client';

import { useEffect, useState } from 'react';
import { notFound } from 'next/navigation';
import EventsSection from '@/components/EventsSection/EventsSection';
import BettingOptionsSection from '@/components/BettingOptionsSection/BettingOptionsSection';
import GlobalOffersSection from '@/components/GlobalOffersSection/GlobalOffersSection';
import { getFlagUrl } from '@/utils/teamFlags';
import FallbackImage from '@/components/ui/FallbackImage';
import { useMatchData } from '@/hooks/useMatchData';
import { MatchDataError } from '@/components/ErrorBoundary/MatchDataError';

interface MatchPageProps {
  params: Promise<{ matchSlug: string }>;
}

function getFixtureIdFromSlug(slug: string): number {
  const parts = slug.split('-');
  const lastPart = parts[parts.length - 1];
  const id = parseInt(lastPart);
  return isNaN(id) ? 0 : id;
}

export function generateMatchSlug(fixture: any): string {
  const localTeam = fixture.localteam?.name?.toLowerCase().replace(/\s+/g, '-') || 'team1';
  const visitorTeam = fixture.visitorteam?.name?.toLowerCase().replace(/\s+/g, '-') || 'team2';
  const format = fixture.type?.toLowerCase() || 't20';
  const league = fixture.league?.name?.toLowerCase().replace(/\s+/g, '-').replace(/\d+/g, '').replace(/^-+|-+$/g, '') || 'league';
  return `${localTeam}-vs-${visitorTeam}-${format}-${league}-${fixture.id}`;
}

export default function MatchPage({ params }: MatchPageProps) {
  const [fixtureId, setFixtureId] = useState<number | null>(null);
  const [slugError, setSlugError] = useState<string | null>(null);

  const formatMatchTime = (startingAt: string) => {
    if (!startingAt) return 'TBD';
    
    const date = new Date(startingAt);
    
    if (isNaN(date.getTime())) {
      return 'TBD';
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

  // Reset scroll position on page load to prevent mobile scroll restoration issues
  useEffect(() => {
    if (typeof window === 'undefined') return;
    
    // Disable browser scroll restoration for this page
    const prevScrollRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    
    // Scroll to top on mount
    window.scrollTo({ top: 0, behavior: 'auto' });
    
    return () => {
      window.history.scrollRestoration = prevScrollRestoration;
    };
  }, []);

  useEffect(() => {
    const initializeFixture = async () => {
      try {
        const resolvedParams = await params;
        const { matchSlug } = resolvedParams;
        const id = getFixtureIdFromSlug(matchSlug);

        if (id === 0) {
          setSlugError('INVALID_MATCH_ID');
          return;
        }

        setFixtureId(id);
        setSlugError(null);
      } catch (error) {
        console.error('Error resolving params:', error);
        setSlugError('INVALID_MATCH_ID');
      }
    };

    initializeFixture();
  }, [params]);

  const { matchData: fixture, bettingOptions, error, loading, retry } = useMatchData(fixtureId || 0);

  // Redirect to 404 page for invalid match slugs
  if (slugError) {
    notFound();
  }

  if (!fixtureId) {
    return null;
  }

  /**
   * Simple and professional loading state for match details
   * Features cricket ball animation with clean design
   */
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center">
          {/* Animated Cricket Ball */}
          <div className="relative inline-block mb-6">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-red-500 to-red-700 animate-spin shadow-lg shadow-red-500/50">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-1 h-12 bg-white/30 rounded-full"></div>
              </div>
            </div>
            <div className="absolute inset-0 rounded-full border-2 border-green-500 animate-ping"></div>
          </div>
          
          {/* Loading Text */}
          <h2 className="text-xl font-bold text-white mb-2 animate-pulse">
            Loading Match Details...
          </h2>
          <p className="text-gray-400 text-sm">Please wait</p>
        </div>
      </div>
    );
  }

  // Check if match is finished
  const isMatchFinished = fixture && ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS'].some(
    status => fixture.status?.toUpperCase().includes(status)
  );

  if (error || !fixture) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="max-w-md w-full mx-4">
          <MatchDataError error={error || 'SERVICE_ERROR'} onRetry={retry} />
        </div>
      </div>
    );
  }

  // Show professional message for finished matches
  if (isMatchFinished) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full mx-4">
          <div className="bg-gradient-to-br from-gray-800 to-gray-900 rounded-xl shadow-2xl p-8 border border-gray-700">
            <div className="text-center">
              {/* Cricket Trophy Icon */}
              <div className="mx-auto w-20 h-20 bg-gradient-to-br from-yellow-500 to-amber-600 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-yellow-500/50">
                <span className="text-4xl">🏏</span>
              </div>

              {/* Match Completed Title */}
              <h2 className="text-3xl font-bold text-white mb-3">
                Match Completed
              </h2>

              {/* Match Details */}
              <div className="bg-gray-700/50 rounded-lg p-6 mb-6 border border-gray-600">
                <h3 className="text-xl font-semibold text-gray-100 mb-3">
                  {fixture.localteam?.name} vs {fixture.visitorteam?.name}
                </h3>
                <p className="text-gray-400 text-sm mb-2">
                  {fixture.league?.name} • {fixture.type}
                </p>
                {fixture.winnerTeamId && (
                  <div className="mt-4 pt-4 border-t border-gray-600">
                    <p className="text-sm text-gray-400 mb-2">Winner</p>
                    <p className="text-2xl font-bold text-green-400">
                      🏆 {fixture.winnerTeamId === fixture.localteam?.id 
                        ? fixture.localteam?.name 
                        : fixture.visitorteam?.name}
                    </p>
                  </div>
                )}
              </div>

              {/* Professional Message */}
              <p className="text-gray-300 mb-8 leading-relaxed max-w-lg mx-auto">
                This match has concluded and all bets have been settled. 
                Thank you for participating! Check your <strong className="text-[#00d084]">My Bets</strong> page to view the final results.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button 
                  onClick={() => window.location.href = '/my-bets'}
                  className="bg-gradient-to-r from-[#00d084] to-[#00f094] hover:from-[#00f094] hover:to-[#00d084] text-white font-semibold px-8 py-3 rounded-lg transition-all duration-200 shadow-lg shadow-[#00d084]/50 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  View My Bets
                </button>
                
                <button 
                  onClick={() => window.location.href = '/'}
                  className="bg-gray-700 hover:bg-gray-600 text-white font-semibold px-8 py-3 rounded-lg transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                  Browse Other Matches
                </button>
              </div>

              {/* Final Scores Display */}
              {fixture.scoreboards && fixture.scoreboards.length > 0 && (
                <div className="mt-8 pt-6 border-t border-gray-700">
                  <p className="text-sm text-gray-400 mb-4">Final Score</p>
                  <div className="space-y-3">
                    {fixture.scoreboards.map((scoreboard: any, index: number) => {
                      const team = scoreboard.type === 'home' ? fixture.localteam : fixture.visitorteam;
                      return (
                        <div key={index} className="flex items-center justify-between bg-gray-700/50 p-4 rounded-lg">
                          <div className="flex items-center gap-3">
                            <span className="text-white font-medium">
                              {team?.name || team?.code}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-2xl font-bold text-white">
                              {scoreboard.score ?? 0}/{scoreboard.wickets ?? 0}
                            </span>
                            {scoreboard.overs !== null && scoreboard.overs !== undefined && (
                              <span className="text-gray-400 ml-2">({scoreboard.overs})</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="w-full bg-gray-800 py-6 md:py-12">
        <div className="container px-3 md:px-4">
          <div className="mb-4 md:mb-8">
            <h2 className="text-xl md:text-3xl font-bold text-gray-100 mb-1 md:mb-2">
              Other Cricket Matches
            </h2>
            <p className="text-gray-400 text-sm md:text-base">
              Browse other live and upcoming cricket matches
            </p>
          </div>
          <EventsSection limit={6} />
        </div>
      </section>

      <section className="w-full bg-gray-900 py-6 md:py-12">
        <div className="container px-3 md:px-4">
          {/* Cricbuzz-style Match Header */}
          <div className="mb-4 md:mb-8 bg-gray-800 rounded-lg p-4 md:p-6">
            <div className="space-y-3 md:space-y-4">
              {/* Match title */}
              <div className="border-b border-gray-700 pb-3 md:pb-4">
                <h1 className="text-lg md:text-2xl font-bold text-gray-100">
                  {fixture.localteam?.name} vs {fixture.visitorteam?.name}, {fixture.type}
                  {fixture.live && <span className="text-red-500 ml-1 md:ml-2 text-sm md:text-base">- Live</span>}
                </h1>
                <p className="text-gray-400 mt-1 text-xs md:text-sm">
                  Series: {fixture.league?.name} • Venue: {fixture.venue?.name || 'TBD'}
                </p>
                <p className="text-gray-300 mt-1 md:mt-2 text-sm md:text-base">
                  {fixture.live ? 'Live Now' : `Starts: ${formatMatchTime(fixture.starting_at)}`}
                </p>
              </div>

              {/* Live scores or match info */}
              {fixture.live && fixture.scoreboards && fixture.scoreboards.length > 0 ? (
                <div className="space-y-2 md:space-y-3">
                  {fixture.scoreboards.map((scoreboard: any, index: number) => {
                    const team = scoreboard.type === 'home' ? fixture.localteam : fixture.visitorteam;
                    
                    const score = scoreboard.score ?? null;
                    const wickets = scoreboard.wickets ?? null;
                    const overs = scoreboard.overs ?? null;
                    
                    return (
                      <div key={index} className="flex items-center justify-between bg-gray-700 p-3 md:p-4 rounded-lg">
                        <div className="flex items-center space-x-2 md:space-x-3">
                          <FallbackImage 
                            src={getFlagUrl(team?.name || '', 'w40')} 
                            alt={`${team?.name} flag`}
                            width={32}
                            height={20}
                            className="w-6 h-4 md:w-8 md:h-5 object-cover rounded-sm"
                          />
                          <span className="text-white font-medium text-sm md:text-lg">
                            {team?.code || team?.name}
                          </span>
                        </div>
                        <div className="text-right">
                          <div className="text-white font-bold text-base md:text-xl">
                            {score ?? '–'}-{wickets ?? '–'} ({overs ?? '–'})
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {fixture.note && (
                    <div className="text-xs md:text-sm text-gray-400 italic">
                      {fixture.note}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2 md:space-y-3">
                  <div className="flex items-center justify-between bg-gray-700 p-3 md:p-4 rounded-lg">
                    <div className="flex items-center space-x-2 md:space-x-3">
                      <FallbackImage 
                        src={getFlagUrl(fixture.localteam?.name || '', 'w40')} 
                        alt={`${fixture.localteam?.name} flag`}
                        width={32}
                        height={20}
                        className="w-6 h-4 md:w-8 md:h-5 object-cover rounded-sm"
                      />
                      <span className="text-white font-medium text-sm md:text-lg">
                        {fixture.localteam?.name}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between bg-gray-700 p-3 md:p-4 rounded-lg">
                    <div className="flex items-center space-x-2 md:space-x-3">
                      <FallbackImage 
                        src={getFlagUrl(fixture.visitorteam?.name || '', 'w40')} 
                        alt={`${fixture.visitorteam?.name} flag`}
                        width={32}
                        height={20}
                        className="w-6 h-4 md:w-8 md:h-5 object-cover rounded-sm"
                      />
                      <span className="text-white font-medium text-sm md:text-lg">
                        {fixture.visitorteam?.name}
                      </span>
                    </div>
                  </div>
                  <div className="text-center text-gray-400 bg-gray-700 p-3 md:p-4 rounded-lg">
                    <div className="font-medium text-xs md:text-sm">
                      {(() => {
                        try {
                          const date = new Date(fixture.starting_at);
                          if (isNaN(date.getTime())) return <>START TIME: TBD</>;
                          const txt = date.toLocaleString('en-US', {
                            timeZone: 'Asia/Dhaka',
                            dateStyle: 'medium',
                            timeStyle: 'short'
                          }) + ' (Dhaka)';
                          return <>START TIME: {txt}</>;
                        } catch (error) {
                          console.error('Error formatting date:', error);
                          return <>START TIME: TBD</>;
                        }
                      })()}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <BettingOptionsSection fixture={fixture} bettingOptions={bettingOptions} />
        </div>
      </section>

      {/* Match-specific Betting Marketplace - Show offers for this match only */}
      {/* Only render when fixtureId is set to avoid fetching all offers initially */}
      {fixtureId && (
        <GlobalOffersSection 
          title="Match Betting Offers" 
          subtitle={`Bet offers for ${fixture.localteam?.name || 'Team 1'} vs ${fixture.visitorteam?.name || 'Team 2'}`}
          showMatchLink={false}
          fixtureId={fixtureId}
        />
      )}
    </>
  );
}
