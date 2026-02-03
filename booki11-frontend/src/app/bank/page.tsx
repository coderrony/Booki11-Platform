
'use client';
import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wallet, ArrowRightLeft, Users, TrendingUp } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import TransferCoinsSection from '@/components/BankSection/TransferCoinsSection';
import P2PTradingSection from '@/components/BankSection/P2PTradingSection';
import { io, Socket } from 'socket.io-client';

type BankSection = 'overview' | 'transfer' | 'p2p';

interface BankStats {
  totalTransfers: number;
  totalP2PTrades: number;
  coinsTraded: number;
  successRate: number;
}

export default function BankPage() {
  const [activeSection, setActiveSection] = useState<BankSection>('overview');
  const [balance, setBalance] = useState<number>(0);
  const [lockedBalance, setLockedBalance] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<BankStats>({
    totalTransfers: 0,
    totalP2PTrades: 0,
    coinsTraded: 0,
    successRate: 0
  });
  const [statsLoading, setStatsLoading] = useState(true);
  const [, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();

  const fetchBalance = useCallback(async () => {
    try {
      setLoading(true);
      const data = await walletApi.getBalance() as any;
      if (data.success) {
        setBalance(data.data.balance || 0);
        setLockedBalance(data.data.lockedBalance || 0);
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchBalance();
      fetchStats();
      
      const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
      newSocket.emit('join_user_room', user.id);
      // console.log(`[Bank] Socket connected, joined room: user_${user.id}`);
      
      newSocket.on('balance_updated', (data: any) => {
        // console.log(`[Bank] ⚡ Balance updated via socket:`, data);
        setBalance(data.balance);
        setLockedBalance(data.lockedBalance);
        
        // Force re-render
        setTimeout(() => {
          setBalance(data.balance);
          setLockedBalance(data.lockedBalance);
        }, 50);
      });
      
      setSocket(newSocket);
      
      // Listen for balance refresh events
      const handleBalanceRefresh = () => {
        // console.log('[Bank] Balance refresh requested');
        fetchBalance();
      };
      
      window.addEventListener('balance-refresh-needed', handleBalanceRefresh);
      
      return () => {
        newSocket.disconnect();
        window.removeEventListener('balance-refresh-needed', handleBalanceRefresh);
      };
    }
  }, [user, fetchBalance]);

  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const data = await walletApi.getBankStats() as any;
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setStatsLoading(false);
    }
  };

  const handleTransferComplete = () => {
    // Refresh balance and stats after successful transfer
    fetchBalance();
    fetchStats();
  };

  const renderContent = () => {
    switch (activeSection) {
      case 'transfer':
        return (
          <TransferCoinsSection 
            onBack={() => setActiveSection('overview')} 
            onTransferComplete={handleTransferComplete}
          />
        );
      case 'p2p':
        return <P2PTradingSection onBack={() => setActiveSection('overview')} />;
      default:
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-[#1a1f2e] border-[#2c3e50] hover:border-[#00d084] transition-colors cursor-pointer"
                    onClick={() => setActiveSection('transfer')}>
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-[#00d084] rounded-full flex items-center justify-center">
                      <ArrowRightLeft className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-[#00d084]">Transfer Coins</CardTitle>
                      <CardDescription className="text-gray-400">
                        Send coins to other Booki11 users
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-sm mb-4">
                    Transfer coins instantly to any Booki11 user using their email address. 
                    Secure OTP verification ensures safe transactions.
                  </p>
                  <Badge variant="outline" className="bg-[#2c3e50] border-[#00d084] text-[#00d084]">
                    Instant Transfer
                  </Badge>
                </CardContent>
              </Card>

              <Card className="bg-[#1a1f2e] border-[#2c3e50] hover:border-[#00d084] transition-colors cursor-pointer"
                    onClick={() => setActiveSection('p2p')}>
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 bg-[#00d084] rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-[#00d084]">P2P Trading</CardTitle>
                      <CardDescription className="text-gray-400">
                        Buy and sell coins with other users
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-300 text-sm mb-4">
                    Trade coins directly with other users. Create buy/sell orders 
                    and execute trades with secure escrow protection.
                  </p>
                  <Badge variant="outline" className="bg-[#2c3e50] border-[#00d084] text-[#00d084]">
                    Secure Trading
                  </Badge>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-[#1a1f2e] border-[#2c3e50]">
              <CardHeader>
                <CardTitle className="text-[#00d084] flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <TrendingUp className="w-5 h-5" />
                    <span>Quick Stats</span>
                  </div>
                  <span className="text-xs text-gray-400 font-normal">Last 7 Days</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <div className="text-center text-gray-400 py-8">Loading stats...</div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-3 bg-[#2c3e50]/50 rounded-lg">
                      <div className="text-2xl font-bold text-[#00d084]">{stats.totalTransfers}</div>
                      <div className="text-xs sm:text-sm text-gray-400 mt-1">Total Transfers</div>
                    </div>
                    <div className="text-center p-3 bg-[#2c3e50]/50 rounded-lg">
                      <div className="text-2xl font-bold text-[#00d084]">{stats.totalP2PTrades}</div>
                      <div className="text-xs sm:text-sm text-gray-400 mt-1">P2P Trades</div>
                    </div>
                    <div className="text-center p-3 bg-[#2c3e50]/50 rounded-lg">
                      <div className="text-2xl font-bold text-[#00d084]">{stats.coinsTraded}</div>
                      <div className="text-xs sm:text-sm text-gray-400 mt-1">Coins Traded</div>
                    </div>
                    <div className="text-center p-3 bg-[#2c3e50]/50 rounded-lg">
                      <div className="text-2xl font-bold text-[#00d084]">{stats.successRate}%</div>
                      <div className="text-xs sm:text-sm text-gray-400 mt-1">Success Rate</div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

          </div>
        );
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#00d084] mb-2">Bank</h1>
            <p className="text-gray-400">Manage your coins, transfers, and P2P trading</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <Card className="bg-gradient-to-br from-green-950/40 to-slate-900 border-green-600/30 min-w-[200px]">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-[#00d084] rounded-full flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-400">Available Balance</div>
                    <div className="text-xl font-bold text-[#00d084]">
                      {loading ? '...' : `${balance.toFixed(2)} Coins`}
                    </div>
                    <div className="text-xs text-green-600 mt-1">For betting & transfers</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            {lockedBalance > 0 && lockedBalance < 999999 && (
              <Card className="bg-gradient-to-br from-yellow-950/40 to-slate-900 border-yellow-600/30 min-w-[200px]">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-yellow-600 rounded-full flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-400">Locked Balance</div>
                    <div className="text-xl font-bold text-yellow-400">
                      {loading ? '...' : `${lockedBalance.toFixed(2)} Coins`}
                    </div>
                    <div className="text-xs text-yellow-600 mt-1">In P2P Orders</div>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}
          </div>
        </div>
      </div>

      {renderContent()}
    </div>
  );
}
