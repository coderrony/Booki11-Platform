'use client';

import React, { useEffect, useState, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { offersApi } from '@/lib/apis/offersApi';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useRouter } from 'next/navigation';
import { Loader2, Copy, Check, Trash2, AlertTriangle, Clock, Filter } from 'lucide-react';
import { getRelativeTime } from '@/lib/bettingCalculations';
import { io, Socket } from 'socket.io-client';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CreatedOffer {
  id: string;
  publicId: string;
  fixtureId: number;
  innings: number;
  optionKey: string;
  side: string;
  expectedValue?: number;
  amountTotal: number;
  amountOpen: number;
  amountMatched?: number; // Total matched maker stake
  matchedLegsCount?: number; // Number of acceptances
  matchedExpectedReturn?: number; // Expected return from matched portion
  status: string;
  oddsType?: string;
  takeProfit?: number;
  expectedReturn?: number;
  createdAt: string;
  type: 'created';
  // Match details
  matchName?: string;
  localteamName?: string;
  visitorteamName?: string;
}

interface AcceptedOffer {
  id: string;
  offerId: string;
  publicId?: string;
  fixtureId: number;
  innings: number;
  optionKey: string;
  side: string;
  expectedValue?: number;
  amount: number;
  status: string;
  createdAt: string;
  role: 'taker' | 'maker';
  type: 'accepted';
  termsSnapshot?: string;
  oddsType?: string;
  takeProfit?: number;
  expectedReturn?: number;
  // Match details
  matchName?: string;
  localteamName?: string;
  visitorteamName?: string;
}

