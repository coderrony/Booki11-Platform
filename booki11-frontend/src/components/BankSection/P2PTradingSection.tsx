'use client';
import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, TrendingUp, TrendingDown, CreditCard, MessageCircle } from 'lucide-react';
import Image from 'next/image';
import CreateP2POrderModal from './CreateP2POrderModal';
import P2POrdersList from './P2POrdersList';
import MyP2PTrades from './MyP2PTrades';
import PaymentMethodModal from './PaymentMethodModal';
import PaymentMethodsList from './PaymentMethodsList';
import PaymentInstruction from './PaymentInstruction';
import TimeFilter, { TimeFilterValue } from './TimeFilter';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import { io, Socket } from 'socket.io-client';

interface P2PTradingSectionProps {
  onBack: () => void;
}

type P2PTab = 'orders' | 'my-trades' | 'payment-methods';

export default function P2PTradingSection({ onBack }: P2PTradingSectionProps) {
  const [activeTab, setActiveTab] = useState<P2PTab>('orders');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showPaymentMethodModal, setShowPaymentMethodModal] = useState(false);
  const [orderType, setOrderType] = useState<'BUY' | 'SELL'>('BUY');
  const [timeFilter, setTimeFilter] = useState<TimeFilterValue>('24h');
  const [incompleteTradesCount, setIncompleteTradesCount] = useState(0);
  const { user } = useAuth();

  // Fetch incomplete trades count
  const fetchIncompleteTradesCount = useCallback(async () => {
    try {
      const data = await walletApi.getMyTrades({ limit: 100, offset: 0 }) as any;
      if (data.success) {
        // Filter trades that are incomplete (PENDING_PAYMENT or PAYMENT_SENT)
        const incompleteTrades = data.data.filter((trade: any) => 
          trade.status === 'PENDING_PAYMENT' || trade.status === 'PAYMENT_SENT'
        );
        setIncompleteTradesCount(incompleteTrades.length);
      }
    } catch (error) {
      console.error('Failed to fetch incomplete trades count:', error);
    }
  }, []);

  // Initial fetch and socket setup for real-time updates
  useEffect(() => {
    if (user) {
      fetchIncompleteTradesCount();

      const socket: Socket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
      socket.emit('join_user_room', user.id);

      // Listen for trade updates to refresh count
      socket.on('p2p:trade:update', () => {
        fetchIncompleteTradesCount();
      });

      socket.on('p2p:trade:new', () => {
        fetchIncompleteTradesCount();
      });

      socket.on('p2p:trade:completed', () => {
        fetchIncompleteTradesCount();
      });

      socket.on('p2p:trade:cancelled_by_admin', () => {
        fetchIncompleteTradesCount();
      });

      return () => {
        socket.disconnect();
      };
    }
  }, [user, fetchIncompleteTradesCount]);

  // Callback when trades are updated
  const handleTradesUpdate = useCallback((count: number) => {
    setIncompleteTradesCount(count);
  }, []);

  return (
    <div className="space-y-6">
      {/* Header - Mobile optimized */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center space-x-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="text-gray-400 hover:text-[#00d084] p-1">
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h2 className="text-lg sm:text-2xl font-bold text-[#00d084]">P2P Trading</h2>
            <p className="text-gray-400 text-xs sm:text-sm">Buy and sell coins with other users</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setShowCreateModal(true)}
            className="flex-1 sm:flex-none bg-[#00d084] hover:bg-[#00b874] text-white text-xs sm:text-sm py-2"
          >
            <Plus className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Create
          </Button>
          <Button
            onClick={() => setShowPaymentMethodModal(true)}
            variant="outline"
            className="flex-1 sm:flex-none border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white text-xs sm:text-sm py-2"
          >
            <CreditCard className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
            Payment
          </Button>
        </div>
      </div>

      {/* Telegram Support Card - Mobile optimized */}
      <Card className="bg-gradient-to-r from-blue-950/40 to-slate-900 border-blue-600/30">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
              <div className="bg-blue-500/20 p-2 rounded-lg flex-shrink-0">
                <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5 text-blue-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-white font-semibold text-sm sm:text-base">Need Help?</h3>
                <p className="text-gray-400 text-xs hidden sm:block">Contact via Telegram</p>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
              <div className="bg-white p-1 rounded hidden sm:block">
                <Image
                  src="/booki11-t-scanner.png"
                  alt="Telegram QR Code"
                  width={50}
                  height={50}
                  className="rounded"
                />
              </div>
              <a
                href="https://t.me/booki11support"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 bg-blue-500 hover:bg-blue-600 text-white px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg transition-colors text-xs sm:text-sm"
              >
                <MessageCircle className="w-3 h-3 sm:w-4 sm:h-4" />
                <span className="font-semibold">Support</span>
              </a>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Instructions */}
      <PaymentInstruction />

      {/* Tabs - Mobile-optimized segmented control */}
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as P2PTab)} className="w-full">
        <TabsList className="flex w-full rounded-xl bg-[#111827] border border-gray-700 p-1 gap-1">
          <TabsTrigger 
            value="orders"
            className="flex-1 rounded-lg text-xs sm:text-sm py-2.5 px-2 data-[state=active]:bg-[#00d084] data-[state=active]:text-gray-900 data-[state=active]:font-semibold text-gray-400 transition-all"
          >
            Orders
          </TabsTrigger>
          <TabsTrigger 
            value="my-trades"
            className="flex-1 rounded-lg text-xs sm:text-sm py-2.5 px-2 data-[state=active]:bg-[#00d084] data-[state=active]:text-gray-900 data-[state=active]:font-semibold text-gray-400 transition-all relative"
          >
            <span className="flex items-center justify-center gap-1.5">
              My Trades
              {incompleteTradesCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold text-white bg-red-500 rounded-full animate-pulse">
                  {incompleteTradesCount > 99 ? '99+' : incompleteTradesCount}
                </span>
              )}
            </span>
          </TabsTrigger>
          <TabsTrigger 
            value="payment-methods"
            className="flex-1 rounded-lg text-xs sm:text-sm py-2.5 px-2 data-[state=active]:bg-[#00d084] data-[state=active]:text-gray-900 data-[state=active]:font-semibold text-gray-400 transition-all"
          >
            Payments
          </TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="mt-6 space-y-4">
          {/* Filter and Buy/Sell Toggle Row */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex gap-2 flex-1 sm:flex-none">
              <Button
                variant={orderType === 'BUY' ? 'default' : 'outline'}
                onClick={() => setOrderType('BUY')}
                className={`flex-1 sm:flex-none ${orderType === 'BUY' 
                  ? 'bg-green-600 hover:bg-green-700 text-white' 
                  : 'border-green-600 text-green-600 hover:bg-green-600 hover:text-white'
                }`}
              >
                <TrendingUp className="w-4 h-4 mr-2" />
                Buy Orders
              </Button>
              <Button
                variant={orderType === 'SELL' ? 'default' : 'outline'}
                onClick={() => setOrderType('SELL')}
                className={`flex-1 sm:flex-none ${orderType === 'SELL' 
                  ? 'bg-red-600 hover:bg-red-700 text-white' 
                  : 'border-red-600 text-red-600 hover:bg-red-600 hover:text-white'
                }`}
              >
                <TrendingDown className="w-4 h-4 mr-2" />
                Sell Orders
              </Button>
            </div>
            <TimeFilter 
              value={timeFilter} 
              onChange={setTimeFilter}
              className="self-end sm:self-auto"
            />
          </div>
          <P2POrdersList orderType={orderType} timeFilter={timeFilter} />
        </TabsContent>

        <TabsContent value="my-trades" className="mt-6 space-y-4">
          {/* Filter for My Trades */}
          <div className="flex justify-end">
            <TimeFilter 
              value={timeFilter} 
              onChange={setTimeFilter}
            />
          </div>
          <MyP2PTrades 
            timeFilter={timeFilter} 
            onIncompleteCountChange={handleTradesUpdate}
          />
        </TabsContent>

        <TabsContent value="payment-methods" className="mt-6">
          <PaymentMethodsList />
        </TabsContent>
      </Tabs>

      {showCreateModal && (
        <CreateP2POrderModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
          }}
        />
      )}

      {showPaymentMethodModal && (
        <PaymentMethodModal
          onClose={() => setShowPaymentMethodModal(false)}
          onSuccess={() => {
            setShowPaymentMethodModal(false);
          }}
        />
      )}
    </div>
  );
}
