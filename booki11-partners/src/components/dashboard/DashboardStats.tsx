/**
 * Dashboard Statistics Component
 * Displays earnings statistics for partner and admin dashboards
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp, Calendar, Clock, Wallet } from 'lucide-react';

interface DashboardStatsData {
  availableToWithdraw: number;
  yesterday: number;
  currentMonth: number;
  last30Days: number;
  total: number;
  currency: string;
  isWednesday: boolean;
  currentWeekTotal: number;
  totalPending: number;
  canWithdraw: boolean;
}

interface DashboardStatsProps {
  userRole: 'partner' | 'admin';
}

export function DashboardStats({ userRole }: DashboardStatsProps) {
  const [stats, setStats] = useState<DashboardStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStats();
    // Refresh every 5 minutes
    const interval = setInterval(fetchStats, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/dashboard/stats');
      const data = await response.json();

      if (data.success) {
        setStats(data.data);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch statistics');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error fetching dashboard stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const statsCount = userRole === 'admin' ? 4 : 5;
  const gridCols = userRole === 'admin' ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2 lg:grid-cols-5';

  if (loading) {
    return (
      <div className={`grid gap-3 sm:gap-4 ${gridCols}`}>
        {[...Array(statsCount)].map((_, i) => (
          <Card key={i} className="animate-pulse bg-slate-900">
            <CardHeader className="pb-2 p-3 sm:p-4">
              <div className="h-4 bg-slate-700 rounded w-3/4"></div>
            </CardHeader>
            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="h-6 sm:h-8 bg-slate-700 rounded w-1/2"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-950/20 border border-red-800/30 rounded-lg p-4">
        <p className="text-red-400 text-sm">{error}</p>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const formatCurrency = (amount: number) => {
    return `$${amount.toFixed(2)}`;
  };

  return (
    <div className={`grid gap-3 sm:gap-4 ${gridCols}`}>
      {/* Available to Withdraw - Only show for partners */}
      {userRole === 'partner' && (
        <Card className={stats.canWithdraw ? 'border-green-600 bg-green-950/40' : 'bg-slate-900'}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
            <CardTitle className="text-xs sm:text-sm font-medium text-slate-100">
              Available to Withdraw
            </CardTitle>
            <Wallet className={`h-4 w-4 ${stats.canWithdraw ? 'text-green-400' : 'text-slate-400'}`} />
          </CardHeader>
          <CardContent className="p-3 sm:p-4 pt-0">
            <div className={`text-xl sm:text-2xl font-bold ${stats.canWithdraw ? 'text-green-400' : 'text-slate-100'}`}>
              {formatCurrency(stats.availableToWithdraw)}
            </div>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-1">
              {stats.isWednesday ? (
                stats.totalPending >= 10 ? (
                  <span className="text-green-400 font-medium">Ready for withdrawal (Accumulated)</span>
                ) : (
                  <span className="text-amber-400">Minimum $10 required (Current: ${stats.totalPending.toFixed(2)})</span>
                )
              ) : (
                `Available on Wednesday (Pending: ${formatCurrency(stats.totalPending)})`
              )}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Yesterday */}
      <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100">Yesterday</CardTitle>
          <Clock className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-xl sm:text-2xl font-bold text-slate-100">{formatCurrency(stats.yesterday)}</div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1">
            Previous day earnings
          </p>
        </CardContent>
      </Card>

      {/* Current Month */}
      <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100">Current Month</CardTitle>
          <Calendar className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-xl sm:text-2xl font-bold text-slate-100">{formatCurrency(stats.currentMonth)}</div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </CardContent>
      </Card>

      {/* 30 Days */}
      <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100">30 Days</CardTitle>
          <TrendingUp className="h-4 w-4 text-slate-400" />
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-xl sm:text-2xl font-bold text-slate-100">{formatCurrency(stats.last30Days)}</div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1">
            Last 30 days earnings
          </p>
        </CardContent>
      </Card>

      {/* Total */}
      <Card className="border-blue-600 bg-blue-950/40 hover:shadow-xl transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100">Total</CardTitle>
          <DollarSign className="h-4 w-4 text-blue-400" />
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-xl sm:text-2xl font-bold text-blue-400">{formatCurrency(stats.total)}</div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1">
            {userRole === 'admin' ? 'Total Earnings' : 'Total withdrawn earnings'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

