'use client';

import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { P2POrdersTable } from './P2POrdersTable';
import { P2PTradesTable } from './P2PTradesTable';
import { P2PStats } from './P2PStats';

export function P2PManagement() {
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'trades'>('overview');

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <P2PStats />

      {/* Tab Navigation */}
      <div className="grid grid-cols-3 gap-2 bg-slate-900 p-1 rounded-lg">
        <Button
          onClick={() => setActiveTab('overview')}
          className={activeTab === 'overview' 
            ? 'bg-blue-600 text-white hover:bg-blue-700' 
            : 'bg-slate-800 text-gray-400 hover:bg-slate-700'
          }
        >
          📊 Overview
        </Button>
        <Button
          onClick={() => setActiveTab('orders')}
          className={activeTab === 'orders' 
            ? 'bg-blue-600 text-white hover:bg-blue-700' 
            : 'bg-slate-800 text-gray-400 hover:bg-slate-700'
          }
        >
          🛒 Orders
        </Button>
        <Button
          onClick={() => setActiveTab('trades')}
          className={activeTab === 'trades' 
            ? 'bg-blue-600 text-white hover:bg-blue-700' 
            : 'bg-slate-800 text-gray-400 hover:bg-slate-700'
          }
        >
          🤝 Trades
        </Button>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <Card className="bg-slate-900">
          <CardHeader>
            <CardTitle className="text-white">P2P Trading Overview</CardTitle>
          </CardHeader>
          <CardContent className="text-gray-400">
            <p>View statistics above and manage orders/trades using the tabs.</p>
            <div className="mt-4 p-4 bg-blue-900/20 border border-blue-600/30 rounded-lg">
              <p className="text-blue-300 text-sm font-semibold mb-2">
                Admin Actions:
              </p>
              <ul className="list-disc list-inside text-sm text-gray-300 space-y-1">
                <li>Cancel problematic orders and refund locked balances</li>
                <li>Cancel disputed trades and refund both parties</li>
                <li>Monitor active trades and pending payments</li>
                <li>View complete order and trade history</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === 'orders' && <P2POrdersTable />}
      
      {activeTab === 'trades' && <P2PTradesTable />}
    </div>
  );
}

