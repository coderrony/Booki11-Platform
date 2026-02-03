/**
 * Dashboard Charts Component
 * Displays earnings charts and trends for partner and admin dashboards
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, LineChart, TrendingUp, DollarSign } from 'lucide-react';

interface MonthlyEarnings {
  month: string;
  year: number;
  earnings: number;
  transactionCount: number;
}

interface DashboardChartsProps {
  userRole: 'partner' | 'admin';
}

export function DashboardCharts({ userRole }: DashboardChartsProps) {
  const [loading, setLoading] = useState(true);
  const [monthlyData, setMonthlyData] = useState<MonthlyEarnings[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (userRole === 'partner') {
      fetchMonthlyEarnings();
    } else {
      // For admin, just stop loading (placeholder charts)
      setLoading(false);
    }
  }, [userRole]);

  const fetchMonthlyEarnings = async () => {
    try {
      const response = await fetch('/api/dashboard/monthly-earnings');
      const data = await response.json();

      if (data.success) {
        setMonthlyData(data.data);
        setError(null);
      } else {
        setError('Failed to load chart data');
      }
    } catch (err) {
      setError('Network error');
      console.error('Error fetching monthly earnings:', err);
    } finally {
      setLoading(false);
    }
  };

  const getMaxEarnings = () => {
    if (monthlyData.length === 0) return 0;
    return Math.max(...monthlyData.map(d => d.earnings));
  };

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="animate-pulse bg-slate-900">
          <CardHeader>
            <div className="h-5 bg-slate-700 rounded w-1/3"></div>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-slate-700 rounded"></div>
          </CardContent>
        </Card>
        <Card className="animate-pulse bg-slate-900">
          <CardHeader>
            <div className="h-5 bg-slate-700 rounded w-1/3"></div>
          </CardHeader>
          <CardContent>
            <div className="h-64 bg-slate-700 rounded"></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin dashboard - show conversion/registration stats
  if (userRole === 'admin') {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {/* Conversion Statistics */}
        <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-100">
              <BarChart className="h-5 w-5" />
              Conversion Statistics
            </CardTitle>
            <CardDescription className="text-slate-400">Weekly performance overview</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <BarChart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Chart implementation coming soon</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Registration Statistics */}
        <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-slate-100">
              <LineChart className="h-5 w-5" />
              Registration Statistics
            </CardTitle>
            <CardDescription className="text-slate-400">User registration trends</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <LineChart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Chart implementation coming soon</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Partner dashboard - show monthly earnings chart
  if (error) {
    return (
      <Card className="bg-slate-900">
        <CardContent className="p-8">
          <div className="text-center text-slate-400">
            <p>{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const maxEarnings = getMaxEarnings();
  const totalEarnings = monthlyData.reduce((sum, m) => sum + m.earnings, 0);

  return (
    <div className="space-y-4">
      {/* Monthly Earnings Chart */}
      <Card className="bg-slate-900 hover:shadow-xl transition-shadow">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-slate-100">
                <TrendingUp className="h-5 w-5" />
                Monthly Earnings Trend
              </CardTitle>
              <CardDescription className="text-slate-400">Last 6 months performance</CardDescription>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-400">${totalEarnings.toFixed(2)}</div>
              <p className="text-xs text-slate-400">Total (6 months)</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {monthlyData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-slate-400">
              <div className="text-center">
                <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No earnings data yet</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {monthlyData.map((data, index) => {
                const percentage = maxEarnings > 0 ? (data.earnings / maxEarnings) * 100 : 0;
                const isHighest = data.earnings === maxEarnings && maxEarnings > 0;
                
                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-300 font-medium">
                        {data.month} {data.year}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-400">
                          {data.transactionCount} transactions
                        </span>
                        <span className={`font-bold ${
                          isHighest ? 'text-green-400' : 'text-slate-100'
                        }`}>
                          ${data.earnings.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="relative h-8 bg-slate-800 rounded-lg overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 rounded-lg ${
                          isHighest 
                            ? 'bg-gradient-to-r from-green-500 to-green-600' 
                            : 'bg-gradient-to-r from-blue-500 to-blue-600'
                        }`}
                        style={{ width: `${percentage}%` }}
                      >
                        {data.earnings > 0 && (
                          <div className="flex items-center justify-end h-full pr-3">
                            <DollarSign className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Earnings Summary */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-slate-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500/20 rounded-lg">
                <TrendingUp className="w-5 h-5 text-green-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Highest Month</p>
                <p className="text-lg font-bold text-slate-100">
                  {monthlyData.length > 0 ? (
                    `$${maxEarnings.toFixed(2)}`
                  ) : (
                    '$0.00'
                  )}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <BarChart className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">Average/Month</p>
                <p className="text-lg font-bold text-slate-100">
                  ${monthlyData.length > 0 ? (totalEarnings / monthlyData.length).toFixed(2) : '0.00'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <DollarSign className="w-5 h-5 text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-slate-400">This Month</p>
                <p className="text-lg font-bold text-slate-100">
                  ${monthlyData.length > 0 ? monthlyData[monthlyData.length - 1].earnings.toFixed(2) : '0.00'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

