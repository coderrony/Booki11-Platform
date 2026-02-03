/**
 * Re-settlement Interface Component
 * Allows searching bet offers by ID and executing re-settlement
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import {
  Search,
  AlertTriangle,
  Users,
  CheckCircle,
  Loader2,
  RotateCcw,
  DollarSign,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

interface OfferLeg {
  id: string;
  makerUserId: string;
  takerUserId: string;
  amount: number;
  winnerId: string | null;
  loserId: string | null;
  actualValue: number | null;
  status: string; // 'live' | 'settled' | 'cancelled' | 'refunded'
  makerTeamId: number | null; // For Match Winner
  takerTeamId: number | null; // For Match Winner
  maker: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    wallet: { balance: number };
  };
  taker: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    wallet: { balance: number };
  };
}

interface OfferData {
  id: string;
  publicId: string;
  optionKey: string;
  side: string;
  expectedValue: number;
  amountTotal: number;
  amountOpen: number;
  innings: number;
  fixtureId: number;
  status: string;
  localteamName: string | null;
  visitorteamName: string | null;
  localteamId: number | null;
  visitorteamId: number | null;
  makerTeamId: number | null; // For Match Winner: team ID maker bet on
  takerTeamId: number | null; // For Match Winner: team ID taker bet on
  acceptLegs: OfferLeg[];
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    wallet: { balance: number };
  };
}

export function ReSettlementInterface() {
  const [offerId, setOfferId] = useState('');
  const [correctOutcome, setCorrectOutcome] = useState('');
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [searching, setSearching] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [refunding, setRefunding] = useState(false);
  const [offerData, setOfferData] = useState<OfferData | null>(null);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [showRefundDialog, setShowRefundDialog] = useState(false);

  // Format option name for display
  const formatOptionName = (optionKey: string): string => {
    return optionKey
      .replace(/_/g, ' ')
      .replace(/TOTAL/g, 'Total')
      .replace(/OVER/g, 'Over')
      .replace(/UNDER/g, 'Under')
      .replace(/EXACTLY/g, 'Exactly')
      .replace(/ODD/g, 'Odd')
      .replace(/EVEN/g, 'Even')
      .replace(/RUNS/g, 'Runs')
      .replace(/WICKETS/g, 'Wickets')
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const handleSearch = async () => {
    if (!offerId.trim()) {
      toast.error('Validation Error', {
        description: 'Please enter an Offer ID'
      });
      return;
    }

    setSearching(true);
    try {
      // Call through our API proxy to avoid CORS and add authentication
      const response = await fetch(`/api/backend-proxy/re-settlement/preview/${offerId.trim()}`);

      const data = await response.json();

      // console.log('[Re-settlement] API Response:', {
      //   success: data.success,
      //   totalLegs: data.data?.totalLegsCount,
      //   settledLegs: data.data?.settledLegsCount,
      //   acceptLegsLength: data.data?.offer?.acceptLegs?.length,
      //   acceptLegs: data.data?.offer?.acceptLegs,
      // });

      if (data.success) {
        setOfferData(data.data.offer);
        toast.success('Offer Found!', {
          description: `Found ${data.data.totalLegsCount} total legs (${data.data.settledLegsCount} settled)`
        });
      } else {
        toast.error('Offer Not Found', {
          description: data.message || 'Unable to find this offer'
        });
        setOfferData(null);
      }
    } catch (error) {
      console.error('Error searching offer:', error);
      toast.error('Search Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setSearching(false);
    }
  };

  const handleExecute = () => {
    // Check if this is a Match Winner option
    const isMatchWinner = offerData?.optionKey === 'MATCH_WINNER';

    if (isMatchWinner) {
      // For Match Winner, validate team selection
      if (!selectedTeamId) {
        toast.error('Validation Error', {
          description: 'Please select the winning team'
        });
        return;
      }
    } else {
      // For other options, validate outcome value
      if (!correctOutcome.trim()) {
        toast.error('Validation Error', {
          description: 'Please enter the correct outcome value'
        });
        return;
      }
    }

    setShowConfirmDialog(true);
  };

  const confirmExecute = async () => {
    setExecuting(true);
    try {
      // Determine the correct outcome value based on option type
      const isMatchWinner = offerData?.optionKey === 'MATCH_WINNER';
      const outcomeValue = isMatchWinner ? Number(selectedTeamId) : Number(correctOutcome);

      // Call through our API proxy
      const response = await fetch('/api/backend-proxy/re-settlement/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: offerData!.id,
          correctOutcome: outcomeValue,
          reason: reason.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const recovered = data.data?.totalRecovered || 0;
        const distributed = data.data?.totalDistributed || 0;
        
        toast.success('Re-settlement Complete!', {
          description: `Recovered: $${recovered.toFixed(2)}, Distributed: $${distributed.toFixed(2)}`,
          duration: 5000,
        });

        // Reset form
        setOfferId('');
        setCorrectOutcome('');
        setSelectedTeamId('');
        setReason('');
        setOfferData(null);
        setShowConfirmDialog(false);
      } else {
        toast.error('Re-settlement Failed', {
          description: data.message || 'Unable to execute re-settlement'
        });
      }
    } catch (error) {
      console.error('Error executing re-settlement:', error);
      toast.error('Execution Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setExecuting(false);
    }
  };

  const handleRefund = () => {
    setShowRefundDialog(true);
  };

  const confirmRefund = async () => {
    setRefunding(true);
    try {
      const response = await fetch('/api/backend-proxy/re-settlement/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          offerId: offerData!.id,
          reason: refundReason.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const totalRefunded = data.data?.totalRefunded || 0;
        const affectedUsers = data.data?.affectedUsers || 0;
        
        toast.success('Refund Complete!', {
          description: `Total refunded: $${totalRefunded.toFixed(2)} to ${affectedUsers} user(s)`,
          duration: 5000,
        });

        // Reset form
        setOfferId('');
        setCorrectOutcome('');
        setSelectedTeamId('');
        setReason('');
        setRefundReason('');
        setOfferData(null);
        setShowRefundDialog(false);
      } else {
        toast.error('Refund Failed', {
          description: data.message || 'Unable to execute refund'
        });
      }
    } catch (error) {
      console.error('Error executing refund:', error);
      toast.error('Refund Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setRefunding(false);
    }
  };

  // Calculate total refund amount for preview
  const calculateTotalRefund = (): number => {
    if (!offerData) return 0;
    
    let total = 0;
    
    // Sum up all leg amounts (both maker and taker stakes)
    for (const leg of offerData.acceptLegs) {
      total += Number(leg.amount) * 2; // Both maker and taker stake
    }
    
    // Add any open amount on the offer
    total += Number(offerData.amountTotal) - (offerData.acceptLegs.length > 0 
      ? offerData.acceptLegs.reduce((sum, leg) => sum + Number(leg.amount), 0) 
      : 0);
    
    return total;
  };

  return (
    <div className="space-y-6">
      {/* Info Banner */}
      <Card className="bg-yellow-500/10 border-yellow-500/30">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-yellow-100">Important: Re-settlement Process</h3>
              <p className="text-sm text-yellow-200/80">
                This tool corrects incorrectly settled bet offers by recovering funds from wrong winners 
                and redistributing to correct winners. <strong>Only recovers available balance</strong> - 
                if wrong winner spent the funds, partial recovery will occur.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Balance Note */}
      <Card className="bg-blue-500/10 border-blue-500/30">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <DollarSign className="w-5 h-5 text-blue-300 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="font-semibold text-blue-100">Balance Handling Notes</h3>
              <ul className="text-sm text-blue-200/80 list-disc pl-4 space-y-1">
                <li><strong>Re-settlement:</strong> For already settled bets, funds are in main balance (not locked). Recovery depends on available balance.</li>
                <li><strong>Full Refund:</strong> For live/unsettled bets, locked balance is released back. For settled bets, recovery from winner&apos;s balance is attempted.</li>
                <li><strong>Custom Odds:</strong> System handles different maker/taker stakes correctly using stored terms.</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Section */}
      <Card className="bg-slate-900">
        <CardHeader>
          <CardTitle className="text-slate-100 flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search Bet Offer
          </CardTitle>
          <CardDescription className="text-slate-400">
            Enter the offer ID to load bet details
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <Label htmlFor="offerId" className="text-slate-300">Offer ID</Label>
              <Input
                id="offerId"
                value={offerId}
                onChange={(e) => setOfferId(e.target.value)}
                placeholder="Enter offer ID (e.g., 58560862 or cm4abc123...)"
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleSearch}
                disabled={searching || !offerId.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                {searching ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Offer Details */}
      {offerData && (
        <>
          <Card className="bg-slate-900">
            <CardHeader>
              <CardTitle className="text-slate-100">Offer Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-slate-400">Public ID</p>
                  <p className="text-sm font-medium text-slate-100">{offerData.publicId}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-xs text-slate-400">Option</p>
                  <div className="flex items-center gap-2 mt-1">
                    <p className="text-sm font-medium text-slate-100">{formatOptionName(offerData.optionKey)}</p>
                    <Badge variant={offerData.side === 'OVER' ? 'default' : 'secondary'} className="bg-blue-500">
                      {offerData.side}
                    </Badge>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Expected Runs</p>
                  <p className="text-sm font-medium text-slate-100">{offerData.expectedValue}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Innings</p>
                  <p className="text-sm font-medium text-slate-100">{offerData.innings}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Amount</p>
                  <p className="text-sm font-medium text-green-400">${Number(offerData.amountTotal).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Total Legs</p>
                  <p className="text-sm font-medium text-slate-100">{offerData.acceptLegs.length}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Unique Users</p>
                  <p className="text-sm font-medium text-slate-100">
                    {(() => {
                      const allUserIds = new Set(
                        offerData.acceptLegs.flatMap(leg => [leg.makerUserId, leg.takerUserId])
                      );
                      return allUserIds.size;
                    })()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-400">Unique Takers</p>
                  <p className="text-sm font-medium text-slate-100">
                    {(() => {
                      const uniqueTakers = new Set(offerData.acceptLegs.map(leg => leg.takerUserId));
                      return uniqueTakers.size;
                    })()}
                  </p>
                </div>
              </div>

              {/* Leg Status Summary */}
              {offerData.acceptLegs.length > 0 && (
                <div className="mt-4 p-3 bg-slate-800/50 rounded-lg">
                  <p className="text-xs text-slate-400 mb-2">Leg Status Summary:</p>
                  <div className="flex flex-wrap gap-2">
                    {(() => {
                      const statusCounts: Record<string, number> = {};
                      offerData.acceptLegs.forEach(leg => {
                        const status = leg.status || 'unknown';
                        statusCounts[status] = (statusCounts[status] || 0) + 1;
                      });
                      return Object.entries(statusCounts).map(([status, count]) => (
                        <span 
                          key={status}
                          className={`text-xs px-2 py-1 rounded ${
                            status === 'settled' ? 'bg-green-600/30 text-green-300' :
                            status === 'live' || status === 'matched' ? 'bg-blue-600/30 text-blue-300' :
                            status === 'refunded' ? 'bg-orange-600/30 text-orange-300' :
                            status === 'cancelled' ? 'bg-gray-600/30 text-gray-300' :
                            'bg-slate-600/30 text-slate-300'
                          }`}
                        >
                          {status.toUpperCase()}: {count}
                        </span>
                      ));
                    })()}
                  </div>
                </div>
              )}

              {/* Match Winner Debug Info */}
              {offerData.optionKey === 'MATCH_WINNER' && (
                <div className="mt-4 p-3 bg-purple-900/30 border border-purple-500/30 rounded-lg">
                  <p className="text-xs text-purple-300 font-semibold mb-2">Match Winner Team IDs (Debug):</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    <div>
                      <span className="text-slate-400">Maker Team ID:</span>
                      <span className="text-purple-200 ml-1 font-mono">
                        {offerData.makerTeamId ?? 'NULL'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Taker Team ID:</span>
                      <span className="text-purple-200 ml-1 font-mono">
                        {offerData.takerTeamId ?? 'NULL'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Local Team:</span>
                      <span className="text-purple-200 ml-1 font-mono">
                        {offerData.localteamId ?? 'NULL'} ({offerData.localteamName || '-'})
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Visitor Team:</span>
                      <span className="text-purple-200 ml-1 font-mono">
                        {offerData.visitorteamId ?? 'NULL'} ({offerData.visitorteamName || '-'})
                      </span>
                    </div>
                  </div>
                  {(offerData.makerTeamId === null || offerData.makerTeamId === undefined) && (
                    <p className="text-red-400 text-xs mt-2">
                      ⚠️ Warning: makerTeamId is NULL. Re-settlement may not work correctly for this Match Winner bet.
                    </p>
                  )}
                </div>
              )}

              {/* Offer Creator Info */}
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-900/30 to-purple-900/30 border border-blue-500/30 rounded-lg">
                <h3 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-400" />
                  Offer Creator (Maker)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-xs text-slate-400">Name</p>
                    <p className="text-sm font-medium text-slate-100">
                      {offerData.user.firstName} {offerData.user.lastName}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Email</p>
                    <p className="text-sm font-medium text-slate-100">{offerData.user.email}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Current Balance</p>
                    <p className="text-sm font-medium text-green-400">
                      ${Number(offerData.user.wallet?.balance || 0).toFixed(2)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Unique Takers Info */}
              {(() => {
                const uniqueTakers = Array.from(
                  new Map(
                    offerData.acceptLegs.map(leg => [leg.takerUserId, leg.taker])
                  ).values()
                );
                
                return uniqueTakers.length > 0 && (
                  <div className="mt-4 p-4 bg-gradient-to-r from-purple-900/30 to-pink-900/30 border border-purple-500/30 rounded-lg">
                    <h3 className="text-sm font-semibold text-slate-100 mb-3 flex items-center gap-2">
                      <Users className="w-4 h-4 text-purple-400" />
                      Bet Acceptors (Takers) - {uniqueTakers.length} User{uniqueTakers.length > 1 ? 's' : ''}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {uniqueTakers.map((taker, index) => (
                        <div key={taker.id} className="p-3 bg-slate-800/50 rounded-lg">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium text-slate-100">
                                {index + 1}. {taker.firstName} {taker.lastName}
                              </p>
                              <p className="text-xs text-slate-400 mt-1">{taker.email}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-xs text-slate-400">Balance</p>
                              <p className="text-sm font-medium text-green-400">
                                ${Number(taker.wallet?.balance || 0).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Offer Status */}
              <div className="mt-4 flex items-center gap-2">
                <span className="text-xs text-slate-400">Offer Status:</span>
                <Badge 
                  className={
                    offerData.status === 'refunded' ? 'bg-orange-500' :
                    offerData.status === 'settled' ? 'bg-green-500' :
                    offerData.status === 'open' ? 'bg-blue-500' :
                    offerData.status === 'partially_filled' ? 'bg-yellow-500' :
                    'bg-gray-500'
                  }
                >
                  {offerData.status.toUpperCase()}
                </Badge>
                {Number(offerData.amountOpen || 0) > 0 && (
                  <span className="text-xs text-yellow-400 ml-2">
                    (Open: ${Number(offerData.amountOpen).toFixed(2)})
                  </span>
                )}
              </div>

              {/* Legs Table */}
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-slate-100 mb-3">All Matched Bets (Legs)</h3>
                <p className="text-xs text-slate-400 mb-3">
                  Each leg represents one matched bet between the Maker and a Taker
                </p>
                <div className="border border-slate-800 rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-slate-800/50">
                      <tr>
                        <th className="p-3 text-left text-xs text-slate-400">Maker</th>
                        <th className="p-3 text-left text-xs text-slate-400">Taker</th>
                        <th className="p-3 text-left text-xs text-slate-400">Amount</th>
                        <th className="p-3 text-left text-xs text-slate-400">Status</th>
                        <th className="p-3 text-left text-xs text-slate-400">Winner</th>
                        <th className="p-3 text-left text-xs text-slate-400">Balances</th>
                      </tr>
                    </thead>
                    <tbody>
                      {offerData.acceptLegs.map((leg) => (
                        <tr key={leg.id} className="border-t border-slate-800">
                          <td className="p-3">
                            <div>
                              <p className="text-sm text-slate-100">{leg.maker.firstName} {leg.maker.lastName}</p>
                              <p className="text-xs text-slate-400">{leg.maker.email}</p>
                            </div>
                          </td>
                          <td className="p-3">
                            <div>
                              <p className="text-sm text-slate-100">{leg.taker.firstName} {leg.taker.lastName}</p>
                              <p className="text-xs text-slate-400">{leg.taker.email}</p>
                            </div>
                          </td>
                          <td className="p-3">
                            <p className="text-sm font-medium text-green-400">${leg.amount}</p>
                          </td>
                          <td className="p-3">
                            <Badge 
                              className={
                                leg.status === 'settled' ? 'bg-green-600' :
                                leg.status === 'live' || leg.status === 'matched' ? 'bg-blue-600' :
                                leg.status === 'refunded' ? 'bg-orange-600' :
                                leg.status === 'cancelled' ? 'bg-gray-600' :
                                'bg-slate-600'
                              }
                            >
                              {leg.status?.toUpperCase() || 'UNKNOWN'}
                            </Badge>
                          </td>
                          <td className="p-3">
                            {leg.status === 'settled' ? (
                              leg.winnerId === leg.makerUserId ? (
                                <Badge className="bg-blue-500">Maker Won</Badge>
                              ) : (
                                <Badge className="bg-purple-500">Taker Won</Badge>
                              )
                            ) : (
                              <span className="text-xs text-slate-500">-</span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="text-xs space-y-1">
                              <p className="text-slate-400">
                                Maker: <span className="text-slate-100">${Number(leg.maker.wallet?.balance || 0).toFixed(2)}</span>
                              </p>
                              <p className="text-slate-400">
                                Taker: <span className="text-slate-100">${Number(leg.taker.wallet?.balance || 0).toFixed(2)}</span>
                              </p>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Re-settlement Form */}
          <Card className="bg-slate-900">
            <CardHeader>
              <CardTitle className="text-slate-100">Execute Re-settlement</CardTitle>
              <CardDescription className="text-slate-400">
                {offerData.optionKey === 'MATCH_WINNER' 
                  ? 'Select the winning team to recalculate settlement'
                  : 'Provide the correct outcome value to recalculate settlement'
                }
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {offerData.optionKey === 'MATCH_WINNER' ? (
                  // Match Winner: Team Selection
                  <div>
                    <Label htmlFor="winningTeam" className="text-slate-300">
                      Winning Team <span className="text-red-400">*</span>
                    </Label>
                    <select
                      id="winningTeam"
                      value={selectedTeamId}
                      onChange={(e) => setSelectedTeamId(e.target.value)}
                      className="w-full mt-2 bg-slate-800 border border-slate-700 text-slate-100 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select winning team...</option>
                      {offerData.localteamId && offerData.localteamName && (
                        <option value={offerData.localteamId}>
                          {offerData.localteamName} (Home Team)
                        </option>
                      )}
                      {offerData.visitorteamId && offerData.visitorteamName && (
                        <option value={offerData.visitorteamId}>
                          {offerData.visitorteamName} (Away Team)
                        </option>
                      )}
                    </select>
                    <p className="text-xs text-slate-400 mt-1">
                      Select the team that actually won the match
                    </p>
                  </div>
                ) : (
                  // Other Options: Numeric Value Input
                  <div>
                    <Label htmlFor="correctOutcome" className="text-slate-300">
                      Correct Outcome Value <span className="text-red-400">*</span>
                    </Label>
                    <Input
                      id="correctOutcome"
                      type="number"
                      value={correctOutcome}
                      onChange={(e) => setCorrectOutcome(e.target.value)}
                      placeholder="Enter actual runs/wickets value"
                      className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
                    />
                    <p className="text-xs text-slate-400 mt-1">
                      e.g., If team scored 45 runs, enter 45
                    </p>
                  </div>
                )}
                <div>
                  <Label htmlFor="reason" className="text-slate-300">
                    Reason (Optional)
                  </Label>
                  <Textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Explain why re-settlement is needed..."
                    className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-3 flex-wrap">
                <Button
                  onClick={handleExecute}
                  disabled={
                    executing || 
                    (offerData.optionKey === 'MATCH_WINNER' ? !selectedTeamId : !correctOutcome.trim())
                  }
                  className="bg-green-600 hover:bg-green-700 text-white transition-colors"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Execute Re-settlement
                </Button>
                <Button
                  onClick={handleRefund}
                  disabled={refunding || offerData.status === 'refunded'}
                  className="bg-orange-600 hover:bg-orange-700 text-white transition-colors disabled:bg-orange-600/50"
                  title={offerData.status === 'refunded' ? 'This offer has already been refunded' : 'Refund all stakes to participants'}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  {offerData.status === 'refunded' ? 'Already Refunded' : 'Full Refund'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setOfferData(null);
                    setOfferId('');
                    setCorrectOutcome('');
                    setSelectedTeamId('');
                    setReason('');
                    setRefundReason('');
                  }}
                  className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                >
                  Clear
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <DialogContent className="sm:max-w-md bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-yellow-500" />
              Confirm Re-settlement
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              This will adjust balances for all participants. Are you sure?
            </DialogDescription>
          </DialogHeader>

          {offerData && (
            <div className="space-y-3 py-4">
              <div className="bg-gray-700/50 rounded-lg p-3 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Offer ID:</span>
                  <span className="text-sm text-white font-mono">{offerData.publicId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Option:</span>
                  <span className="text-sm text-white">{formatOptionName(offerData.optionKey)} - {offerData.side}</span>
                </div>
                {offerData.optionKey !== 'MATCH_WINNER' && (
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-400">Expected Value:</span>
                    <span className="text-sm text-white">{offerData.expectedValue}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-gray-600 pt-2">
                  <span className="text-sm text-gray-400">
                    {offerData.optionKey === 'MATCH_WINNER' ? 'Winning Team:' : 'Correct Outcome:'}
                  </span>
                  <span className="text-sm font-bold text-green-400">
                    {offerData.optionKey === 'MATCH_WINNER' 
                      ? (() => {
                          const teamId = Number(selectedTeamId);
                          if (teamId === offerData.localteamId) return offerData.localteamName;
                          if (teamId === offerData.visitorteamId) return offerData.visitorteamName;
                          return 'Unknown Team';
                        })()
                      : correctOutcome
                    }
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Affected Legs:</span>
                  <span className="text-sm text-white">{offerData.acceptLegs.length}</span>
                </div>
              </div>

              <div className="bg-red-900/20 border border-red-500/30 rounded-lg p-3">
                <p className="text-red-300 text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="font-medium">Warning:</span> This action cannot be undone. Balances will be adjusted immediately.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowConfirmDialog(false)}
              className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
              disabled={executing}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmExecute}
              disabled={executing}
              className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white"
            >
              {executing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Confirm Re-settlement
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Refund Confirmation Dialog */}
      <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
        <DialogContent className="sm:max-w-lg bg-gray-800 border-gray-700">
          <DialogHeader>
            <DialogTitle className="text-white flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-orange-500" />
              Confirm Full Refund
            </DialogTitle>
            <DialogDescription className="text-gray-300">
              This will refund all stakes to both the offer creator and all acceptors.
            </DialogDescription>
          </DialogHeader>

          {offerData && (
            <div className="space-y-4 py-4">
              <div className="bg-gray-700/50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Offer ID:</span>
                  <span className="text-sm text-white font-mono">{offerData.publicId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Option:</span>
                  <span className="text-sm text-white">{formatOptionName(offerData.optionKey)} - {offerData.side}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-400">Total Legs:</span>
                  <span className="text-sm text-white">{offerData.acceptLegs.length}</span>
                </div>
                <div className="flex justify-between border-t border-gray-600 pt-2">
                  <span className="text-sm text-gray-400">Estimated Refund:</span>
                  <span className="text-sm font-bold text-orange-400 flex items-center gap-1">
                    <DollarSign className="w-4 h-4" />
                    {calculateTotalRefund().toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Affected Users Preview */}
              <div className="bg-gray-700/30 rounded-lg p-3">
                <h4 className="text-sm font-medium text-gray-300 mb-2">Affected Users:</h4>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  <div className="text-xs text-gray-400 flex justify-between">
                    <span>Creator: {offerData.user.firstName} {offerData.user.lastName}</span>
                    <span className="text-green-400">Will be refunded</span>
                  </div>
                  {(() => {
                    const uniqueTakers = Array.from(
                      new Map(
                        offerData.acceptLegs.map(leg => [leg.takerUserId, leg.taker])
                      ).values()
                    );
                    return uniqueTakers.map((taker, idx) => (
                      <div key={taker.id} className="text-xs text-gray-400 flex justify-between">
                        <span>Taker {idx + 1}: {taker.firstName} {taker.lastName}</span>
                        <span className="text-green-400">Will be refunded</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {/* Refund Reason */}
              <div>
                <Label htmlFor="refundReason" className="text-gray-300 text-sm">
                  Reason for Refund (Optional)
                </Label>
                <Textarea
                  id="refundReason"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Match abandoned, Technical issue, etc."
                  className="bg-gray-700 border-gray-600 text-white mt-1.5"
                  rows={2}
                />
              </div>

              <div className="bg-orange-900/20 border border-orange-500/30 rounded-lg p-3">
                <p className="text-orange-300 text-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>
                    <strong>Warning:</strong> This action will return all stakes to participants. 
                    For settled bets, funds will be recovered from the winner&apos;s balance if available. 
                    This action cannot be undone.
                  </span>
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setShowRefundDialog(false);
                setRefundReason('');
              }}
              className="border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
              disabled={refunding}
            >
              Cancel
            </Button>
            <Button
              onClick={confirmRefund}
              disabled={refunding}
              className="bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 text-white"
            >
              {refunding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing Refund...
                </>
              ) : (
                <>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Confirm Refund
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

