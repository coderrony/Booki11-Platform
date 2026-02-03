'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ShoppingCart, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react';

interface P2PStatsData {
  orders: {
    total: number;
    active: number;
    completed: number;
  };
  trades: {
    total: number;
    active: number;
    completed: number;
    pending: number;
  };
}

export function P2PStats() {
  const [stats, setStats] = useState<P2PStatsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/admin/p2p/stats');

      const result = await response.json();
      if (result.success) {
        setStats(result.data);
      }
    } catch (error) {
      console.error('Failed to fetch P2P stats:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        {[1,2,3,4].map(i => (
          <Card key={i} className="bg-slate-900 animate-pulse">
            <CardContent className="p-6">
              <div className="h-20 bg-slate-700 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Total Orders */}
      <Card className="bg-gradient-to-br from-blue-950/40 to-slate-900 border-blue-600">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Total Orders</span>
            <ShoppingCart className="h-4 w-4 text-blue-400" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-blue-400">
            {stats.orders.total}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {stats.orders.active} active, {stats.orders.completed} completed
          </p>
        </CardContent>
      </Card>

      {/* Active Trades */}
      <Card className="bg-gradient-to-br from-yellow-950/40 to-slate-900 border-yellow-600">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Active Trades</span>
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-yellow-400">
            {stats.trades.active}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            {stats.trades.pending} pending payment
          </p>
        </CardContent>
      </Card>

      {/* Completed Trades */}
      <Card className="bg-gradient-to-br from-green-950/40 to-slate-900 border-green-600">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Completed Trades</span>
            <CheckCircle className="h-4 w-4 text-green-400" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-green-400">
            {stats.trades.completed}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Successfully completed
          </p>
        </CardContent>
      </Card>

      {/* Total Trades */}
      <Card className="bg-gradient-to-br from-purple-950/40 to-slate-900 border-purple-600">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Total Trades</span>
            <TrendingUp className="h-4 w-4 text-purple-400" />
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold text-purple-400">
            {stats.trades.total}
          </div>
          <p className="text-xs text-slate-400 mt-2">
            All-time trades
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