const MyBetsPage: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [createdOffers, setCreatedOffers] = useState<CreatedOffer[]>([]);
  const [acceptedOffers, setAcceptedOffers] = useState<AcceptedOffer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [offerToCancel, setOfferToCancel] = useState<CreatedOffer | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [timeRange, setTimeRange] = useState<'24h' | '48h' | '7d' | '30d'>('24h');
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    const fetchMyOffers = async () => {
      try {
        setLoading(true);
        const response: any = await offersApi.getMyOffers({ timeRange });
        
        if (response.success) {
          setCreatedOffers(response.data.created || []);
          
          // Merge accepted offers by offerId
          const accepted = response.data.accepted || [];
          const mergedAccepted = accepted.reduce((acc: AcceptedOffer[], current: AcceptedOffer) => {
            const existingIndex = acc.findIndex(bet => bet.offerId === current.offerId);
            
            if (existingIndex !== -1) {
              // Merge with existing
              acc[existingIndex] = {
                ...acc[existingIndex],
                amount: acc[existingIndex].amount + current.amount,
                expectedReturn: (acc[existingIndex].expectedReturn || 0) + (current.expectedReturn || 0),
                // Keep the latest createdAt
                createdAt: current.createdAt > acc[existingIndex].createdAt ? current.createdAt : acc[existingIndex].createdAt,
              };
            } else {
              // Add new
              acc.push(current);
            }
            
            return acc;
          }, []);
          
          setAcceptedOffers(mergedAccepted);
        } else {
          setError(response.message || 'Failed to load offers');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load your bets');
      } finally {
        setLoading(false);
      }
    };

    fetchMyOffers();

    // Setup Socket.IO for real-time updates
    const socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    socketRef.current = socket;

    // Join user's personal room for targeted updates
    if (user?.id) {
      socket.emit('join_user_room', { userId: user.id });
    }

    // Listen for offer updates
    socket.on('offer:update', (payload: any) => {
      // console.log('📡 [MyBets] Received offer:update', payload);
      
      // Update created offers - DON'T remove fully matched offers
      setCreatedOffers((prev) => {
        const updated = prev.map(offer => {
          if (offer.id === payload.offerId) {
            // ✅ CRITICAL: Use backend status if provided, otherwise calculate
            const newStatus = payload.status || 
              (payload.amountOpen <= 0 ? 'closed' : 
                (payload.amountOpen < offer.amountTotal ? 'partially_filled' : 'open'));
            
            const newAmountOpen = typeof payload.amountOpen === 'number' 
              ? payload.amountOpen 
              : offer.amountOpen;
            
            // console.log('[MyBets] Updating offer:', {
            //   offerId: offer.id,
            //   oldStatus: offer.status,
            //   newStatus,
            //   oldAmountOpen: offer.amountOpen,
            //   newAmountOpen,
            //   matchedAmount: payload.amountMatched,
            //   canCancel: (newStatus === 'open' || newStatus === 'partially_filled') && newAmountOpen > 0.01
            // });
            
            return { 
              ...offer, 
              amountOpen: newAmountOpen,
              status: newStatus,
              // Update matched info if provided
              amountMatched: payload.amountMatched !== undefined ? payload.amountMatched : offer.amountMatched,
              matchedLegsCount: payload.matchedLegsCount !== undefined ? payload.matchedLegsCount : offer.matchedLegsCount,
              matchedExpectedReturn: payload.matchedExpectedReturn !== undefined ? payload.matchedExpectedReturn : offer.matchedExpectedReturn,
            };
          }
          return offer;
        });
        
        // console.log('[MyBets] Updated created offers:', {
        //   total: updated.length,
        //   open: updated.filter(o => o.status === 'open').length,
        //   partiallyFilled: updated.filter(o => o.status === 'partially_filled').length,
        //   closed: updated.filter(o => o.status === 'closed').length
        // });
        
        return updated;
      });
    });

    // Listen for new accepted bets (when user accepts an offer)
    socket.on('bet:accepted', (payload: any) => {
      // console.log('📡 Received bet:accepted', payload);
      
      // Merge with existing or add new
      setAcceptedOffers((prev) => {
        const existingIndex = prev.findIndex(bet => bet.offerId === payload.offerId);
        
        if (existingIndex !== -1) {
          // Merge with existing
          const updated = [...prev];
          updated[existingIndex] = {
            ...updated[existingIndex],
            amount: updated[existingIndex].amount + payload.amount,
            expectedReturn: (updated[existingIndex].expectedReturn || 0) + (payload.expectedReturn || 0),
            createdAt: payload.createdAt > updated[existingIndex].createdAt ? payload.createdAt : updated[existingIndex].createdAt,
          };
          return updated;
        } else {
          // Add new
          return [payload, ...prev];
        }
      });
    });

    // Listen for offer cancellations
    socket.on('offer:cancelled', (payload: any) => {
      // console.log('📡 Received offer:cancelled', payload);
      setCreatedOffers((prev) => prev.filter(offer => offer.id !== payload.offerId));
    });

    // Cleanup on unmount
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, router, timeRange]);

  const copyOfferId = async (publicId: string) => {
    try {
      await navigator.clipboard.writeText(publicId);
      setCopiedId(publicId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleCancelOffer = async () => {
    if (!offerToCancel) return;
    
    try {
      setCancelling(true);
      const result: any = await offersApi.cancel({ offerId: offerToCancel.id });
      
      if (result.success) {
        toast.success('Offer Cancelled Successfully! 🚫', {
          description: `✅ Your offer has been cancelled.\n💰 ${offerToCancel.amountOpen.toFixed(2)} coins refunded to your balance.`,
          duration: 6000,
          style: {
            background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
            border: '2px solid #10b981',
            color: '#ffffff',
            boxShadow: '0 10px 40px rgba(16, 185, 129, 0.4)',
          },
          className: 'font-semibold',
        });
        
        // Refresh the list
        const response: any = await offersApi.getMyOffers({ timeRange });
        if (response.success) {
          setCreatedOffers(response.data.created || []);
          setAcceptedOffers(response.data.accepted || []);
        }
        
        setCancelDialogOpen(false);
        setOfferToCancel(null);
      } else {
        throw new Error(result.message || 'Failed to cancel offer');
      }
    } catch (err: any) {
      toast.error('Failed to Cancel Offer', {
        description: `❌ ${err.message || 'Could not cancel your offer.'}\n🔄 Please try again or refresh the page.`,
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
      setCancelling(false);
    }
  };

  const getStatusBadge = (status: string, amountMatched?: number) => {
    const statusConfig: Record<string, { color: string; label: string; glow?: string; pulse?: boolean }> = {
      open: { color: 'bg-green-500', label: '✅ OPEN', pulse: true },
      partially_filled: { color: 'bg-yellow-500', label: '⚡ PARTIAL', pulse: true, glow: 'shadow-[0_0_15px_rgba(234,179,8,0.5)]' },
      closed: { color: 'bg-blue-600', label: '✓ MATCHED' },
      cancelled: { 
        color: amountMatched && amountMatched > 0 ? 'bg-orange-500' : 'bg-red-500',
        label: amountMatched && amountMatched > 0 ? '🔶 PARTIAL CANCEL' : '🚫 CANCELLED',
        glow: amountMatched && amountMatched > 0 ? 'shadow-[0_0_15px_rgba(249,115,22,0.4)]' : undefined
      },
      refunded: { 
        color: 'bg-gradient-to-r from-purple-500 to-pink-600', 
        label: '🔄 REFUNDED', 
        glow: 'shadow-[0_0_20px_rgba(168,85,247,0.6)]' 
      },
      live: { color: 'bg-green-600', label: '🔴 LIVE', pulse: true },
      won: { 
        color: 'bg-gradient-to-r from-green-500 to-emerald-600', 
        label: '🏆 WON', 
        glow: 'shadow-[0_0_20px_rgba(34,197,94,0.6)]' 
      },
      lost: { 
        color: 'bg-gradient-to-r from-red-500 to-rose-600', 
        label: '❌ LOST', 
        glow: 'shadow-[0_0_20px_rgba(239,68,68,0.6)]' 
      },
      mixed: { color: 'bg-yellow-600', label: '🔀 MIXED' },
      settled: { color: 'bg-gray-600', label: '✓ SETTLED' },
    };

    const config = statusConfig[status] || { color: 'bg-gray-500', label: status.toUpperCase() };

    return (
      <Badge className={`${config.color} ${config.glow || ''} text-white font-bold text-sm px-4 py-1.5 ${config.pulse ? 'animate-pulse' : ''}`}>
        {config.label}
      </Badge>
    );
  };

  const getCardBorderClass = (status: string, amountMatched?: number) => {
    if (status === 'won') {
      return 'border-green-500 bg-gradient-to-br from-gray-800 to-green-900/20 shadow-[0_0_30px_rgba(34,197,94,0.3)]';
    } else if (status === 'lost') {
      return 'border-red-500 bg-gradient-to-br from-gray-800 to-red-900/20 shadow-[0_0_30px_rgba(239,68,68,0.3)]';
    } else if (status === 'cancelled' && amountMatched && amountMatched > 0) {
      // ✅ Partial cancel (had matches before cancelling remaining)
      return 'border-orange-500 bg-gradient-to-br from-gray-800 to-orange-900/20 shadow-[0_0_20px_rgba(249,115,22,0.3)]';
    } else if (status === 'cancelled') {
      // Full cancel (no matches)
      return 'border-red-500 bg-gradient-to-br from-gray-800 to-red-900/10';
    } else if (status === 'partially_filled') {
      // Active partial match - highlight
      return 'border-yellow-500 bg-gradient-to-br from-gray-800 to-yellow-900/10 shadow-[0_0_20px_rgba(234,179,8,0.2)]';
    }
    return 'border-gray-700 hover:border-[#00d084]';
  };

  const parseOptionKey = (optionKey: string): string => {
    // Convert optionKey to readable format
    if (optionKey === 'MATCH_WINNER') return 'Match Winner';
    if (optionKey === 'POWERPLAY_TOTAL') return 'Powerplay Total';
    if (optionKey === 'FIRST_INNINGS_TOTAL') return '1st Innings Total';
    
    // Parse OVER_TOTAL-{"over":1}
    const overMatch = optionKey.match(/OVER_TOTAL-\{"over":(\d+)\}/);
    if (overMatch) return `Over ${overMatch[1]} - Runs`;
    
    // Parse MULTI_OVER_TOTAL
    const multiOverMatch = optionKey.match(/MULTI_OVER_TOTAL-\{"end":(\d+),"start":(\d+)\}/);
    if (multiOverMatch) return `Overs ${multiOverMatch[2]}–${multiOverMatch[1]} - Total Runs`;
    
    return optionKey;
  };

  const isMatchWinner = (optionKey: string): boolean => {
    return optionKey === 'MATCH_WINNER';
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8 flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-[#00d084]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="bg-red-900/20 border-red-500">
          <CardContent className="pt-6">
            <p className="text-red-400">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getTimeRangeLabel = (range: string) => {
    switch (range) {
      case '24h': return 'Last 24 Hours';
      case '48h': return 'Last 48 Hours';
      case '7d': return 'Last 7 Days';
      case '30d': return 'Last 30 Days';
      default: return 'Last 24 Hours';
    }
  };

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4 sm:py-8">
      <div className="flex flex-col gap-3 mb-4 sm:mb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl sm:text-3xl font-bold text-gray-100">My Bets</h1>
          
          {/* Time Range Filter - Compact on mobile */}
          <Select value={timeRange} onValueChange={(value: any) => setTimeRange(value)}>
            <SelectTrigger className="w-[120px] sm:w-[160px] bg-gray-800 border-gray-700 text-gray-100 text-xs sm:text-sm h-8 sm:h-10">
              <Clock className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 text-gray-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700">
              <SelectItem value="24h" className="text-gray-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Last 24 Hours
                </div>
              </SelectItem>
              <SelectItem value="48h" className="text-gray-100">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Last 48 Hours
                </div>
              </SelectItem>
              <SelectItem value="7d" className="text-gray-100">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Last 7 Days
                </div>
              </SelectItem>
              <SelectItem value="30d" className="text-gray-100">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4" />
                  Last 30 Days
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <Tabs defaultValue="created" className="w-full">
        <TabsList className="flex w-full rounded-xl bg-[#111827] border border-gray-700 p-1 gap-1 mb-4">
          <TabsTrigger value="created" className="flex-1 rounded-lg text-xs sm:text-sm py-2.5 px-2 data-[state=active]:bg-[#00d084] data-[state=active]:text-gray-900 data-[state=active]:font-semibold text-gray-400 transition-all cursor-pointer">
            <span className="flex items-center justify-center gap-1.5">
              <span>Created</span>
              <Badge className="bg-gray-700/50 text-white text-xs px-1.5 py-0">{createdOffers.length}</Badge>
            </span>
          </TabsTrigger>
          <TabsTrigger value="accepted" className="flex-1 rounded-lg text-xs sm:text-sm py-2.5 px-2 data-[state=active]:bg-[#00d084] data-[state=active]:text-gray-900 data-[state=active]:font-semibold text-gray-400 transition-all cursor-pointer">
            <span className="flex items-center justify-center gap-1.5">
              <span>Accepted</span>
              <Badge className="bg-gray-700/50 text-white text-xs px-1.5 py-0">{acceptedOffers.length}</Badge>
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="created" className="mt-6">
          {createdOffers.length === 0 ? (
            <Card className="bg-gray-800 border-gray-700">
              <CardContent className="py-12 text-center space-y-3">
                <div className="flex justify-center">
                  <Clock className="w-12 h-12 text-gray-600" />
                </div>
                <p className="text-gray-400 text-lg">No created offers found</p>
                <p className="text-gray-500 text-sm">
                  {`No offers created in the ${getTimeRangeLabel(timeRange).toLowerCase()}.`}
                </p>
                {timeRange !== '30d' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTimeRange('30d')}
                    className="mt-4 border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white"
                  >
                    View Last 30 Days
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {createdOffers.map((offer) => (
                <Card key={offer.id} className={`${getCardBorderClass(offer.status, offer.amountMatched)} transition-all duration-300`}>
                  <CardHeader>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <CardTitle className="text-lg text-gray-100">
                          {parseOptionKey(offer.optionKey)}
                        </CardTitle>
                        <div className="flex items-center gap-2 flex-wrap">
                          {(offer.matchedLegsCount && offer.matchedLegsCount > 0) && (
                            <Badge className="bg-blue-500 text-white">
                              {offer.matchedLegsCount} {offer.matchedLegsCount === 1 ? 'Match' : 'Matches'}
                            </Badge>
                          )}
                          {getStatusBadge(offer.status, offer.amountMatched)}
                        </div>
                      </div>
                      {/* Match Info - Clickable */}
                      <button
                        onClick={() => router.push(`/${offer.fixtureId}`)}
                        className="text-left hover:underline cursor-pointer"
                      >
                        <p className="text-sm text-[#00d084] hover:text-[#00f094] transition-colors">
                          📍 {offer.matchName || `Match ID: ${offer.fixtureId}`}
                        </p>
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-sm text-gray-400">Offer ID</p>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-200">{offer.publicId}</p>
                          <button
                            onClick={() => copyOfferId(offer.publicId)}
                            className="text-gray-400 hover:text-[#00d084] transition-colors"
                            title="Copy Offer ID"
                          >
                            {copiedId === offer.publicId ? (
                              <Check className="w-4 h-4 text-green-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {/* Show Selected team for match-winner or side for over/under */}
                      {isMatchWinner(offer.optionKey) ? (
                        <div>
                          <p className="text-sm text-gray-400">Selected Team</p>
                          <p className="font-semibold text-[#00d084]">
                            {offer.side === 'LOCALTEAM' 
                              ? (offer.localteamName || 'Local Team') 
                              : (offer.visitorteamName || 'Visitor Team')}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-400">Selected</p>
                          <p className="font-semibold text-gray-200">{offer.side}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-400">Innings</p>
                        <p className="font-semibold text-blue-400">
                          {offer.innings === 1 ? '1st Innings' : offer.innings === 2 ? '2nd Innings' : `Innings ${offer.innings}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-400">Total Stake</p>
                        <p className="font-semibold text-gray-200">{offer.amountTotal.toFixed(2)} coins</p>
                      </div>
                      {(offer.amountMatched && offer.amountMatched > 0) ? (
                        <>
                          <div>
                            <p className="text-sm text-gray-400">Matched Amount</p>
                            <p className="font-semibold text-green-400">{offer.amountMatched.toFixed(2)} coins</p>
                          </div>
                          {offer.amountOpen > 0.01 && (
                            <div className="bg-yellow-500/10 border border-yellow-500/30 rounded px-2 py-1">
                              <p className="text-sm text-yellow-400">⚡ Remaining Open</p>
                              <p className="font-bold text-yellow-300 text-lg">{offer.amountOpen.toFixed(2)} coins</p>
                            </div>
                          )}
                        </>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-400">Open Amount</p>
                          <p className="font-semibold text-gray-200">{offer.amountOpen.toFixed(2)} coins</p>
                        </div>
                      )}
                      {offer.oddsType !== undefined && offer.takeProfit !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Betting Odds</p>
                          <p className="font-semibold text-[#00d084]">
                            {offer.oddsType === 'positive' ? '+' : '-'}{offer.takeProfit}%
                          </p>
                        </div>
                      )}
                      {offer.takeProfit !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Take Profit</p>
                          <p className="font-semibold text-yellow-400">{offer.takeProfit}%</p>
                        </div>
                      )}
                      {offer.expectedReturn !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">
                            {(offer.amountMatched && offer.amountMatched > 0) ? 'Total Expected Return' : 'Expected Return'}
                          </p>
                          <p className="font-semibold text-green-400">{offer.expectedReturn.toFixed(2)} coins</p>
                        </div>
                      )}
                      {(offer.amountMatched && offer.amountMatched > 0 && offer.matchedExpectedReturn) && (
                        <div>
                          <p className="text-sm text-gray-400">Matched Return</p>
                          <p className="font-semibold text-yellow-400">{offer.matchedExpectedReturn.toFixed(2)} coins</p>
                        </div>
                      )}
                      {/* Only show Expected Runs for non-match-winner options */}
                      {!isMatchWinner(offer.optionKey) && offer.expectedValue !== null && offer.expectedValue !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Expected Runs</p>
                          <p className="font-semibold text-gray-200">
                            {(Number(offer.expectedValue) - 0.5).toFixed(1)} {offer.side}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-400">Created</p>
                        <p className="font-semibold text-gray-300 text-xs">
                          {getRelativeTime(offer.createdAt)}
                        </p>
                      </div>
                    </div>
                    
                    {/* Cancel button - ALWAYS show if offer has remaining open amount */}
                    <div className="mt-4 pt-4 border-t border-gray-700">
                      {(() => {
                        // ✅ IMPROVED: Check amountOpen regardless of status
                        const hasOpenAmount = offer.amountOpen > 0.01;
                        const canCancel = (offer.status === 'open' || offer.status === 'partially_filled' || offer.status === 'matched') && hasOpenAmount;
                        
                        // Debug log for every offer
                        // console.log('[MyBets] Cancel button availability:', {
                        //   offerId: offer.id.substring(0, 8),
                        //   status: offer.status,
                        //   amountOpen: offer.amountOpen,
                        //   amountMatched: offer.amountMatched,
                        //   hasOpenAmount,
                        //   canCancel
                        // });
                        
                        if (!canCancel && hasOpenAmount) {
                          // Show why cancel is not available
                          return (
                            <div className="bg-gray-700/50 border border-gray-600 rounded-lg p-3">
                              <p className="text-sm text-gray-400">
                                ⚠️ Cancellation unavailable (Status: {offer.status})
                              </p>
                            </div>
                          );
                        }
                        
                        return canCancel ? (
                      <Button
                        variant="outline"
                            size="default"
                        onClick={() => {
                              // console.log('[MyBets] Cancel button clicked:', {
                              //   offerId: offer.id,
                              //   amountOpen: offer.amountOpen,
                              //   status: offer.status
                              // });
                          setOfferToCancel(offer);
                          setCancelDialogOpen(true);
                        }}
                            className="w-full border-red-400 text-red-400 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center gap-2 font-semibold"
                          >
                            <Trash2 className="w-5 h-5" />
                            {offer.status === 'partially_filled' 
                              ? `Cancel Remaining ${offer.amountOpen.toFixed(2)} coins` 
                              : `Cancel Offer (${offer.amountOpen.toFixed(2)} coins)`}
                      </Button>
                        ) : (
                          !hasOpenAmount && (
                            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                              <p className="text-sm text-purple-300 text-center">
                                ✓ Offer fully matched - No remaining amount to cancel
                              </p>
                            </div>
                          )
                        );
                      })()}
                    </div>
                    
                    {/* Show summary for cancelled offers */}
                    {offer.status === 'cancelled' && (
                      <div className={`mt-4 rounded-lg p-4 ${
                        offer.amountMatched && offer.amountMatched > 0
                          ? 'bg-orange-500/10 border border-orange-500/30'
                          : 'bg-red-500/10 border border-red-500/30'
                      }`}>
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0">
                            {offer.amountMatched && offer.amountMatched > 0 ? (
                              <div className="w-10 h-10 rounded-full bg-orange-500 flex items-center justify-center">
                                <span className="text-white text-xl">🔶</span>
                              </div>
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center">
                                <span className="text-white text-xl">🚫</span>
                              </div>
                            )}
                          </div>
                          <div className="flex-1">
                            {offer.amountMatched && offer.amountMatched > 0 ? (
                              <>
                                <h4 className="text-orange-300 font-bold mb-2">Partially Cancelled Offer</h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Total Stake:</span>
                                    <span className="text-gray-200 font-semibold">{offer.amountTotal.toFixed(2)} coins</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="text-green-400">✓ Matched Before Cancel:</span>
                                    <span className="text-green-300 font-semibold">{offer.amountMatched.toFixed(2)} coins</span>
                                  </div>
                                  <div className="flex justify-between border-t border-orange-500/30 pt-2">
                                    <span className="text-orange-400">Cancelled Amount:</span>
                                    <span className="text-orange-300 font-semibold">{(offer.amountTotal - offer.amountMatched).toFixed(2)} coins (Refunded)</span>
                                  </div>
                                  <p className="text-xs text-orange-200 mt-2 bg-orange-500/20 rounded p-2">
                                    ℹ️ Your matched portion ({offer.amountMatched.toFixed(2)} coins) is still active and will be settled when the match completes.
                                  </p>
                                </div>
                              </>
                            ) : (
                              <>
                                <h4 className="text-red-300 font-bold mb-2">Offer Cancelled</h4>
                                <div className="space-y-2 text-sm">
                                  <div className="flex justify-between">
                                    <span className="text-gray-400">Refunded Amount:</span>
                                    <span className="text-green-300 font-semibold">+{offer.amountTotal.toFixed(2)} coins</span>
                                  </div>
                                  <p className="text-xs text-red-200 mt-2">
                                    ℹ️ This offer was cancelled before anyone accepted it. Full amount refunded to your balance.
                                  </p>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Show info message for partially filled offers */}
                    {offer.status === 'partially_filled' && offer.amountMatched && offer.amountMatched > 0 && (
                      <div className="mt-3 bg-blue-500/10 border border-blue-500/30 rounded-lg p-3">
                        <p className="text-sm text-blue-300 flex items-start gap-2">
                          <span className="text-blue-400 font-bold flex-shrink-0">ℹ️</span>
                          <span>
                            <strong>{offer.matchedLegsCount} user(s)</strong> accepted <strong>{offer.amountMatched.toFixed(2)} coins</strong> of your offer.
                            {offer.matchedExpectedReturn && (
                              <> You will receive <strong className="text-yellow-400">{offer.matchedExpectedReturn.toFixed(2)} coins</strong> if you win.</>
                            )}
                          </span>
                        </p>
                      </div>
                    )}
                    
                    {/* Show info message for fully matched/closed offers */}
                    {offer.status === 'closed' && offer.amountMatched && offer.amountMatched > 0 && (
                      <div className="mt-3 bg-green-500/10 border border-green-500/30 rounded-lg p-3">
                        <p className="text-sm text-green-300 flex items-start gap-2">
                          <span className="text-green-400 font-bold flex-shrink-0">✅</span>
                          <span>
                            Fully matched! <strong>{offer.matchedLegsCount} user(s)</strong> accepted your entire <strong>{offer.amountMatched.toFixed(2)} coins</strong> offer.
                            {offer.matchedExpectedReturn && (
                              <> You will receive <strong className="text-yellow-400">{offer.matchedExpectedReturn.toFixed(2)} coins</strong> if you win.</>
                            )}
                          </span>
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="accepted" className="mt-6">
          {acceptedOffers.length === 0 ? (
            <Card className="bg-gray-800 border-gray-700">
              <CardContent className="py-12 text-center space-y-3">
                <div className="flex justify-center">
                  <Clock className="w-12 h-12 text-gray-600" />
                </div>
                <p className="text-gray-400 text-lg">No accepted bets found</p>
                <p className="text-gray-500 text-sm">
                  {`No bets accepted in the ${getTimeRangeLabel(timeRange).toLowerCase()}.`}
                </p>
                {timeRange !== '30d' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setTimeRange('30d')}
                    className="mt-4 border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white"
                  >
                    View Last 30 Days
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {acceptedOffers.map((bet) => {
                // Helper functions for reversed display (like in Live Offers)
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
                
                // For takers, show reversed data (as they saw in Live Offers)
                const displaySide = bet.role === 'taker' ? getOppositeSide(bet.side) : bet.side;
                const displayOddsType = bet.role === 'taker' && bet.oddsType 
                  ? getOppositeOddsType(bet.oddsType) 
                  : bet.oddsType;
                
                // Get team name for match winner
                const getTeamName = (side: string): string => {
                  if (side === 'LOCALTEAM') {
                    return bet.localteamName || 'Local Team';
                  } else if (side === 'VISITORTEAM') {
                    return bet.visitorteamName || 'Visitor Team';
                  }
                  return side;
                };
                
                return (
                <Card key={bet.id} className={`${getCardBorderClass(bet.status)} transition-all duration-300`}>
                  <CardHeader>
                    <div className="flex flex-col space-y-2">
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg text-gray-100">
                          {parseOptionKey(bet.optionKey)}
                        </CardTitle>
                        <div className="flex gap-2">
                          <Badge className="bg-blue-500 text-white">
                            {bet.role.toUpperCase()}
                          </Badge>
                          {getStatusBadge(bet.status)}
                        </div>
                      </div>
                      {/* Match Info - Clickable */}
                      <button
                        onClick={() => router.push(`/${bet.fixtureId}`)}
                        className="text-left hover:underline"
                      >
                        <p className="text-sm text-[#00d084] hover:text-[#00f094] transition-colors">
                          📍 {bet.matchName || `${bet.localteamName || 'Team 1'} vs ${bet.visitorteamName || 'Team 2'}`}
                        </p>
                      </button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-400">Bet ID</p>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-gray-200">{bet.publicId || bet.id.slice(0, 8)}</p>
                          <button
                            onClick={() => copyOfferId(bet.publicId || bet.id)}
                            className="text-gray-400 hover:text-[#00d084] transition-colors"
                            title="Copy Bet ID"
                          >
                            {copiedId === (bet.publicId || bet.id) ? (
                              <Check className="w-4 h-4 text-green-400" />
                            ) : (
                              <Copy className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      {/* Show Selected team for match-winner or side for over/under */}
                      {isMatchWinner(bet.optionKey) ? (
                        <div>
                          <p className="text-sm text-gray-400">Selected Team</p>
                          <p className="font-semibold text-[#00d084]">
                            {getTeamName(displaySide)}
                          </p>
                        </div>
                      ) : (
                        <div>
                          <p className="text-sm text-gray-400">Selected</p>
                          <p className="font-semibold text-gray-200">{displaySide}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-400">Innings</p>
                        <p className="font-semibold text-blue-400">
                          {bet.innings === 1 ? '1st Innings' : bet.innings === 2 ? '2nd Innings' : `Innings ${bet.innings}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-400">Stake Amount</p>
                        <p className="font-semibold text-gray-200">{bet.amount.toFixed(2)} coins</p>
                      </div>
                      {displayOddsType !== undefined && bet.takeProfit !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Betting Odds</p>
                          <p className="font-semibold text-[#00d084]">
                            {displayOddsType === 'positive' ? '+' : '-'}{bet.takeProfit}%
                          </p>
                        </div>
                      )}
                      {bet.expectedReturn !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Expected Return</p>
                          <p className="font-semibold text-green-400">{bet.expectedReturn.toFixed(2)} coins</p>
                        </div>
                      )}
                      {/* Only show Expected Runs for non-match-winner options */}
                      {!isMatchWinner(bet.optionKey) && bet.expectedValue !== null && bet.expectedValue !== undefined && (
                        <div>
                          <p className="text-sm text-gray-400">Expected Runs</p>
                          <p className="font-semibold text-gray-200">
                            {(Number(bet.expectedValue) - 0.5).toFixed(1)} {displaySide}
                          </p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm text-gray-400">Accepted</p>
                        <p className="font-semibold text-gray-300 text-xs">
                          {getRelativeTime(bet.createdAt)}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Professional Cancel Confirmation Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="bg-gray-800 border-gray-700 text-gray-100 max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-red-500/20 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6 text-red-400" />
              </div>
              <DialogTitle className="text-2xl text-red-400">
                {offerToCancel?.status === 'partially_filled' ? 'Cancel Remaining Amount?' : 'Cancel Offer?'}
              </DialogTitle>
            </div>
            <DialogDescription className="text-gray-300 text-base leading-relaxed pt-2">
              {offerToCancel?.status === 'partially_filled' && offerToCancel?.amountMatched && offerToCancel.amountMatched > 0 ? (
                <>
                  You are cancelling the <strong className="text-orange-400">remaining open portion</strong> of a partially filled offer.
                  Your <strong className="text-green-400">matched portion will remain active</strong> and settle when the match completes.
                </>
              ) : (
                <>
                  You are about to cancel this offer. This action cannot be undone.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {offerToCancel && (
            <div className={`space-y-3 p-4 rounded-lg ${
              offerToCancel.status === 'partially_filled' && offerToCancel.amountMatched && offerToCancel.amountMatched > 0
                ? 'bg-orange-500/10 border-2 border-orange-500/30'
                : 'bg-gray-700/50 border-2 border-gray-600'
            }`}>
              <div className="text-center pb-3 border-b border-gray-600">
                <p className="text-gray-400 text-sm mb-1">Offer Details</p>
                <p className="font-bold text-gray-200 text-lg">{parseOptionKey(offerToCancel.optionKey)}</p>
                <p className="text-sm text-gray-400 mt-1">{offerToCancel.matchName}</p>
              </div>
              
              {/* Show breakdown for partially filled offers */}
              {offerToCancel.status === 'partially_filled' && offerToCancel.amountMatched && offerToCancel.amountMatched > 0 ? (
                <>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-400 text-sm">Total Stake:</span>
                    <span className="font-semibold text-gray-200">{offerToCancel.amountTotal.toFixed(2)} coins</span>
                  </div>
                  <div className="flex items-center justify-between py-2 bg-green-500/10 rounded px-2">
                    <span className="text-green-400 text-sm">✓ Already Matched:</span>
                    <span className="font-bold text-green-300">{offerToCancel.amountMatched.toFixed(2)} coins</span>
                  </div>
                  <div className="flex items-center justify-between py-2 bg-orange-500/20 rounded px-2">
                    <span className="text-orange-400 text-sm font-semibold">Amount to Cancel:</span>
                    <span className="font-bold text-orange-300 text-lg">{offerToCancel.amountOpen.toFixed(2)} coins</span>
                    </div>
                  <div className="flex items-center justify-between pt-3 border-t border-orange-500/30">
                    <span className="text-green-400 text-sm font-semibold">Will be refunded:</span>
                    <span className="font-bold text-green-300 text-xl">+{offerToCancel.amountOpen.toFixed(2)} coins</span>
                    </div>
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded p-3 mt-3">
                    <p className="text-xs text-blue-200">
                      ℹ️ Your matched {offerToCancel.amountMatched.toFixed(2)} coins will stay active and settle when the match ends.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-gray-400 text-sm">Offer Amount:</span>
                    <span className="font-semibold text-gray-200">{offerToCancel.amountOpen.toFixed(2)} coins</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-600">
                    <span className="text-green-400 text-sm font-semibold">Will be refunded:</span>
                    <span className="font-bold text-green-300 text-lg">+{offerToCancel.amountOpen.toFixed(2)} coins</span>
              </div>
                </>
              )}
            </div>
          )}

          <DialogFooter className="flex gap-3 mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialogOpen(false);
                setOfferToCancel(null);
              }}
              disabled={cancelling}
              className="flex-1 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
            >
              Keep Offer
            </Button>
            <Button
              onClick={handleCancelOffer}
              disabled={cancelling}
              className={`flex-1 ${
                offerToCancel?.status === 'partially_filled' && offerToCancel?.amountMatched && offerToCancel.amountMatched > 0
                  ? 'bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800'
                  : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800'
              } text-white font-semibold flex items-center justify-center gap-2`}
            >
              {cancelling ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Cancelling...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  {offerToCancel?.status === 'partially_filled' ? 'Yes, Cancel Remaining' : 'Yes, Cancel Offer'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyBetsPage;

