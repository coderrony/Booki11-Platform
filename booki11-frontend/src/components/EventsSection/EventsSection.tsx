'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { cricketApi } from '@/lib/apis/cricketApi';
import { CricketFixture } from '@/types/cricket';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import CricketMatchCard from '@/components/CricketMatch/CricketMatchCard';
import { io, Socket } from 'socket.io-client';

interface EventsSectionProps {
  limit?: number;
}

export default function EventsSection({ limit = 6 }: EventsSectionProps) {
  const [fixtures, setFixtures] = useState<CricketFixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const socketRef = useRef<Socket|null>(null);

  const fetchFixtures = useCallback(async () => {
    try {
      setLoading(true);
      const response = await cricketApi.getLocalFixtures({ limit });
      if (response.success) {
        const sortedFixtures = response.data.sort((a: CricketFixture, b: CricketFixture) => {
          if (a.live && !b.live) return -1;
          if (!a.live && b.live) return 1;
          
          const dateA = new Date(a.starting_at);
          const dateB = new Date(b.starting_at);
          
          if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
          if (isNaN(dateA.getTime())) return 1;
          if (isNaN(dateB.getTime())) return -1;
          
          return dateA.getTime() - dateB.getTime();
        });
        
        setFixtures(sortedFixtures);
      } else {
        setError('Failed to load fixtures');
      }
    } catch (err) {
      setError('Failed to load fixtures');
      console.error('Error fetching fixtures:', err);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchFixtures();

    const url = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
    const s = io(url, { withCredentials: true });
    socketRef.current = s;
    s.emit('join_matches_feed');

    // ✅ ANTI-JUMPING FIX: Debounce updates and maintain carousel position
    let updateTimeout: NodeJS.Timeout | null = null;
    const pendingUpdates = new Set<number>();

    const onFixturesUpdated = (payload: any) => {
      const fixtureId = payload?.fixtureId;
      
      if (!fixtureId) return;
      
      // Collect fixture IDs that need updating
      pendingUpdates.add(Number(fixtureId));
      
      // Clear existing timeout
      if (updateTimeout) {
        clearTimeout(updateTimeout);
      }
      
      // Batch updates - wait 2 seconds for multiple updates
      updateTimeout = setTimeout(async () => {
        if (pendingUpdates.size === 0) return;
        
        try {
          // Fetch latest data
          const response = await cricketApi.getLocalFixtures({ limit });
          
          if (response.success) {
            setFixtures(prevFixtures => {
              // Update only fixtures that had changes
              const newFixtures = prevFixtures.map(prevFixture => {
                if (pendingUpdates.has(Number(prevFixture.id))) {
                  // Find updated version
                  const updated = response.data.find((f: CricketFixture) => 
                    Number(f.id) === Number(prevFixture.id)
                  );
                  return updated || prevFixture;
                }
                return prevFixture;
              });
              
              // Add any new fixtures that weren't in prev list
              response.data.forEach((newF: CricketFixture) => {
                if (!prevFixtures.some(pf => Number(pf.id) === Number(newF.id))) {
                  newFixtures.push(newF);
                }
              });
              
              // Sort with STABLE algorithm to minimize position changes
              const sorted = [...newFixtures].sort((a, b) => {
                // Live matches first (but maintain their relative order)
                if (a.live && !b.live) return -1;
                if (!a.live && b.live) return 1;
                
                // Within same category (both live or both not live), sort by start time
                const dateA = new Date(a.starting_at);
                const dateB = new Date(b.starting_at);
                
                if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
                if (isNaN(dateA.getTime())) return 1;
                if (isNaN(dateB.getTime())) return -1;
                
                return dateA.getTime() - dateB.getTime();
              });
              
              return sorted;
            });
          }
        } catch (err) {
          console.error('[EventsSection] Update error:', err);
        } finally {
          pendingUpdates.clear();
        }
      }, 2000); // 2 second debounce - batches multiple updates
    };

    s.on('fixtures_updated', onFixturesUpdated);
    
    return () => {
      if (updateTimeout) clearTimeout(updateTimeout);
      s.off('fixtures_updated', onFixturesUpdated);
      s.disconnect();
    };
  }, [fetchFixtures, limit]);

  const formatMatchTime = useCallback((startingAt: string, isLive: boolean = false) => {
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
      
      if (isToday) {
        return date.toLocaleTimeString('en-US', { 
          hour: 'numeric', 
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Dhaka'
        }) + ' (Dhaka)';
      }
      
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
        timeZone: 'Asia/Dhaka'
      }) + ' (Dhaka)';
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
  }, []);  // useCallback closing


  const generateMatchSlug = (fixture: any): string => {
    const localTeam = fixture.localteam?.name?.toLowerCase().replace(/\s+/g, '-') || 'team1';
    const visitorTeam = fixture.visitorteam?.name?.toLowerCase().replace(/\s+/g, '-') || 'team2';
    const format = fixture.type?.toLowerCase() || 't20';
    const league = fixture.league?.name?.toLowerCase().replace(/\s+/g, '-').replace(/\d+/g, '').replace(/^-+|-+$/g, '') || 'league';
    return `${localTeam}-vs-${visitorTeam}-${format}-${league}-${fixture.id}`;
  };

  const handleEventClick = (fixture: any) => {
    const slug = generateMatchSlug(fixture);
    window.location.href = `/${slug}`;
  };

  const getVisibleCount = () => {
    if (typeof window === 'undefined') return 2;
    if (window.innerWidth < 640) return 1; // sm breakpoint - show 1 card
    if (window.innerWidth < 1024) return 2; // lg breakpoint - show 2 cards
    return 3; // xl - show 3 cards
  };

  const [visibleCount, setVisibleCount] = useState(2);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  // Touch swipe minimum distance
  const minSwipeDistance = 50;

  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe && canGoNext) {
      goToNext();
    }
    if (isRightSwipe && canGoPrev) {
      goToPrev();
    }
  };

  const maxIndex = Math.max(0, fixtures.length - visibleCount);
  const canGoNext = currentIndex < maxIndex;
  const canGoPrev = currentIndex > 0;

  useEffect(() => {
    const handleResize = () => {
      const newVisibleCount = getVisibleCount();
      setVisibleCount(newVisibleCount);
      // Reset currentIndex if it's out of bounds
      setCurrentIndex(prevIndex => {
        const maxIndex = Math.max(0, fixtures.length - newVisibleCount);
        return Math.min(prevIndex, maxIndex);
      });
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (currentIndex > 0) {
          setCurrentIndex(prev => Math.max(prev - 1, 0));
        }
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        const maxIdx = Math.max(0, fixtures.length - visibleCount);
        if (currentIndex < maxIdx) {
          setCurrentIndex(prev => Math.min(prev + 1, maxIdx));
        }
      }
    };

    setVisibleCount(getVisibleCount());
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [fixtures.length, visibleCount, currentIndex]);

  const goToNext = () => {
    if (canGoNext) {
      setCurrentIndex(prev => Math.min(prev + 1, maxIndex));
    }
  };

  const goToPrev = () => {
    if (canGoPrev) {
      setCurrentIndex(prev => Math.max(prev - 1, 0));
    }
  };

  // ✅ useMemo to prevent unnecessary re-calculations
  const allFixtures = useMemo(() => 
    fixtures.map(fixture => ({
      ...fixture,
      formattedTime: formatMatchTime(fixture.starting_at || '', fixture.live || false)
    })),
    [fixtures, formatMatchTime]
  );
  
  // ✅ Preserve carousel position when fixtures update
  useEffect(() => {
    // If currentIndex is now out of bounds, adjust it
    const maxIdx = Math.max(0, fixtures.length - visibleCount);
    if (currentIndex > maxIdx) {
      setCurrentIndex(maxIdx);
    }
  }, [fixtures.length, visibleCount, currentIndex]);

  if (loading) {
    return (
      <div className="relative">
        <div className="overflow-hidden mx-6 md:mx-12">
          <div className="flex">
            {Array.from({ length: Math.min(limit, 3) }).map((_, index) => (
              <div
                key={index}
                className="flex-shrink-0 px-3"
                style={{ width: `${100 / Math.min(limit, 3)}%` }}
              >
                <div className="bg-gray-800 border border-gray-700 rounded-lg p-4 animate-pulse">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="h-4 bg-gray-700 rounded w-1/2"></div>
                      <div className="h-6 bg-gray-700 rounded w-16"></div>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="w-5 h-3 bg-gray-700 rounded-sm"></div>
                        <div className="h-5 bg-gray-700 rounded w-24"></div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-5 h-3 bg-gray-700 rounded-sm"></div>
                        <div className="h-5 bg-gray-700 rounded w-24"></div>
                      </div>
                    </div>
                    <div className="h-4 bg-gray-700 rounded w-1/3 mx-auto"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-400 mb-4">{error}</p>
        <button 
          onClick={() => window.location.reload()} 
          className="text-[#00d084] hover:text-[#00b874] transition-colors"
        >
          Try Again
        </button>
      </div>
    );
  }

  if (fixtures.length === 0) {
    return (
      <div className="text-center py-8">
        <Calendar className="w-12 h-12 text-gray-600 mx-auto mb-4" />
        <p className="text-gray-400">No upcoming matches available</p>
      </div>
    );
  }

  return (
    <div className="relative">
      {/* Navigation Arrows */}
      <Button
        variant="ghost"
        size="icon"
        className={`absolute -left-2 sm:-left-4 md:-left-6 top-1/2 transform -translate-y-1/2 z-10 bg-red-600 hover:bg-red-700 text-white border-none h-8 w-8 md:h-12 md:w-12 rounded-full shadow-lg transition-all ${
          !canGoPrev ? 'opacity-50 cursor-not-allowed' : 'hover:scale-110'
        }`}
        onClick={goToPrev}
        disabled={!canGoPrev}
      >
        <ChevronLeft className="h-4 w-4 md:h-6 md:w-6" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        className={`absolute -right-2 sm:-right-4 md:-right-6 top-1/2 transform -translate-y-1/2 z-10 bg-red-600 hover:bg-red-700 text-white border-none h-8 w-8 md:h-12 md:w-12 rounded-full shadow-lg transition-all ${
          !canGoNext ? 'opacity-50 cursor-not-allowed' : 'hover:scale-110'
        }`}
        onClick={goToNext}
        disabled={!canGoNext}
      >
        <ChevronRight className="h-4 w-4 md:h-6 md:w-6" />
      </Button>

      {/* Events Container */}
      <div className="overflow-hidden mx-2 sm:mx-6 md:mx-12">
        <div 
          className="flex transition-transform duration-300 ease-in-out cursor-grab active:cursor-grabbing"
          style={{ 
            transform: `translateX(-${currentIndex * (100 / visibleCount)}%)`,
          }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          {allFixtures.map((fixture) => (
            <div
              key={fixture.id}
              className="flex-shrink-0 px-1 sm:px-2 md:px-3"
              style={{ width: `${100 / visibleCount}%` }}
            >
              <div className="w-full h-[240px] sm:h-[260px] md:h-[280px]">
                <CricketMatchCard
                  fixture={fixture}
                  onClick={() => handleEventClick(fixture)}
                  className="w-full h-full"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Dots Indicator - Only show if there are multiple pages */}
      {maxIndex > 0 && (
        <div className="flex justify-center mt-4 sm:mt-6 space-x-1 sm:space-x-2">
          {Array.from({ length: maxIndex + 1 }).map((_, index) => (
            <button
              key={index}
              className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full transition-all duration-200 ${
                index === currentIndex ? 'bg-[#00d084] scale-125' : 'bg-gray-600 hover:bg-gray-500'
              }`}
              onClick={() => setCurrentIndex(Math.min(index, maxIndex))}
              aria-label={`Go to page ${index + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
