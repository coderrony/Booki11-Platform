'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { offersApi } from '@/lib/apis/offersApi';
import { walletApi } from '@/lib/apis/walletApi';
import { Loader2, TrendingUp, Copy, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { generateOptionLabel } from '@/lib/optionLabels';
import AcceptOfferModal from '../BettingOptionsSection/AcceptOfferModal';
import { getRelativeTime } from '@/lib/bettingCalculations';
import { io, Socket } from 'socket.io-client';

interface GlobalOffer {
  offerId: string;
  publicId: string;
  fixtureId: number;
  innings: number;
  optionKey: string;
  side: string;
  expectedValue?: number;
  amountOpen: number;
  amountTotal: number;
  userId: string;
  oddsType?: string;
  takeProfit?: number;
  expectedReturn?: number;
  createdAt: number;
  matchName?: string;
  localteamName?: string;
  localteamCode?: string;
  visitorteamName?: string;
  visitorteamCode?: string;
  matchType?: string;
  leagueName?: string;
  isLive: boolean;
}

interface GlobalOffersSectionProps {
  title?: string;
  showMatchLink?: boolean;
  fixtureId?: number; // Optional: filter offers by specific match
  subtitle?: string; // Optional: custom subtitle
}

export default function GlobalOffersSection({ 
  title = 'Live Betting Marketplace', 
  showMatchLink = true,
  fixtureId,
  subtitle
}: GlobalOffersSectionProps) {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [offers, setOffers] = useState<GlobalOffer[]>([]);
  const [initialLoading, setInitialLoading] = useState(true); // Only for first load
  const [refreshing, setRefreshing] = useState(false); // For background refreshes
  const [loadingMore, setLoadingMore] = useState(false); // For infinite scroll loading
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedOffer, setSelectedOffer] = useState<any | null>(null);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [totalOffers, setTotalOffers] = useState(0);
  const [hasMore, setHasMore] = useState(true); // For infinite scroll
  const [userBalance, setUserBalance] = useState(0);
  const itemsPerPage = 15; // 15 offers per fetch as requested
  const socketRef = useRef<Socket | null>(null);
  const lastSocketUpdateRef = useRef<number>(0); // Track last socket update time
  const refreshIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null); // Sentinel element for infinite scroll
  const offersLengthRef = useRef<number>(0); // ✅ FIX BUG 2: Track offers length for infinite scroll offset

  // Fetch user balance
  const fetchBalance = async () => {
    try {
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setUserBalance(data.data.balance);
      }
    } catch (err) {
      console.error('[GlobalOffers] Balance fetch error:', err);
    }
  };

  // Fetch balance on mount and when user changes
  useEffect(() => {
    if (isAuthenticated) {
      fetchBalance();
    }
  }, [isAuthenticated]);

  // Fetch offers with pagination support for infinite scroll
  // ✅ FIX BUG 2: Added offsetOverride parameter to avoid offers.length in dependency array
  const fetchGlobalOffers = useCallback(async (isInitial = false, forceRefresh = false, loadMore = false, offsetOverride?: number) => {
    try {
      // ✅ CRITICAL: Don't refresh if socket update happened recently (unless forced)
      const timeSinceLastSocketUpdate = Date.now() - lastSocketUpdateRef.current;
      if (!isInitial && !forceRefresh && !loadMore && timeSinceLastSocketUpdate < 10000) {
        return; // Don't fetch if socket just updated
      }
      
      // Set appropriate loading state
      if (isInitial) {
        setInitialLoading(true);
        setOffers([]); // Clear offers on initial load
        setHasMore(true);
      } else if (loadMore) {
        setLoadingMore(true);
      } else {
        setRefreshing(true); // Silent background refresh
      }
      
      // ✅ FIX BUG 2: Use offsetOverride if provided, otherwise calculate from loadMore flag
      const currentOffset = loadMore ? (offsetOverride ?? 0) : 0;
      
      const response: any = await offersApi.getGlobalOffers({ 
        limit: itemsPerPage, // 15 offers per fetch
        offset: currentOffset,
        excludeUserId: user?.id,
        fixtureId: fixtureId // Pass fixtureId for match-specific filtering
      });
      
      if (response.success) {
        let newOffers = response.data || [];
        const pagination = response.pagination || {};
        
        // ✅ CRITICAL: Filter out own offers (double check even if API should exclude)
        if (user?.id) {
          newOffers = newOffers.filter((o: GlobalOffer) => o.userId !== user.id);
        }
        
        // ✅ FIX BUG 1: Client-side fixtureId filtering as safety net
        // This ensures match pages only show offers for that specific match
        // even if backend doesn't filter correctly
        if (fixtureId) {
          newOffers = newOffers.filter((o: GlobalOffer) => o.fixtureId === fixtureId);
        }
        
        // ✅ BEST ALGORITHM: Fisher-Yates Shuffle for truly random order (only on initial load)
        // ✅ FIX BUG 3: Only shuffle on home page (!fixtureId), not on match-specific pages
        if (!fixtureId && (isInitial || forceRefresh)) {
          const shuffleArray = (array: any[]) => {
            const shuffled = [...array];
            for (let i = shuffled.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
            }
            return shuffled;
          };
          
          // Prioritize live matches but randomize within each category
          const liveOffers = shuffleArray(newOffers.filter((o: GlobalOffer) => o.isLive));
          const upcomingOffers = shuffleArray(newOffers.filter((o: GlobalOffer) => !o.isLive));
          newOffers = [...liveOffers, ...upcomingOffers];
        }
        
        // Update state based on whether this is initial load or load more
        if (loadMore) {
          setOffers(prev => {
            const updated = [...prev, ...newOffers];
            offersLengthRef.current = updated.length; // ✅ FIX BUG 2: Keep ref in sync
            return updated;
          });
        } else {
          setOffers(newOffers);
          offersLengthRef.current = newOffers.length; // ✅ FIX BUG 2: Keep ref in sync
        }
        
        setTotalOffers(pagination.total || newOffers.length);
        setHasMore(pagination.hasMore ?? newOffers.length >= itemsPerPage);
      }
    } catch (err) {
      console.error('[GlobalOffers] Fetch error:', err);
    } finally {
      setInitialLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  // ✅ FIX BUG 2: Removed offers.length from dependency array to prevent feedback loop
  }, [user?.id, fixtureId]);

  // ✅ IntersectionObserver for infinite scroll
  useEffect(() => {
    const loadMoreElement = loadMoreRef.current;
    if (!loadMoreElement) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting && hasMore && !loadingMore && !initialLoading) {
          // ✅ FIX BUG 2: Pass current offset from ref to avoid stale closure
          fetchGlobalOffers(false, false, true, offersLengthRef.current);
        }
      },
      {
        root: scrollContainerRef.current,
        rootMargin: '100px', // Start loading before reaching the end
        threshold: 0.1
      }
    );
    
    observer.observe(loadMoreElement);
    
    return () => {
      observer.disconnect();
    };
  }, [hasMore, loadingMore, initialLoading, fetchGlobalOffers]);

  useEffect(() => {
    // ✅ FIX RACE CONDITION: Fetch offers when fixtureId changes
    // This ensures we re-fetch with the correct fixtureId when it becomes available
    fetchGlobalOffers(true); // Initial load with spinner
    
    // ✅ DISABLED AUTO-REFRESH - Socket handles all updates in real-time
    // Auto-refresh causes issues where it replaces socket-updated data with stale data
    // If needed in future, can add manual refresh button instead
    
    // refreshIntervalRef.current = setInterval(() => {
    //   // console.log('[GlobalOffers] ⏰ Auto-refresh triggered');
    //   fetchGlobalOffers(false);
    // }, 20000);
    
    // ✅ Socket.io for real-time updates
    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;
    
    // Track connection status
    socket.on('connect', () => {
      // console.log('[GlobalOffers] ✅ Socket connected');
      setSocketConnected(true);
    });
    
    socket.on('disconnect', () => {
      // console.log('[GlobalOffers] ❌ Socket disconnected');
      setSocketConnected(false);
    });
    
    // Join user room for balance updates
    if (user?.id) {
      socket.emit('join_user_room', user.id);
    }
    
    // ✅ Join global matches feed for all offer updates
    socket.emit('join', { matchId: 'all_matches' });
    // console.log('[GlobalOffers] 📡 Joined global matches feed');
    
    // Listen for balance updates
    socket.on('balance_updated', (data: any) => {
      setUserBalance(data.balance);
    });
    
    // ✅ IMPROVED: Listen for new global offers (from match room)
    const onGlobalOfferNew = (payload: any) => {
      // console.log('[GlobalOffers] 🆕 Received global_offer:new', payload);
      
      // ✅ CRITICAL: Skip offers from current user
      if (payload.userId === user?.id) {
        // console.log('[GlobalOffers] ⏭️  Skipping own offer (userId match)', {
        //   payloadUserId: payload.userId?.substring(0, 8) + '...',
        //   currentUserId: user?.id?.substring(0, 8) + '...'
        // });
        return;
      }
      
      // ✅ FIX BUG 1: Filter by fixtureId when on match-specific page
      if (fixtureId && payload.fixtureId !== fixtureId) {
        // console.log('[GlobalOffers] ⏭️  Skipping offer from different match');
        return;
      }
      
      // Update last socket update time
      lastSocketUpdateRef.current = Date.now();
      
      // Add new offer to the list
      const newOffer: GlobalOffer = {
        offerId: payload.offerId,
        publicId: payload.publicId,
        fixtureId: payload.fixtureId,
        innings: payload.innings,
        optionKey: payload.optionKey,
        side: payload.side,
        expectedValue: payload.expectedValue,
        amountOpen: payload.amountOpen,
        amountTotal: payload.amountTotal,
        userId: payload.userId,
        oddsType: payload.oddsType,
        takeProfit: payload.takeProfit,
        expectedReturn: payload.expectedReturn,
        createdAt: payload.createdAt,
        localteamName: payload.localteamName,
        visitorteamName: payload.visitorteamName,
        matchName: payload.matchName,
        isLive: payload.isLive || false,
        matchType: payload.matchType,
        leagueName: payload.leagueName,
      };
      
      // console.log('[GlobalOffers] ➕ Adding new offer to list', {
      //   offerId: newOffer.offerId,
      //   optionKey: newOffer.optionKey,
      //   amountOpen: newOffer.amountOpen,
      //   userId: newOffer.userId?.substring(0, 8) + '...'
      // });
      
      // Add new offer to the beginning of the list
      setOffers(prev => [newOffer, ...prev]);
      setTotalOffers(prev => prev + 1);
      
      // Mark socket update time
      lastSocketUpdateRef.current = Date.now();
    };
    
    // ✅ NEW: Listen for global offer updates
    const onGlobalOfferUpdate = (payload: any) => {
      // console.log('[GlobalOffers] 🔄 Received global_offer:update', payload);
      
      // ✅ CRITICAL: Skip if this is own offer
      if (payload.userId === user?.id) {
        // console.log('[GlobalOffers] ⏭️  Skipping global update for own offer');
        return;
      }
      
      // ✅ FIX: Removed fixtureId guard from onGlobalOfferUpdate
      // This handler only operates on existing offers in prevOffers via map/filter
      // If the offer isn't in the list, it won't be affected
      
      // Same logic as offer:update
      lastSocketUpdateRef.current = Date.now();
      
      setOffers((prevOffers) => {
        const updated = prevOffers.map(offer =>
          offer.offerId === payload.offerId
            ? { 
                ...offer, 
                amountOpen: payload.amountOpen,
                amountTotal: payload.amountTotal || offer.amountTotal,
                status: payload.status || (payload.amountOpen > 0 ? 'open' : 'closed')
              }
            : offer
        );
        
        const filtered = updated.filter(o => o.amountOpen > 0);
        // Update total count based on filtered results
        if (filtered.length !== prevOffers.length) {
          setTotalOffers(prev => Math.max(0, prev - (prevOffers.length - filtered.length)));
        }
        return filtered;
      });
    };
    
    // Listen for offer updates (partial accepts, cancellations, etc.)
    const onOfferUpdate = (payload: any) => {
      // console.log('[GlobalOffers] 🔔 Received offer:update', payload);
      // console.log('[GlobalOffers] 🔍 Payload details:', {
      //   offerId: payload.offerId,
      //   amountOpen: payload.amountOpen,
      //   amountTotal: payload.amountTotal,
      //   status: payload.status,
      //   userId: payload.userId,
      //   payloadType: typeof payload.amountOpen
      // });
      
      // ✅ CRITICAL: Skip if this is own offer
      if (payload.userId === user?.id) {
        // console.log('[GlobalOffers] ⏭️  Skipping update for own offer');
        return;
      }
      
      // ✅ FIX: Removed fixtureId guard from onOfferUpdate
      // This handler only operates on existing offers in prevOffers via map/filter
      // If the offer isn't in the list, it won't be affected
      // The fixtureId guard was causing fully accepted offers to NOT be removed
      // because payload.fixtureId might be missing or a different type
      
      // ✅ Mark socket update time to pause auto-refresh
      lastSocketUpdateRef.current = Date.now();
      // console.log('[GlobalOffers] 🕐 Marked socket update time - will pause refresh for 10s');
      
      // Update the specific offer in displayed list
      setOffers((prevOffers) => {
        const updated = prevOffers.map(offer => {
          if (offer.offerId === payload.offerId) {
            return { 
              ...offer, 
              amountOpen: payload.amountOpen,
              amountTotal: payload.amountTotal || offer.amountTotal,
              status: payload.status || (payload.amountOpen > 0 ? 'open' : 'closed')
            };
          }
          return offer;
        });
        
        // ✅ Remove only if fully filled (amountOpen <= 0)
        const filtered = updated.filter(o => o.amountOpen > 0);
        
        // Update total count based on filtered results
        if (filtered.length !== prevOffers.length) {
          setTotalOffers(prev => Math.max(0, prev - (prevOffers.length - filtered.length)));
        }
        
        return filtered;
      });
    };
    
    const onOfferCancelled = (payload: any) => {
      // ✅ FIX: Removed fixtureId guard from onOfferCancelled
      // This handler only removes offers from prevOffers via filter
      // If the offer isn't in the list, it won't be affected
      // The fixtureId guard was causing cancelled offers to NOT be removed
      // because payload.fixtureId might be missing or a different type
      
      // Remove cancelled offer and update total count
      setOffers(prev => {
        const filtered = prev.filter(o => o.offerId !== payload.offerId);
        if (filtered.length !== prev.length) {
          setTotalOffers(prevTotal => Math.max(0, prevTotal - 1));
        }
        return filtered;
      });
    };
    
    // Listen to global offer updates
    socket.on('offer:update', onOfferUpdate);
    socket.on('offer:cancelled', onOfferCancelled);
    
    // ✅ NEW: Listen to global broadcasts from match rooms
    socket.on('global_offer:new', onGlobalOfferNew);
    socket.on('global_offer:update', onGlobalOfferUpdate);
    
    // console.log('[GlobalOffers] 📡 Registered socket listeners:', [
    //   'balance_updated',
    //   'offer:update',
    //   'offer:cancelled',
    //   'global_offer:new',  
    //   'global_offer:update'
    // ]);
    
    const cleanupInterval = refreshIntervalRef.current;
    
    return () => {
      if (cleanupInterval) {
        clearInterval(cleanupInterval);
      }
      socket.off('balance_updated');
      socket.off('offer:update', onOfferUpdate);
      socket.off('offer:cancelled', onOfferCancelled);
      socket.off('global_offer:new', onGlobalOfferNew);
      socket.off('global_offer:update', onGlobalOfferUpdate);
      socket.disconnect();
    };
  }, [fetchGlobalOffers, user?.id, fixtureId]);

  // ✅ IMPROVED: Join both option rooms AND match rooms for global updates
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    
    // Wait for socket to connect before joining rooms
    const joinRooms = () => {
      if (offers.length === 0) return;
      
      // console.log('[GlobalOffers] 🔌 Joining rooms for', offers.length, 'offers');
      
      // Get unique fixture IDs
      const uniqueFixtureIds = Array.from(new Set(offers.map(o => o.fixtureId)));
      
      // ✅ Join match rooms for global offer updates
      uniqueFixtureIds.forEach(fixtureId => {
        socket.emit('join', { matchId: fixtureId });
        // console.log('[GlobalOffers] 🏏 Joined match room:', fixtureId);
      });
      
      // Also join specific option rooms
      offers.forEach(offer => {
        socket.emit('join_option_room', {
          fixtureId: offer.fixtureId,
          innings: offer.innings,
          optionKey: offer.optionKey
        });
      });
      
      // console.log('[GlobalOffers] ✅ Joined', uniqueFixtureIds.length, 'match rooms and', offers.length, 'option rooms');
    };
    
    // Join immediately if already connected
    if (socket.connected) {
      joinRooms();
    } else {
      // Wait for connection
      socket.on('connect', joinRooms);
    }
    
    // Cleanup: Leave rooms when component unmounts or offers change
    return () => {
      if (offers.length > 0) {
        const uniqueFixtureIds = Array.from(new Set(offers.map(o => o.fixtureId)));
        
        // Leave match rooms
        uniqueFixtureIds.forEach(fixtureId => {
          socket.emit('leave', { matchId: fixtureId });
        });
        
        // Leave option rooms
        offers.forEach(offer => {
          socket.emit('leave_option_room', {
            fixtureId: offer.fixtureId,
            innings: offer.innings,
            optionKey: offer.optionKey
          });
        });
      }
      socket.off('connect', joinRooms);
    };
  }, [offers]); // Run when offers change

  const copyOfferId = async (publicId: string) => {
    try {
      await navigator.clipboard.writeText(publicId);
      setCopiedId(publicId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getOppositeSide = (side: string): string => {
    if (side === 'OVER') return 'UNDER';
    if (side === 'UNDER') return 'OVER';
    if (side === 'LOCALTEAM') return 'VISITORTEAM';
    if (side === 'VISITORTEAM') return 'LOCALTEAM';
    return side;
  };

  const getOppositeOddsType = (oddsType: string): string => {
    return oddsType === 'positive' ? 'negative' : 'positive';
  };

  const getTeamName = (side: string, offer: GlobalOffer): string => {
    if (side === 'LOCALTEAM') {
      return offer.localteamName || 'Home Team';
    } else if (side === 'VISITORTEAM') {
      return offer.visitorteamName || 'Away Team';
    }
    return side;
  };

  const isMatchWinner = (optionKey: string): boolean => {
    return optionKey === 'MATCH_WINNER';
  };

  const generateMatchSlug = (offer: GlobalOffer): string => {
    const localTeam = offer.localteamName?.toLowerCase().replace(/\s+/g, '-') || 'team1';
    const visitorTeam = offer.visitorteamName?.toLowerCase().replace(/\s+/g, '-') || 'team2';
    const format = offer.matchType?.toLowerCase() || 't20';
    const league = offer.leagueName?.toLowerCase().replace(/\s+/g, '-').replace(/\d+/g, '').replace(/^-+|-+$/g, '') || 'league';
    return `${localTeam}-vs-${visitorTeam}-${format}-${league}-${offer.fixtureId}`;
  };

  const handleOfferClick = (offer: GlobalOffer) => {
    if (!isAuthenticated) {
      toast.error('Please login to accept offers');
      router.push('/login');
      return;
    }

    // console.log('[GlobalOffers] 🖱️ User clicked offer:', {
    //   offerId: offer.offerId,
    //   publicId: offer.publicId,
    //   amountOpen: offer.amountOpen,
    //   amountTotal: offer.amountTotal
    // });

    // Calculate taker's stake and expected return
    const makerStakeRemaining = offer.amountOpen;
    const originalMakerStake = offer.amountTotal;
    const originalExpectedReturn = offer.expectedReturn || (originalMakerStake * 2);
    
    const proportionalExpectedReturn = originalMakerStake > 0
      ? (makerStakeRemaining / originalMakerStake) * originalExpectedReturn
      : makerStakeRemaining * 2;
    
    // ✅ FIX: Round to 2 decimal places to avoid floating-point precision errors
    const takerStake = Math.round((proportionalExpectedReturn - makerStakeRemaining) * 100) / 100;
    const counterExpectedReturn = Math.round(proportionalExpectedReturn * 100) / 100;

    // console.log('[GlobalOffers] 💰 Calculations:', {
    //   makerStakeRemaining,
    //   originalMakerStake,
    //   takerStake,
    //   counterExpectedReturn
    // });

    // Set selected offer with calculated values
    setSelectedOffer({
      ...offer,
      takerStake,
      counterExpectedReturn,
    });
    setAcceptModalOpen(true);
  };

  const handleAcceptConfirm = async (amountToAccept: number) => {
    if (!selectedOffer) return;

    try {
      setAccepting(true);
      
      const result: any = await offersApi.accept({
        offerId: selectedOffer.offerId,
        amountToAccept,
      });

      if (result.success) {
        toast.success('Bet Accepted Successfully! 🎉', {
          description: `✅ You've accepted the bet!\n💰 Stake: ${amountToAccept.toFixed(2)} coins`,
          duration: 5000,
          style: {
            background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
            border: '2px solid #10b981',
            color: '#ffffff',
            boxShadow: '0 10px 40px rgba(16, 185, 129, 0.4)',
          },
          className: 'font-semibold',
        });
        
        // Close modal
        setAcceptModalOpen(false);
        setSelectedOffer(null);
        
        // ✅ Don't refresh offers immediately - let socket handle it
        // This prevents race condition where refresh removes the updated offer
        // await fetchGlobalOffers(false); // Commented out - socket will update
        
        // Only refresh balance
        await fetchBalance();
        
        // console.log('[GlobalOffers] 🎉 Accept successful, waiting for socket update...');
      } else {
        throw new Error(result.message || 'Failed to accept offer');
      }
    } catch (err: any) {
      toast.error('Failed to Accept Offer', {
        description: `❌ ${err?.message || 'Could not accept the offer.'}\n🔄 Please try again.`,
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
    } finally {
      setAccepting(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="w-full bg-gray-900 py-12">
        <div className="container">
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#00d084]" />
          </div>
        </div>
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="w-full bg-gray-900 py-12">
        <div className="container">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div className="flex-1 flex items-start gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // console.log('[GlobalOffers] 🔄 Left refresh button clicked (empty state)');
                  fetchGlobalOffers(false, true); // forceRefresh = true
                }}
                disabled={refreshing}
                className="border-gray-600 text-gray-300 hover:bg-gray-700 disabled:opacity-50 flex-shrink-0 mt-1"
                title="Refresh offers"
              >
                <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </Button>
              
              <div className="flex-1">
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-100 mb-2 flex items-center gap-3 flex-wrap">
                  {title}
                  {refreshing && (
                    <Loader2 className="w-5 h-5 animate-spin text-[#00d084]" />
                  )}
                  <span className={`text-xs font-normal flex items-center gap-1 ${socketConnected ? 'text-green-400' : 'text-red-400'}`}>
                    <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-400' : 'bg-red-400'}`}></span>
                    {socketConnected ? 'Live' : 'Reconnecting...'}
                  </span>
                </h2>
                  <p className="text-gray-400 text-sm sm:text-base">
                    {subtitle || 'Accept offers from matches happening now and upcoming'}
                  </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-shrink-0">
              <Badge className="bg-gray-600 text-white px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-semibold whitespace-nowrap">
                0 Offers
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  // console.log('[GlobalOffers] 🔄 Right refresh button clicked (empty state)');
                  fetchGlobalOffers(false, true); // forceRefresh = true
                }}
                disabled={refreshing}
                className="border-gray-600 text-gray-300 hover:bg-gray-700 disabled:opacity-50 whitespace-nowrap"
                title="Refresh offers"
              >
                <svg className={`w-4 h-4 sm:mr-2 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                <span className="hidden sm:inline">Refresh</span>
              </Button>
            </div>
          </div>
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="py-12 text-center">
              <TrendingUp className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 text-lg">No active offers available</p>
              <p className="text-gray-500 text-sm mt-2">
                Check back soon or create your own bet offer!
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-900 py-12">
      <div className="container">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div className="flex-1 flex items-start gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // console.log('[GlobalOffers] 🔄 Left refresh button clicked');
                fetchGlobalOffers(false, true); // forceRefresh = true
              }}
              disabled={refreshing}
              className="border-gray-600 text-gray-300 hover:bg-gray-700 disabled:opacity-50 flex-shrink-0 mt-1"
              title="Refresh offers"
            >
              <svg className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </Button>
            
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-100 mb-2 flex items-center gap-3 flex-wrap">
                {title}
                {refreshing && (
                  <Loader2 className="w-5 h-5 animate-spin text-[#00d084]" />
                )}
                <span className={`text-xs font-normal flex items-center gap-1 ${socketConnected ? 'text-green-400' : 'text-red-400'}`}>
                  <span className={`w-2 h-2 rounded-full ${socketConnected ? 'bg-green-400' : 'bg-red-400'}`}></span>
                  {socketConnected ? 'Live' : 'Reconnecting...'}
                </span>
              </h2>
              <p className="text-gray-400 text-sm sm:text-base">
                {subtitle || 'Accept offers from matches happening now and upcoming'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 flex-shrink-0">
            <Badge className="bg-[#00d084] text-white px-3 sm:px-4 py-1.5 sm:py-2 text-sm sm:text-base font-semibold whitespace-nowrap">
              {totalOffers} {totalOffers === 1 ? 'Offer' : 'Offers'}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // console.log('[GlobalOffers] 🔄 Manual refresh button clicked');
                fetchGlobalOffers(false, true); // forceRefresh = true
              }}
              disabled={refreshing}
              className="border-gray-600 text-gray-300 hover:bg-gray-700 disabled:opacity-50 whitespace-nowrap"
              title="Refresh offers"
            >
              <svg className={`w-4 h-4 sm:mr-2 ${refreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        {/* Scrollable container with fixed height for infinite scroll */}
        <div 
          ref={scrollContainerRef}
          className="max-h-[600px] sm:max-h-[700px] lg:max-h-[800px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800 rounded-lg pr-2"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
            {offers.map((offer) => {
            const displaySide = getOppositeSide(offer.side);
            const displayOddsType = offer.oddsType ? getOppositeOddsType(offer.oddsType) : undefined;
            
            // Calculate taker's stake
            const makerStakeRemaining = offer.amountOpen;
            const originalMakerStake = offer.amountTotal;
            const originalExpectedReturn = offer.expectedReturn || (originalMakerStake * 2);
            
            const proportionalExpectedReturn = originalMakerStake > 0
              ? (makerStakeRemaining / originalMakerStake) * originalExpectedReturn
              : makerStakeRemaining * 2;
            
            // ✅ FIX: Round to 2 decimal places to avoid floating-point precision errors
            const takerStake = Math.round((proportionalExpectedReturn - makerStakeRemaining) * 100) / 100;
            const counterExpectedReturn = Math.round(proportionalExpectedReturn * 100) / 100;
            
            const displayExpectedValue = typeof offer.expectedValue === 'number' 
              ? (offer.expectedValue - 0.5).toFixed(1)
              : null;

            const timeAgo = offer.createdAt ? getRelativeTime(offer.createdAt) : '';

            return (
              <Card 
                key={offer.offerId} 
                className={`bg-gray-800 border-gray-700 hover:border-[#00d084] transition-all duration-300 h-full flex flex-col ${
                  offer.isLive ? 'ring-1 ring-red-500/30' : ''
                }`}
              >
                <CardHeader className="pb-3 flex-shrink-0">
                  <div className="flex items-center justify-between mb-3">
                    {offer.isLive && (
                      <Badge className="bg-red-600 text-white animate-pulse">
                        <div className="w-2 h-2 bg-white rounded-full mr-1"></div>
                        LIVE
                      </Badge>
                    )}
                    {!offer.isLive && (
                      <Badge variant="outline" className="border-gray-600 text-gray-400">
                        Upcoming
                      </Badge>
                    )}
                    <Badge className="bg-blue-500 text-white">
                      {offer.innings === 1 ? '1st Inn' : '2nd Inn'}
                    </Badge>
                  </div>

                  {/* Match Info - Fixed */}
                  {showMatchLink ? (
                    <button
                      onClick={() => router.push(`/${generateMatchSlug(offer)}`)}
                      className="text-left hover:underline w-full mb-2"
                    >
                      <CardTitle className="text-sm text-[#00d084] hover:text-[#00f094] transition-colors font-semibold">
                        {offer.localteamName || 'Team 1'} vs {offer.visitorteamName || 'Team 2'}
                      </CardTitle>
                      <p className="text-xs text-gray-500 mt-1">
                        {offer.matchType} • {offer.leagueName}
                      </p>
                    </button>
                  ) : (
                    <>
                      <CardTitle className="text-sm text-gray-100 mb-2 font-semibold">
                        {offer.localteamName || 'Team 1'} vs {offer.visitorteamName || 'Team 2'}
                      </CardTitle>
                      <p className="text-xs text-gray-500">
                        {offer.matchType} • {offer.leagueName}
                      </p>
                    </>
                  )}

                  {/* Option Name */}
                  <p className="text-sm font-semibold text-gray-300 border-b border-gray-700 pb-2">
                    {generateOptionLabel(offer.optionKey, offer.matchType)}
                  </p>
                </CardHeader>

                <CardContent className="flex-1 flex flex-col">
                  <div className="space-y-3 flex-1 flex flex-col">
                    {/* Betting Details Grid - Same as OptionOffersPanel */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-gray-400 text-xs">Offer ID</p>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-200 text-xs">{offer.publicId}</p>
                          <button
                            onClick={() => copyOfferId(offer.publicId)}
                            className="text-gray-400 hover:text-[#00d084] transition-colors"
                            title="Copy Offer ID"
                          >
                            {copiedId === offer.publicId ? (
                              <Check className="w-3 h-3 text-green-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </div>

                      {!isMatchWinner(offer.optionKey) && (
                        <div>
                          <p className="text-gray-400 text-xs">Selected</p>
                          <p className="font-semibold text-gray-200">{displaySide}</p>
                        </div>
                      )}

                      <div>
                        <p className="text-gray-400 text-xs">Stake Amount</p>
                        <p className="font-semibold text-gray-200">{takerStake.toFixed(2)} coins</p>
                      </div>

                      {offer.takeProfit !== undefined && (
                        <div>
                          <p className="text-gray-400 text-xs">Betting Odds</p>
                          <p className="font-semibold text-[#00d084]">
                            {displayOddsType === 'positive' ? '+' : '-'}{offer.takeProfit.toFixed(2)}%
                          </p>
                        </div>
                      )}

                      {isMatchWinner(offer.optionKey) ? (
                        <div>
                          <p className="text-gray-400 text-xs">Selected Team</p>
                          <p className="font-semibold text-[#00d084]">{getTeamName(displaySide, offer)}</p>
                        </div>
                      ) : displayExpectedValue && (
                        <div>
                          <p className="text-gray-400 text-xs">Expected Runs</p>
                          <p className="font-semibold text-gray-200">{displayExpectedValue} {displaySide}</p>
                        </div>
                      )}

                      {counterExpectedReturn !== undefined && (
                        <div>
                          <p className="text-gray-400 text-xs">Expected Return</p>
                          <p className="font-semibold text-green-400">{counterExpectedReturn.toFixed(2)} coins</p>
                        </div>
                      )}

                      {timeAgo && (
                        <div>
                          <p className="text-gray-400 text-xs">Created</p>
                          <p className="font-semibold text-gray-300 text-xs">{timeAgo}</p>
                        </div>
                      )}
                    </div>

                    {/* Accept Button - Same as OptionOffersPanel - Pushed to bottom */}
                    <Button
                      size="sm"
                      onClick={() => handleOfferClick(offer)}
                      disabled={!isAuthenticated}
                      className="w-full bg-[#00d084] hover:bg-[#00b874] text-white font-semibold mt-auto"
                    >
                      {!isAuthenticated ? 'Login to Accept' : 'Accept Offer'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
          </div>
          
          {/* Infinite scroll sentinel element */}
          <div 
            ref={loadMoreRef}
            className="flex items-center justify-center py-6"
          >
            {loadingMore && (
              <div className="flex items-center gap-2 text-gray-400">
                <Loader2 className="w-5 h-5 animate-spin text-[#00d084]" />
                <span className="text-sm">Loading more offers...</span>
              </div>
            )}
            {!hasMore && offers.length > 0 && (
              <p className="text-gray-500 text-sm">No more offers to load</p>
            )}
          </div>
        </div>
        
        {/* Offers count info */}
        <div className="flex items-center justify-center mt-4 text-sm text-gray-400">
          Showing {offers.length} of {totalOffers} offers
        </div>
      </div>

      {/* Accept Offer Modal - Same as BettingOptionsSection */}
      {selectedOffer && user && (
        <AcceptOfferModal
          isOpen={acceptModalOpen}
          onClose={() => {
            setAcceptModalOpen(false);
            setSelectedOffer(null);
          }}
          onConfirm={handleAcceptConfirm}
          offer={selectedOffer}
          userBalance={userBalance}
          loading={accepting}
        />
      )}
    </div>
  );
}
