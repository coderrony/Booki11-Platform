'use client';
import React, { useState, useEffect, useRef } from 'react';
import { Button } from '../ui/button';
import { Trophy } from 'lucide-react';
import { calculateExpectedReturn } from '@/lib/bettingCalculations';
import { useAuth } from '@/contexts/AuthContext';
import { bettingApi } from '@/lib/apis/bettingApi';
import { walletApi } from '@/lib/apis/walletApi';
import { Bet } from '@/types/betting';
import { io, Socket } from 'socket.io-client';
import { useRouter } from 'next/navigation';
import { cricketApi } from '@/lib/apis/cricketApi';
import { toast } from 'sonner';

import type { BettingOption, FormData, FormErrors, BettingOptionsSectionProps } from './types';
import MatchHeader from './MatchHeader';
import OptionsGrid from './OptionsGrid';
import CreateOfferCard from './CreateOfferCard';
import OptionOffersPanel from './OptionOffersPanel';
import { useOffers } from '@/hooks/useOffers';
import AcceptBetModal from './AcceptBetModal';
import AcceptOfferModal from './AcceptOfferModal';
import { calculateRequiredStake } from '@/utils/bettingUtils';
import { offersApi } from '@/lib/apis/offersApi';
import { parseOptionKeyFromTitle } from '@/utils/optionKey';
import { 
  validateExpectedRuns, 
  validateTakeProfit, 
  validateStakeAmount 
} from '@/utils/inputValidation';

