'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Loader2, XCircle, Search, RefreshCw, Eye, CheckCircle, AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';

interface P2PTrade {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  coinAmount: number;
  pricePerCoin: number;
  totalAmount: number;
  paymentMethod: string;
  paymentDetails: any;
  status: string;
  createdAt: string;
  buyer: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  seller: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  order: any;
}

const ITEMS_PER_PAGE = 20;

export function P2PTradesTable() {
  const [trades, setTrades] = useState<P2PTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  
  const [cancelDialog, setCancelDialog] = useState(false);
  const [settleDialog, setSettleDialog] = useState(false);
  const [detailsDialog, setDetailsDialog] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<P2PTrade | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [settleReason, setSettleReason] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchTrades();
  }, []);

  const fetchTrades = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/p2p/trades?limit=500');
      const result = await response.json();
      
      if (result.success) {
        setTrades(result.data.trades);
      }
    } catch (error) {
      console.error('Failed to fetch trades:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelTrade = async () => {
    if (!selectedTrade) return;

    try {
      setProcessing(true);
      const response = await fetch(`/api/admin/p2p/trades/${selectedTrade.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason })
      });

      const result = await response.json();
      if (result.success) {
        setCancelDialog(false);
        setSelectedTrade(null);
        setCancelReason('');
        fetchTrades();
      }
    } catch (error) {
      console.error('Failed to cancel trade:', error);
    } finally {
      setProcessing(false);
    }
  };

  const handleSettleTrade = async () => {
    if (!selectedTrade || !settleReason) return;

    try {
      setProcessing(true);
      // Buyer is always the winner (buyer gets the coins)
      const response = await fetch(`/api/admin/p2p/trades/${selectedTrade.id}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          winnerId: selectedTrade.buyerId, // Always award to buyer
          reason: settleReason 
        })
      });

      const result = await response.json();
      if (result.success) {
        setSettleDialog(false);
        setSelectedTrade(null);
        setSettleReason('');
        fetchTrades();
      }
    } catch (error) {
      console.error('Failed to settle trade:', error);
    } finally {
      setProcessing(false);
    }
  };

  const filteredTrades = trades.filter(trade =>
    trade.buyer.email.toLowerCase().includes(filter.toLowerCase()) ||
    trade.seller.email.toLowerCase().includes(filter.toLowerCase()) ||
    trade.id.toLowerCase().includes(filter.toLowerCase()) ||
    trade.orderId.toLowerCase().includes(filter.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredTrades.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentTrades = filteredTrades.slice(startIndex, endIndex);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return 'border-green-600 text-green-600';
      case 'PENDING_PAYMENT': return 'border-yellow-600 text-yellow-600';
      case 'PAYMENT_SENT': return 'border-blue-600 text-blue-600';
      case 'CANCELLED': return 'border-red-600 text-red-600';
      default: return 'border-gray-600 text-gray-600';
    }
  };

  if (loading) {
    return (
      <Card className="bg-slate-900">
        <CardContent className="py-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="bg-slate-900">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-white">P2P Trades Management ({filteredTrades.length})</CardTitle>
            <Button onClick={fetchTrades} size="sm" className="bg-blue-600 hover:bg-blue-700">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by email, Trade ID, or Order ID..."
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">
              💡 Users can copy Order ID from their trades and paste here to search
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Order ID</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Buyer</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Seller</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Amount</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Total</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Status</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Date</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentTrades.map((trade) => (
                  <tr key={trade.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-3">
                      <div className="flex flex-col gap-1">
                        <span className="text-white text-xs font-mono font-semibold">
                          {trade.orderId.substring(0, 12)}...
                        </span>
                        <span className="text-[10px] text-gray-600">
                          Trade: {trade.id.substring(0, 8)}
                        </span>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="text-white text-sm">
                        {trade.buyer.firstName} {trade.buyer.lastName}
                      </div>
                      <div className="text-xs text-gray-400">{trade.buyer.email}</div>
                    </td>
                    <td className="p-3">
                      <div className="text-white text-sm">
                        {trade.seller.firstName} {trade.seller.lastName}
                      </div>
                      <div className="text-xs text-gray-400">{trade.seller.email}</div>
                    </td>
                    <td className="p-3 text-white">{trade.coinAmount} coins</td>
                    <td className="p-3 text-white">৳ {trade.totalAmount.toFixed(2)}</td>
                    <td className="p-3">
                      <Badge variant="outline" className={getStatusColor(trade.status)}>
                        {trade.status}
                      </Badge>
                    </td>
                    <td className="p-3 text-gray-400 text-sm">
                      {new Date(trade.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white"
                          onClick={() => {
                            setSelectedTrade(trade);
                            setDetailsDialog(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        {trade.status !== 'COMPLETED' && trade.status !== 'CANCELLED' && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-green-600 text-green-600 hover:bg-green-600 hover:text-white"
                              onClick={() => {
                                setSelectedTrade(trade);
                                setSettleDialog(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                              onClick={() => {
                                setSelectedTrade(trade);
                                setCancelDialog(true);
                              }}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTrades.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                No trades found
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-400">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredTrades.length)} of {filteredTrades.length} trades
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  size="sm"
                  variant="outline"
                  className="border-slate-700"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-white px-3">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  size="sm"
                  variant="outline"
                  className="border-slate-700"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Settlement Dialog */}
      <Dialog open={settleDialog} onOpenChange={setSettleDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="sticky top-0 bg-slate-900 pb-4 z-10">
            <DialogTitle className="text-green-400 flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Manually Settle P2P Trade
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Award coins to the correct party after dispute resolution
            </DialogDescription>
          </DialogHeader>
          
          {selectedTrade && (
            <div className="space-y-4 pb-4">
              <div className="bg-blue-900/20 border border-blue-600/30 p-3 rounded-lg">
                <p className="text-xs text-gray-400 mb-1">Order ID (Original Order)</p>
                <p className="text-blue-400 font-mono text-xs sm:text-sm font-semibold break-all">{selectedTrade.orderId}</p>
                <p className="text-xs text-gray-500 mt-1">Use this ID to track the original order</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-green-900/20 border border-green-600/30 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 mb-2">Buyer</p>
                  <p className="text-white font-semibold">{selectedTrade.buyer.firstName} {selectedTrade.buyer.lastName}</p>
                  <p className="text-xs text-gray-400">{selectedTrade.buyer.email}</p>
                  <p className="text-xs text-green-400 mt-2">ID: {selectedTrade.buyerId.substring(0, 12)}...</p>
                </div>
                <div className="bg-red-900/20 border border-red-600/30 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 mb-2">Seller</p>
                  <p className="text-white font-semibold">{selectedTrade.seller.firstName} {selectedTrade.seller.lastName}</p>
                  <p className="text-xs text-gray-400">{selectedTrade.seller.email}</p>
                  <p className="text-xs text-red-400 mt-2">ID: {selectedTrade.sellerId.substring(0, 12)}...</p>
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-lg">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Amount:</span>
                    <span className="text-white font-semibold">{selectedTrade.coinAmount} coins</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Total Value:</span>
                    <span className="text-blue-400">৳ {selectedTrade.totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Status:</span>
                    <Badge variant="outline" className={getStatusColor(selectedTrade.status)}>
                      {selectedTrade.status}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Payment:</span>
                    <span className="text-white text-xs">{selectedTrade.paymentMethod}</span>
                  </div>
                </div>
              </div>

              <div className="bg-green-900/20 border border-green-600/30 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-400" />
                  <span className="text-green-400 font-semibold">Coins Will Be Awarded To:</span>
                </div>
                <div className="bg-slate-800 p-3 rounded-lg">
                  <p className="text-white font-semibold text-lg">👤 {selectedTrade.buyer.firstName} {selectedTrade.buyer.lastName}</p>
                  <p className="text-gray-400 text-sm">{selectedTrade.buyer.email}</p>
                  <p className="text-green-400 text-xs mt-2">✓ Buyer (Automatic)</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-400 mb-2 block">Settlement Reason *</label>
                  <Input
                    placeholder="Enter detailed reason for settlement decision..."
                    value={settleReason}
                    onChange={(e) => setSettleReason(e.target.value)}
                    className="bg-slate-800 border-slate-700 text-white"
                  />
                </div>
              </div>

              <div className="bg-blue-900/20 border border-blue-600/30 p-2 sm:p-3 rounded-lg">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-blue-400 mt-0.5 flex-shrink-0" />
                  <div className="text-blue-300 text-[10px] sm:text-xs space-y-1">
                    <p className="font-semibold">Automatic Settlement Actions:</p>
                    <ul className="list-disc list-inside space-y-0.5 leading-relaxed">
                      <li>{selectedTrade.coinAmount} coins → <strong>Buyer</strong></li>
                      <li>Seller charge deducted automatically</li>
                      <li>Green message → Buyer</li>
                      <li>Red message → Seller</li>
                      <li>Real-time balance updates</li>
                      <li>Charge → Platform Revenue</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="sticky bottom-0 bg-slate-900 pt-4 flex flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setSettleDialog(false);
                setSelectedTrade(null);
                setSettleReason('');
              }}
              disabled={processing}
              className="w-full sm:w-auto border-slate-700 text-gray-300"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSettleTrade}
              disabled={processing || !settleReason}
              className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white"
            >
              {processing ? 'Settling...' : `Award ${selectedTrade?.coinAmount} Coins to Buyer`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Trade Details Dialog */}
      <Dialog open={detailsDialog} onOpenChange={setDetailsDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-blue-400">Trade Details</DialogTitle>
          </DialogHeader>
          
          {selectedTrade && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-slate-800 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">Buyer</p>
                  <p className="text-white font-semibold">{selectedTrade.buyer.firstName} {selectedTrade.buyer.lastName}</p>
                  <p className="text-xs text-gray-400">{selectedTrade.buyer.email}</p>
                </div>
                <div className="bg-slate-800 p-3 rounded-lg">
                  <p className="text-xs text-gray-400 mb-1">Seller</p>
                  <p className="text-white font-semibold">{selectedTrade.seller.firstName} {selectedTrade.seller.lastName}</p>
                  <p className="text-xs text-gray-400">{selectedTrade.seller.email}</p>
                </div>
              </div>

              <div className="bg-slate-800 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Order ID:</span>
                  <span className="text-blue-400 text-sm font-mono font-semibold">{selectedTrade.orderId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Trade ID:</span>
                  <span className="text-white text-sm font-mono">{selectedTrade.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Amount:</span>
                  <span className="text-white">{selectedTrade.coinAmount} coins</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Price:</span>
                  <span className="text-white">৳ {selectedTrade.pricePerCoin}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Total:</span>
                  <span className="text-blue-400 font-bold">৳ {selectedTrade.totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Payment:</span>
                  <span className="text-white">{selectedTrade.paymentMethod}</span>
                </div>
                {selectedTrade.paymentDetails?.accountNumber && (
                  <div className="flex justify-between">
                    <span className="text-gray-400">Account:</span>
                    <span className="text-white">{selectedTrade.paymentDetails.accountNumber}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-400">Status:</span>
                  <Badge variant="outline" className={getStatusColor(selectedTrade.status)}>
                    {selectedTrade.status}
                  </Badge>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              onClick={() => {
                setDetailsDialog(false);
                setSelectedTrade(null);
              }}
              className="bg-slate-700"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400">Cancel P2P Trade</DialogTitle>
            <DialogDescription className="text-gray-400">
              Cancel trade and refund locked balances to both parties
            </DialogDescription>
          </DialogHeader>
          
          {selectedTrade && (
            <div className="space-y-4">
              <div className="bg-slate-800 p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Buyer:</span>
                  <span className="text-white">{selectedTrade.buyer.email}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Seller:</span>
                  <span className="text-white">{selectedTrade.seller.email}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Amount:</span>
                  <span className="text-white">{selectedTrade.coinAmount} coins</span>
                </div>
              </div>

              <div>
                <label className="text-sm text-gray-400 mb-2 block">Cancellation Reason *</label>
                <Input
                  placeholder="Enter reason..."
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="bg-slate-800 border-slate-700 text-white"
                />
              </div>

              <div className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-lg">
                <p className="text-yellow-300 text-sm">
                  ⚠️ Both users will be notified and their locked balances refunded.
                </p>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialog(false);
                setSelectedTrade(null);
                setCancelReason('');
              }}
              disabled={processing}
              className="border-slate-700"
            >
              Close
            </Button>
            <Button
              onClick={handleCancelTrade}
              disabled={processing || !cancelReason}
              className="bg-red-600 hover:bg-red-700"
            >
              {processing ? 'Cancelling...' : 'Cancel & Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
