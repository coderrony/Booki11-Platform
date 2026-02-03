/**
 * Admin Transfer Charge Cards
 * Shows how much transfer charges have been collected from users
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins, TrendingUp } from 'lucide-react';

interface TransferChargeData {
  currentMonthCharges: number;
  totalCharges: number;
  currency: string;
}

export function AdminTransferChargeCards() {
  const [data, setData] = useState<TransferChargeData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransferChargeData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchTransferChargeData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchTransferChargeData = async () => {
    try {
      const response = await fetch('/api/admin/transfer-charges');
      const result = await response.json();

      if (result.success) {
        setData(result.data);
      }
    } catch (err) {
      console.error('Error fetching transfer charge data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
        {[1, 2].map(i => (
          <Card key={i} className="bg-slate-900 animate-pulse">
            <CardContent className="p-4 sm:p-6">
              <div className="h-12 sm:h-16 bg-slate-700 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="grid gap-3 sm:gap-4 sm:grid-cols-2">
      {/* Current Month Charges */}
      <Card className="bg-gradient-to-br from-yellow-950/40 to-slate-900 border-yellow-600 hover:shadow-xl transition-shadow">
        <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>This Month Platform Charges</span>
            <TrendingUp className="h-4 w-4 text-yellow-400" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-2xl sm:text-3xl font-bold text-yellow-400">
            {data.currentMonthCharges.toLocaleString()} coins
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1 sm:mt-2">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
          <p className="text-[10px] sm:text-xs text-yellow-500/70 mt-1">
            Coin Transfers + P2P Sell Orders
          </p>
        </CardContent>
      </Card>

      {/* Total Charges */}
      <Card className="bg-gradient-to-br from-orange-950/40 to-slate-900 border-orange-600 hover:shadow-xl transition-shadow">
        <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Total Platform Charges</span>
            <Coins className="h-4 w-4 text-orange-400" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-2xl sm:text-3xl font-bold text-orange-400">
            {data.totalCharges.toLocaleString()} coins
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1 sm:mt-2">
            All-time charges collected
          </p>
          <p className="text-[10px] sm:text-xs text-orange-500/70 mt-1">
            Transfers + P2P Trading Revenue
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