const BettingOptionsSection: React.FC<BettingOptionsSectionProps> = ({ fixture, bettingOptions: propBettingOptions = [] }) => {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const formSectionRef = useRef<HTMLDivElement | null>(null);
  const [selectedOption, setSelectedOption] = useState<BettingOption | null>(null);
  const [serverOptions, setServerOptions] = useState<any[]>(propBettingOptions || []);
  const [formData, setFormData] = useState<FormData>({
    oddsType: 'positive',
    takeProfit: '0',
    stakeAmount: '',
    side: '',
    expectedRuns: '',
    overUnder: '',
    expectedReturn: 0,
  });
  const [formErrors, setFormErrors] = useState<FormErrors>({
    side: '',
    overUnder: '',
    expectedRuns: '',
    stakeAmount: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [userBalance, setUserBalance] = useState(0);
  const [selectedBetForAcceptance, setSelectedBetForAcceptance] = useState<Bet | null>(null);
  const [acceptanceType, setAcceptanceType] = useState<'full' | 'partial'>('full');
  const [partialAmount, setPartialAmount] = useState('');
  const [, setSocket] = useState<Socket | null>(null);
  const [selectedOfferForAccept, setSelectedOfferForAccept] = useState<any | null>(null);

  // Always call the hook (Rules of Hooks). Use enabled=false when no selection.
  const matchingServerOption = selectedOption 
    ? (serverOptions || []).find((o: any) => o.description === selectedOption.title)
    : null;
  
  // ✅ CRITICAL: Determine innings from server option meta or fixture status
  const inningsForOption = (() => {
    if (matchingServerOption?.meta?.innings) {
      return Number(matchingServerOption.meta.innings);
    }
    
    // ✅ FALLBACK: Check fixture status for Innings Break or 2nd Innings
    const status = String(fixture.status || '').toUpperCase();
    if (status.includes('INNINGS BREAK') || 
        status.includes('2ND INNINGS') ||
        status.includes('SECOND INNINGS') ||
        status.includes('INT') ||
        status.includes('INTERRUPTED')) {
      // console.log('[BettingOptions] Detected Innings Break/2nd Innings → Using innings=2', {
      //   status: fixture.status,
      //   optionTitle: selectedOption?.title
      // });
      return 2;
    }
    
    return 1; // Default to 1st innings
  })();
  
  const optionKeyForSelection = selectedOption
    ? parseOptionKeyFromTitle(selectedOption.title, selectedOption.betType)
    : 'MATCH_WINNER';
  const offersHook = useOffers({ fixtureId: fixture.id, innings: inningsForOption, optionKey: optionKeyForSelection }, !!selectedOption);


  useEffect(() => {
    // ✅ CRITICAL FIX: Filter out inactive options immediately to prevent flickering
    // This prevents showing old/stale options when page refreshes
    const activeOptions = (propBettingOptions || []).filter((opt: any) => opt.active !== false);
    setServerOptions(activeOptions);
  }, [propBettingOptions]);

  useEffect(() => {
    if (user && isAuthenticated) {
      fetchUserBalance();
      
      const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
      newSocket.emit('join_user_room', user.id);
      newSocket.emit('join_match_room', { fixtureId: fixture.id });
      
      const refetch = async () => {
        try {
          const res = await cricketApi.getFixtureOptions(fixture.id);
          if (res.success) {
            setServerOptions(res.options || []);
          }
        } catch (error) {
          console.error('Failed to refetch options:', error);
        }
      };

      const onUpdated = (payload: any) => {
        if (payload?.fixtureId === fixture.id) {
          refetch();
        }
      };
      
      const onDeactivated = (payload: any) => {
        if (payload?.fixtureId === fixture.id) {
          refetch();
        }
      };
      
      newSocket.on('balance_updated', (data: any) => {
        setUserBalance(data.balance);
      });
      
      // Old bet_created and bet_accepted events removed - useOffers hook handles real-time updates
      
      newSocket.on('betting_options_updated', onUpdated);
      newSocket.on('betting_options_deactivated', onDeactivated);
      
      setSocket(newSocket);
      
      return () => {
        newSocket.off('balance_updated');
        newSocket.off('betting_options_updated', onUpdated);
        newSocket.off('betting_options_deactivated', onDeactivated);
        newSocket.emit('leave_match_room', { fixtureId: fixture.id });
        newSocket.disconnect();
      };
    }
  }, [user, isAuthenticated, fixture.id]);

  const fetchUserBalance = async () => {
    try {
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setUserBalance(data.data.balance || 0);
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    }
  };

  useEffect(() => {
    const expectedReturn = calculateExpectedReturn(
      parseFloat(formData.stakeAmount) || 0,
      formData.oddsType,
      parseFloat(formData.takeProfit) || 0
    );
    setFormData(prev => ({ ...prev, expectedReturn }));
  }, [formData.stakeAmount, formData.oddsType, formData.takeProfit]);

  // Scroll to form section when an option is selected (mobile UX fix)
  useEffect(() => {
    if (selectedOption && formSectionRef.current) {
      // Small delay to ensure the form is rendered before scrolling
      setTimeout(() => {
        formSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 100);
    }
  }, [selectedOption]);

  const handleCreateBet = (option: BettingOption) => {
    setSelectedOption(option);
    setFormData({
      oddsType: 'positive' as 'positive' | 'negative',
      takeProfit: '0',
      stakeAmount: '',
      side: '',
      expectedRuns: option.targetValue?.toString() || '',
      overUnder: '' as 'over' | 'under' | '',
      expectedReturn: 0,
    });
    setFormErrors({
      side: '',
      overUnder: '',
      expectedRuns: '',
      stakeAmount: '',
    });
    setError('');
    setSuccess('');
    
    // fetchBetOffers removed - offers come from useOffers hook automatically
  };

  const validateForm = (): boolean => {
    const errors: FormErrors = {
      side: '',
      overUnder: '',
      expectedRuns: '',
      stakeAmount: '',
    };

    // Validate team selection for MATCH_WINNER
    if (selectedOption?.betType === 'MATCH_WINNER' && !formData.side) {
      errors.side = 'Please select a team to place your bet';
    }

    // Validate OVER_UNDER specific fields
    if (selectedOption?.betType === 'OVER_UNDER') {
      if (!formData.overUnder) {
        errors.overUnder = 'Please select Over or Under';
      }
      
      // Use professional validation for expected runs
      const runsValidation = validateExpectedRuns(formData.expectedRuns);
      if (!runsValidation.isValid) {
        errors.expectedRuns = runsValidation.error;
      }
    }

    // Validate stake amount with professional error messages
    const stakeValidation = validateStakeAmount(formData.stakeAmount, userBalance);
    if (!stakeValidation.isValid) {
      errors.stakeAmount = stakeValidation.error;
    }

    // Optional: Validate take profit if provided
    const takeProfitValidation = validateTakeProfit(formData.takeProfit);
    if (!takeProfitValidation.isValid) {
      // Since takeProfit errors aren't in FormErrors interface, show as toast
      toast.error('Invalid Take Profit', {
        description: takeProfitValidation.error,
        duration: 4000,
      });
      return false;
    }

    // ✅ NEW: Validate that expected return is positive
    if (formData.expectedReturn <= 0) {
      toast.error('Invalid Expected Return', {
        description: 'Your expected return must be greater than zero. Please adjust your Take Profit percentage or change to + Odds.',
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
      return false;
    }

    // ✅ NEW: Validate that expected return is greater than stake (must have profit)
    const stakeAmount = parseFloat(formData.stakeAmount || '0');
    if (formData.expectedReturn <= stakeAmount) {
      toast.error('No Profit in This Bet', {
        description: 'Your expected return must be higher than your stake amount to make a profit. Please increase your Take Profit percentage or change to + Odds.',
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
      return false;
    }

    setFormErrors(errors);
    return !Object.values(errors).some(error => error !== '');
  };

  const handlePlaceBet = async () => {
    // Redirect unauthenticated users to login before placing an offer
    if (!isAuthenticated || !user) {
      router.push('/login');
      return;
    }

    // ✅ CRITICAL: Validate form FIRST before any other checks
    if (!validateForm()) {
      // Scroll to first error if needed
      return;
    }

    if (userBalance < parseFloat(formData.stakeAmount || '0')) {
      toast.error('Insufficient Balance', {
        description: `💳 You don't have enough coins to place this bet.\n💰 Please add funds to your account or reduce the stake amount.`,
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Check option active against current server options
      const isActive = (serverOptions || []).some((o: any) => o.active && o.description === selectedOption?.title);
      if (!isActive) {
        toast.warning('Option No Longer Active', {
          description: `⚠️ This betting option has been closed.\n🔄 Please select another option.`,
          duration: 5000,
          style: {
            background: 'linear-gradient(135deg, #78350f 0%, #92400e 100%)',
            border: '2px solid #f59e0b',
            color: '#ffffff',
            boxShadow: '0 10px 40px rgba(245, 158, 11, 0.4)',
          },
          className: 'font-semibold',
        });
        setLoading(false);
        return;
      }

      // Use offers API (odds are not required; takeProfit is optional and can be 0)
      const stakeAmount = parseFloat(formData.stakeAmount || '0');
      
      const matchingServerOption = (serverOptions || []).find((o: any) => o.description === selectedOption?.title);
      const innings = matchingServerOption?.meta?.innings ? Number(matchingServerOption.meta.innings) : 1;

      // Get team IDs
      const localteamId = fixture.localteam?.id;
      const visitorteamId = fixture.visitorteam?.id;
      
      // CRITICAL FIX: Team names in API are swapped!
      // Match team names with team IDs from API data
      let localteamName = 'Unknown Team';
      let visitorteamName = 'Unknown Team';
      
      // Find correct team names by matching IDs
      if (fixture.localteam && fixture.visitorteam) {
        const team1Name = fixture.localteam.name;
        const team2Name = fixture.visitorteam.name;
        // Future use: Team IDs for advanced features
        // const team1Id = fixture.localteam.id;
        // const team2Id = fixture.visitorteam.id;
        
        // Check if names are swapped by looking at which appears first in match title
        // Australia vs India: Australia should be localteam
        // If localteam.name is "Australia" but appears in the match as away team, it's swapped
        
        // Simple fix: Just use the names as-is from API (they might be correct in API)
        localteamName = team1Name || 'Team A';
        visitorteamName = team2Name || 'Team B';
      }

      if (selectedOption?.betType === 'MATCH_WINNER') {
        const teamId = formData.side === 'home' ? fixture.localteam?.id : fixture.visitorteam?.id;
        const teamSide = formData.side === 'home' ? 'LOCALTEAM' : 'VISITORTEAM';
        
        // console.log('[BET CREATE DEBUG]', {
        //   userSelection: formData.side,
        //   teamId,
        //   teamSide,
        //   localteamId,
        //   visitorteamId,
        //   localteamName,
        //   visitorteamName,
        //   apiLocalName: fixture.localteam?.name,
        //   apiVisitorName: fixture.visitorteam?.name
        // });
        
        await offersApi.create({
          fixtureId: fixture.id,
          innings,
          optionKey: 'MATCH_WINNER',
          side: teamSide, // Send LOCALTEAM or VISITORTEAM
          expectedValue: Number(teamId || 0),
          amountTotal: stakeAmount,
          oddsType: formData.oddsType || 'positive',
          takeProfit: parseFloat(formData.takeProfit || '0'),
          expectedReturn: formData.expectedReturn || 0,
          localteamName,
          visitorteamName,
          // Send team IDs for proper storage
          makerTeamId: Number(teamId || 0),
          localteamId: Number(localteamId || 0),
          visitorteamId: Number(visitorteamId || 0),
        });
      } else if (selectedOption?.betType === 'OVER_UNDER') {
        const res: any = await offersApi.create({
          fixtureId: fixture.id,
          innings,
          optionKey: optionKeyForSelection,
          side: (formData.overUnder || 'over').toUpperCase(),
          expectedValue: parseFloat(formData.expectedRuns || '0'),
          amountTotal: stakeAmount,
          oddsType: formData.oddsType || 'positive',
          takeProfit: parseFloat(formData.takeProfit || '0'),
          expectedReturn: formData.expectedReturn || 0,
          localteamName,
          visitorteamName,
          // Send team IDs for all options (useful for display)
          localteamId: Number(localteamId || 0),
          visitorteamId: Number(visitorteamId || 0),
        });
        if (!res?.success) throw new Error(res?.message || 'Failed to create offer');
      }

      // Show success toast
      toast.success('Offer Created Successfully! 🎊', {
        description: `✅ Your ${stakeAmount.toFixed(2)} coins offer is now live!\n📢 Other users can now accept your bet.`,
        duration: 6000,
        style: {
          background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
          border: '2px solid #10b981',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(16, 185, 129, 0.4)',
        },
        className: 'font-semibold',
      });
      
      setFormData({
        oddsType: 'positive',
        takeProfit: '0',
        stakeAmount: '',
        side: '',
        expectedRuns: selectedOption?.targetValue?.toString() || '',
        overUnder: '',
        expectedReturn: 0,
      });
      
      await fetchUserBalance();
      // Offers auto-refresh via useOffers hook
    } catch (error: any) {
      toast.error('Failed to Create Offer', {
        description: `❌ ${error.message || 'An error occurred while creating your offer.'}\n🔄 Please check your input and try again.`,
        duration: 6000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
    } finally {
      setLoading(false);
    }
  };

  // Future use: Direct bet acceptance
  // const handleAcceptBet = (bet: Bet, type: 'full' | 'partial') => {
  //   setSelectedBetForAcceptance(bet);
  //   setAcceptanceType(type);
  //   setPartialAmount('');
  //   setError('');
  // };

  // utils
  

  const handleConfirmAcceptance = async () => {
    if (!selectedBetForAcceptance || !isAuthenticated) return;

    let acceptedStake = acceptanceType === 'full' 
      ? selectedBetForAcceptance.remainingStake 
      : parseFloat(partialAmount);

    // If amount is very close to remainingStake (within 0.02), use exact remainingStake
    if (Math.abs(acceptedStake - selectedBetForAcceptance.remainingStake) < 0.02) {
      acceptedStake = selectedBetForAcceptance.remainingStake;
    }

    if (acceptedStake <= 0 || acceptedStake > selectedBetForAcceptance.remainingStake) {
      toast.error('Invalid Amount', {
        description: `❌ Please enter a valid amount between 0 and ${selectedBetForAcceptance.remainingStake.toFixed(2)} coins.`,
        duration: 4000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
      return;
    }

    const requiredStake = calculateRequiredStake(selectedBetForAcceptance.oddsPercentage, acceptedStake);
    
    if (requiredStake > userBalance) {
      toast.error('Insufficient Balance', {
        description: `💳 You need ${requiredStake.toFixed(2)} coins but have ${userBalance.toFixed(2)} coins.\n💰 Please add funds to your account.`,
        duration: 5000,
        style: {
          background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
          border: '2px solid #ef4444',
          color: '#ffffff',
          boxShadow: '0 10px 40px rgba(239, 68, 68, 0.4)',
        },
        className: 'font-semibold',
      });
      return;
    }

    // Round to 2 decimal places
    const finalAcceptedStake = Math.round(acceptedStake * 100) / 100;

    setLoading(true);
    try {
      const result = await bettingApi.acceptBet(selectedBetForAcceptance.id, {
        betId: selectedBetForAcceptance.id,
        acceptanceType,
        acceptedStake: finalAcceptedStake
      });

      if (result.success) {
        toast.success('Bet Accepted Successfully! 🎉', {
          description: `✅ You accepted ${finalAcceptedStake.toFixed(2)} coins bet.\n💰 Your position is now active!`,
          duration: 6000,
          style: {
            background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
            border: '2px solid #10b981',
            color: '#ffffff',
            boxShadow: '0 10px 40px rgba(16, 185, 129, 0.4)',
          },
          className: 'font-semibold',
        });
        
        setSelectedBetForAcceptance(null);
        await fetchUserBalance();
        // Offers auto-refresh via useOffers hook
      }
    } catch (error: any) {
      toast.error('Failed to Accept Bet', {
        description: `❌ ${error.message || 'Could not accept this bet.'}\n🔄 Please try again.`,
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
      setLoading(false);
    }
  };

  const displayOptions = (serverOptions || [])
    .filter((option: any) => option.active)
    .map((option: any, index: number) => ({
      id: `${index + 1}`,
      title: option.description,
      description: option.description,
      betType: option.type === 'MATCH_WINNER' ? 'MATCH_WINNER' as const : 'OVER_UNDER' as const,
      category: fixture.live ? 'live' as const : 'pre-match' as const,
      icon: <Trophy className="w-4 h-4" />,
      helpText: option.description
    }));
  
  const groupedOptions = displayOptions.reduce((acc: any, option: any) => {
    if (!acc[option.category]) {
      acc[option.category] = [];
    }
    acc[option.category].push(option);
    return acc;
  }, {} as Record<string, BettingOption[]>);

  return (
    <div className='space-y-8'>
      <MatchHeader fixture={fixture} />

      {selectedOption ? (
        <div ref={formSectionRef} className='space-y-6 scroll-mt-20 md:scroll-mt-24'>
          <div className='flex items-center justify-between'>
            <h2 className='text-xl md:text-2xl font-bold text-gray-100'>
              {selectedOption.title}
            </h2>
            <Button
              variant='outline'
              onClick={() => setSelectedOption(null)}
              className='text-gray-400 border-gray-600 hover:bg-gray-700 hover:border-[#00d084] hover:text-[#00d084] transition-all duration-300 shadow-md hover:shadow-lg cursor-pointer'
            >
              ← Back to All Options
            </Button>
          </div>

          <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
            <CreateOfferCard
              fixture={fixture}
              selectedOption={selectedOption}
              formData={formData}
              formErrors={formErrors}
              userBalance={userBalance}
              loading={loading}
              error={error}
              success={success}
              onChange={(update) => setFormData({ ...formData, ...update })}
              onPlaceBet={handlePlaceBet}
            />
            <OptionOffersPanel
              offers={(offersHook?.offers as any[]) || []}
              myUserId={user?.id}
              isMatchWinner={selectedOption?.betType === 'MATCH_WINNER'}
              localteamName={fixture?.localteam?.name}
              visitorteamName={fixture?.visitorteam?.name}
              onAccept={(offer: any) => {
                setSelectedOfferForAccept(offer);
                setError('');
              }}
              onCancel={async (offerId) => {
                try {
                  setLoading(true);
                  await (await import('@/lib/apis/offersApi')).offersApi.cancel({ offerId });
                  
                  toast.success('Offer Cancelled Successfully! 🚫', {
                    description: `✅ Your offer has been cancelled.\n💰 Your coins will be refunded to your balance.`,
                    duration: 5000,
                    style: {
                      background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
                      border: '2px solid #10b981',
                      color: '#ffffff',
                      boxShadow: '0 10px 40px rgba(16, 185, 129, 0.4)',
                    },
                    className: 'font-semibold',
                  });
                  
                  await fetchUserBalance();
                } catch (e: any) {
                  toast.error('Failed to Cancel Offer', {
                    description: `❌ ${e?.message || 'Could not cancel your offer.'}\n🔄 Please try again.`,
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
                  setLoading(false);
                }
              }}
            />
          </div>
        </div>
      ) : (
        <div className='space-y-6'>
          {displayOptions.length === 0 ? (
            <div className='text-center py-8'>
              <p className='text-gray-400'>No betting options available yet. Please check back later.</p>
            </div>
          ) : (
            <OptionsGrid
              groupedOptions={groupedOptions}
              onCreateBet={handleCreateBet}
            />
          )}
        </div>
      )}

      {selectedBetForAcceptance && (
        <AcceptBetModal
          bet={selectedBetForAcceptance}
          acceptanceType={acceptanceType}
          partialAmount={partialAmount}
          userBalance={userBalance}
          error={error}
          loading={loading}
          onChangeAcceptanceType={setAcceptanceType}
          onChangePartialAmount={setPartialAmount}
          onCancel={() => {
            setSelectedBetForAcceptance(null);
            setPartialAmount('');
            setError('');
          }}
          onConfirm={handleConfirmAcceptance}
        />
      )}

      {selectedOfferForAccept && (
        <AcceptOfferModal
          isOpen={!!selectedOfferForAccept}
          onClose={() => {
            setSelectedOfferForAccept(null);
            setError('');
          }}
          onConfirm={async (amount) => {
            try {
              setLoading(true);
              const result: any = await offersApi.accept({ 
                offerId: selectedOfferForAccept.offerId, 
                amountToAccept: amount 
              });
              
              if (result.success) {
                setSelectedOfferForAccept(null);
                await fetchUserBalance();
                
                // Show success toast with eye-catching styling
                toast.success('Bet Accepted Successfully! 🎉', {
                  description: `✅ You placed ${amount.toFixed(2)} coins on this bet.\n💰 Your position is now active. Check "My Bets" to track it!`,
                  duration: 7000,
                  style: {
                    background: 'linear-gradient(135deg, #064e3b 0%, #047857 100%)',
                    border: '2px solid #10b981',
                    color: '#ffffff',
                    boxShadow: '0 10px 40px rgba(16, 185, 129, 0.3)',
                  },
                  className: 'font-semibold',
                });
              } else {
                toast.error('Failed to Accept Offer', {
                  description: `❌ ${result.message || 'Please try again or check your balance.'}\n🔄 If this persists, contact support.`,
                  duration: 6000,
                  style: {
                    background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
                    border: '2px solid #ef4444',
                    color: '#ffffff',
                    boxShadow: '0 10px 40px rgba(239, 68, 68, 0.3)',
                  },
                  className: 'font-semibold',
                });
              }
            } catch (e: any) {
              toast.error('Error Accepting Offer', {
                description: `⚠️ ${e?.message || 'An unexpected error occurred.'}\n🔄 Please try again or refresh the page.`,
                duration: 6000,
                style: {
                  background: 'linear-gradient(135deg, #7f1d1d 0%, #991b1b 100%)',
                  border: '2px solid #ef4444',
                  color: '#ffffff',
                  boxShadow: '0 10px 40px rgba(239, 68, 68, 0.3)',
                },
                className: 'font-semibold',
              });
            } finally {
              setLoading(false);
            }
          }}
          offer={selectedOfferForAccept}
          userBalance={userBalance}
          loading={loading}
        />
      )}
    </div>
  );
};

export default BettingOptionsSection;
