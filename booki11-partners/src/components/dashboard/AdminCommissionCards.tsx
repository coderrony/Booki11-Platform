/**
 * Admin Commission Paid Cards
 * Shows how much commission has been paid to partners
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, TrendingUp } from 'lucide-react';

interface CommissionPaidData {
  currentMonthPaid: number;
  totalPaid: number;
  currency: string;
}

export function AdminCommissionCards() {
  const [data, setData] = useState<CommissionPaidData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCommissionData();
    // Refresh every 5 minutes
    const interval = setInterval(fetchCommissionData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchCommissionData = async () => {
    try {
      const response = await fetch('/api/admin/commission-paid');
      const result = await response.json();

      if (result.success) {
        setData(result.data);
      }
    } catch (err) {
      console.error('Error fetching commission data:', err);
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
      {/* Current Month Paid */}
      <Card className="bg-gradient-to-br from-purple-950/40 to-slate-900 border-purple-600 hover:shadow-xl transition-shadow">
        <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>This Month Commission Paid</span>
            <TrendingUp className="h-4 w-4 text-purple-400" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-2xl sm:text-3xl font-bold text-purple-400">
            ${data.currentMonthPaid.toFixed(2)}
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1 sm:mt-2">
            {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
          </p>
        </CardContent>
      </Card>

      {/* Total Paid */}
      <Card className="bg-gradient-to-br from-green-950/40 to-slate-900 border-green-600 hover:shadow-xl transition-shadow">
        <CardHeader className="pb-2 sm:pb-3 p-3 sm:p-4">
          <CardTitle className="text-xs sm:text-sm font-medium text-slate-100 flex items-center justify-between">
            <span>Total Commission Paid</span>
            <DollarSign className="h-4 w-4 text-green-400" />
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3 sm:p-4 pt-0">
          <div className="text-2xl sm:text-3xl font-bold text-green-400">
            ${data.totalPaid.toFixed(2)}
          </div>
          <p className="text-[10px] sm:text-xs text-slate-400 mt-1 sm:mt-2">
            All-time withdrawals completed
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

