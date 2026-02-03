'use client';
import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, Clock, MessageCircle, ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import P2PChatComponent from './P2PChatComponent';
import { io, Socket } from 'socket.io-client';
import { TimeFilterValue, filterByDate } from './TimeFilter';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
  transactionToken?: string;
  role: 'buyer' | 'seller';
  buyer: {
    firstName: string;
    lastName: string;
  };
  seller: {
    firstName: string;
    lastName: string;
  };
  order: any;
  createdAt: string;
  completedAt?: string;
}

interface MyP2PTradesProps {
  timeFilter: TimeFilterValue;
  onIncompleteCountChange?: (count: number) => void;
}

const ITEMS_PER_PAGE = 10;

export default function MyP2PTrades({ timeFilter, onIncompleteCountChange }: MyP2PTradesProps) {
  const [trades, setTrades] = useState<P2PTrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTrade, setSelectedTrade] = useState<P2PTrade | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();

  // Modal state
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingTradeId, setPendingTradeId] = useState<string | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  useEffect(() => {
    fetchTrades();
  }, []);

  // Reset page when timeFilter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [timeFilter]);

  // Socket.io for real-time trade updates
  useEffect(() => {
    if (!user) return;

    const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
    
    // Join user's trade room
    newSocket.emit('join_user_room', user.id);

    // Listen for trade status updates
    newSocket.on('p2p:trade:update', (data: { tradeId: string; status: string }) => {
      setTrades(prev => prev.map(trade => 
        trade.id === data.tradeId ? { ...trade, status: data.status } : trade
      ));
      // Also update selected trade if it's open
      setSelectedTrade(prevSelected => 
        prevSelected?.id === data.tradeId ? { ...prevSelected, status: data.status } : prevSelected
      );
    });

    // Listen for trade completion
    newSocket.on('p2p:trade:completed', (data: { tradeId: string }) => {
      setTrades(prev => prev.map(trade => 
        trade.id === data.tradeId ? { ...trade, status: 'COMPLETED' } : trade
      ));
      // Also update selected trade if it's open
      setSelectedTrade(prevSelected => 
        prevSelected?.id === data.tradeId ? { ...prevSelected, status: 'COMPLETED' } : prevSelected
      );
    });

    // Listen for new trades (if user is order creator)
    newSocket.on('p2p:trade:new', (data: P2PTrade) => {
      if (data.buyerId === user.id || data.sellerId === user.id) {
        setTrades(prev => [data, ...prev]);
      }
    });

    // CRITICAL: Listen for admin trade cancellations
    newSocket.on('p2p:trade:cancelled_by_admin', (data: { tradeId: string }) => {
      setTrades(prev => prev.filter(trade => trade.id !== data.tradeId));
      // Refresh trades to ensure sync
      setTimeout(() => {
        fetchTrades();
      }, 500);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user]);

  // Report incomplete count to parent whenever trades change
  useEffect(() => {
    if (onIncompleteCountChange) {
      const incompleteCount = trades.filter(trade => 
        trade.status === 'PENDING_PAYMENT' || trade.status === 'PAYMENT_SENT'
      ).length;
      onIncompleteCountChange(incompleteCount);
    }
  }, [trades, onIncompleteCountChange]);

  const fetchTrades = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await walletApi.getMyTrades({ limit: 100, offset: 0 }) as any;

      if (data.success) {
        const activeTrades = data.data.filter((trade: P2PTrade) => trade.status !== 'COMPLETED');
        setTrades(activeTrades);
      } else {
        setError(data.message || 'Failed to fetch trades');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Filter trades by time
  const filteredTrades = useMemo(() => {
    return filterByDate(trades, timeFilter);
  }, [trades, timeFilter]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED':
        return 'border-green-600 text-green-600';
      case 'PENDING_PAYMENT':
        return 'border-yellow-600 text-yellow-600';
      case 'PAYMENT_SENT':
        return 'border-blue-600 text-blue-600';
      case 'CANCELLED':
        return 'border-red-600 text-red-600';
      default:
        return 'border-gray-600 text-gray-600';
    }
  };

  const handleAction = async (tradeId: string, action: 'confirm' | 'accept') => {
    try {
      const data = action === 'confirm' 
        ? await walletApi.confirmP2PPayment(tradeId)
        : await walletApi.acceptP2PPayment(tradeId) as any;

      if (data.success) {
        // CRITICAL: Trigger balance refresh immediately
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        // Wait for backend to process
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Trigger another refresh after processing
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        fetchTrades();
      } else {
        setError(data.message || `Failed to ${action} payment`);
      }
    } catch {
      setError('Network error. Please try again.');
    }
  };

  const handleAcceptConfirm = () => {
    if (pendingTradeId) {
      handleAction(pendingTradeId, "accept");
      setConfirmOpen(false);
      setPendingTradeId(null);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00d084] mx-auto mb-4"></div>
        <div className="text-gray-400">Loading trades...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-400">{error}</div>
        <Button onClick={fetchTrades} className="mt-4 bg-[#00d084] hover:bg-[#00b874] text-white">
          Retry
        </Button>
      </div>
    );
  }

  if (filteredTrades.length === 0) {
    return (
      <div className="text-center py-8">
        <div className="text-gray-400">
          {trades.length > 0 
            ? 'No trades found for this time period. Try changing the filter.'
            : 'No trades found'}
        </div>
      </div>
    );
  }

  if (selectedTrade) {
    return (
      <div className="space-y-4">
        <div className="flex items-center space-x-4 mb-4">
          <Button
            onClick={() => setSelectedTrade(null)}
            variant="outline"
            className="border-[#2c3e50] text-black hover:text-white cursor-pointer hover:bg-[#2c3e50]"
          >
            ← Back to Trades
          </Button>
          <h3 className="text-lg font-semibold text-[#00d084]">Trade Chat</h3>
        </div>
        <Card className="bg-[#1a1f2e] border-[#2c3e50]">
          <P2PChatComponent trade={selectedTrade} />
        </Card>
      </div>
    );
  }

  // Pagination
  const totalPages = Math.ceil(filteredTrades.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentTrades = filteredTrades.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  const copyOrderId = (orderId: string) => {
    navigator.clipboard.writeText(orderId);
    setCopiedOrderId(orderId);
    setTimeout(() => setCopiedOrderId(null), 2000);
  };

  return (
    <div className="space-y-4">
      {currentTrades.map((trade) => (
        <Card 
          key={trade.id} 
          className="bg-[#1a1f2e] border-[#2c3e50] hover:border-[#00d084] transition-all cursor-pointer"
          onClick={() => setSelectedTrade(trade)}
        >
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
                <Badge 
                  variant="outline" 
                  className={`w-fit ${trade.role === 'buyer' 
                    ? 'border-green-600 text-green-600' 
                    : 'border-red-600 text-red-600'
                  }`}
                >
                  {trade.role.toUpperCase()}
                </Badge>
                <Badge variant="outline" className={`w-fit ${getStatusColor(trade.status)}`}>
                  {trade.status.replace('_', ' ')}
                </Badge>
                <div className="flex items-center space-x-2 text-gray-400 text-sm">
                  <User className="w-4 h-4" />
                  <span>
                    {trade.role === 'buyer' 
                      ? `${trade.seller.firstName} ${trade.seller.lastName}`
                      : `${trade.buyer.firstName} ${trade.buyer.lastName}`
                    }
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-gray-400 text-sm">
                  <Clock className="w-4 h-4" />
                  <span>{new Date(trade.createdAt).toLocaleDateString()}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    copyOrderId(trade.orderId);
                  }}
                  className="mt-2 flex items-center gap-2 px-2 py-1 bg-slate-800/50 hover:bg-slate-700 rounded transition-all"
                >
                  {copiedOrderId === trade.orderId ? (
                    <>
                      <Check className="w-3 h-3 text-green-400" />
                      <span className="text-green-400 text-xs">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-gray-500" />
                      <span className="text-gray-500 text-xs font-mono">ID: {trade.orderId.substring(0, 10)}...</span>
                    </>
                  )}
                </button>
              </div>
              <div className="flex flex-col space-y-2 sm:flex-row sm:space-y-0 sm:space-x-2" onClick={(e) => e.stopPropagation()}>
                {trade.status === 'PENDING_PAYMENT' && trade.role === 'buyer' && (
                  <Button
                     onClick={(e) => {
                       e.stopPropagation();
                       setSelectedTrade(trade);
                     }}
                    className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white text-sm"
                  >
                    Complete Trade
                  </Button>
                )}
                {trade.status === 'PAYMENT_SENT' && trade.role === 'seller' && (
                  <Button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPendingTradeId(trade.id);
                      setConfirmOpen(true);
                    }}
                    className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white text-sm cursor-pointer"
                  >
                    Payment Received
                  </Button>
                )}
                <Button 
                  variant="outline" 
                  className="w-full sm:w-auto relative border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white cursor-pointer text-sm group"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedTrade(trade);
                  }}
                >
                  <div className="relative flex items-center">
                    <MessageCircle className="w-4 h-4 mr-1 group-hover:animate-bounce" />
                    <span>Message</span>
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  </div>
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div>
                <div className="text-sm text-gray-400">Amount</div>
                <div className="text-lg font-bold text-[#00d084]">{trade.coinAmount} Coins</div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Price per Coin</div>
                <div className="text-lg font-bold text-[#00d084]">৳ {trade.pricePerCoin}</div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Total Value</div>
                <div className="text-lg font-bold text-[#00d084]">৳ {Number(trade.totalAmount).toFixed(2)}</div>
              </div>
              <div>
                <div className="text-sm text-gray-400">Payment Method</div>
                <div className="flex items-center space-x-1">
          
                  <span className="text-[#00d084] font-medium">
                    {trade.paymentMethod.replace('_', ' ').toUpperCase()} - {trade.paymentDetails.accountNumber}
                  </span>
                 
                </div>
              </div>
            </div>

            {trade.completedAt && (
              <div className="text-sm text-gray-400">
                Completed on {new Date(trade.completedAt).toLocaleDateString()}
              </div>
            )}
          </CardContent>
        </Card>
      ))}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 px-4">
          <div className="text-sm text-gray-400 text-center sm:text-left">
            Showing {startIndex + 1}-{Math.min(endIndex, filteredTrades.length)} of {filteredTrades.length} trades
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handlePreviousPage}
              disabled={currentPage === 1}
              variant="outline"
              size="sm"
              className="border-[#2c3e50] text-gray-400 hover:bg-[#2c3e50] disabled:opacity-50"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <span className="text-white font-semibold px-3 text-sm">
              {currentPage} / {totalPages}
            </span>
            <Button
              onClick={handleNextPage}
              disabled={currentPage === totalPages}
              variant="outline"
              size="sm"
              className="border-[#2c3e50] text-gray-400 hover:bg-[#2c3e50] disabled:opacity-50"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

    {/* Confirmation Dialog */}
    <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
      <DialogContent className="bg-[#1a1f2e] border-[#2c3e50] text-white max-w-sm sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-green-400 text-xl">Confirm Payment Acceptance</DialogTitle>
          <DialogDescription className="space-y-3 text-sm leading-relaxed font-noto-bengali">
            <p className="text-gray-300">আপনি কি নিশ্চিত যে আপনি এই পেমেন্ট গ্রহণ করেছেন?</p>
            <div className="bg-red-900/20 border border-red-600/30 p-3 rounded-lg">
              <p className="text-red-400 font-medium">
                ⚠️ ক্রেতা পেমেন্ট সম্পন্ন করেছে নিশ্চিত করেছে।  
                পেমেন্ট পাওয়ার ১০ থেকে ৩০ মিনিট এর মধ্যে অবশ্যই{" "} 
                <strong>&quot;Payment Received&quot;</strong> ক্লিক করুন,  
                না হলে আপনার অ্যাকাউন্ট স্থগিত হতে পারে।
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex justify-end gap-2">
          <Button 
            variant="outline" 
            onClick={() => setConfirmOpen(false)}
            className="border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
          >
            Cancel
          </Button>
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={handleAcceptConfirm}
          >
            Confirm Payment Received
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    </div>
  );
}
