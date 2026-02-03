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
import { Loader2, XCircle, Search, RefreshCw, ChevronLeft, ChevronRight, Copy, Check } from 'lucide-react';

interface P2POrder {
  id: string;
  creatorId: string;
  orderType: string;
  coinAmount: number;
  pricePerCoin: number;
  totalAmount: number;
  status: string;
  paymentMethods: any;
  description?: string;
  createdAt: string;
  creator: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  activeTrades: number;
}

const ITEMS_PER_PAGE = 20;

export function P2POrdersTable() {
  const [orders, setOrders] = useState<P2POrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  const [cancelDialog, setCancelDialog] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<P2POrder | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/p2p/orders?limit=500');
      const result = await response.json();
      
      if (result.success) {
        setOrders(result.data.orders);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;

    try {
      setCancelling(true);
      const response = await fetch(`/api/admin/p2p/orders/${selectedOrder.id}/cancel`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: cancelReason })
      });

      const result = await response.json();
      if (result.success) {
        setCancelDialog(false);
        setSelectedOrder(null);
        setCancelReason('');
        fetchOrders();
      }
    } catch (error) {
      console.error('Failed to cancel order:', error);
    } finally {
      setCancelling(false);
    }
  };

  const copyOrderId = (orderId: string) => {
    navigator.clipboard.writeText(orderId);
    setCopiedId(orderId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredOrders = orders.filter(order =>
    order.creator.email.toLowerCase().includes(filter.toLowerCase()) ||
    order.creator.firstName.toLowerCase().includes(filter.toLowerCase()) ||
    order.creator.lastName.toLowerCase().includes(filter.toLowerCase()) ||
    order.id.toLowerCase().includes(filter.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentOrders = filteredOrders.slice(startIndex, endIndex);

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
            <CardTitle className="text-white">P2P Orders ({filteredOrders.length})</CardTitle>
            <Button onClick={fetchOrders} size="sm" className="bg-blue-600 hover:bg-blue-700">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
          <div className="mt-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by email, name, or paste Order ID..."
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 bg-slate-800 border-slate-700 text-white"
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">
              💡 Users can copy Order ID from their orders and paste here to search
            </p>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700">
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Order ID</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">User</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Type</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Amount</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Price</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Status</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Trades</th>
                  <th className="text-left p-3 text-xs font-medium text-slate-400">Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentOrders.map((order) => (
                  <tr key={order.id} className="border-b border-slate-800 hover:bg-slate-800/50">
                    <td className="p-3">
                      <button
                        onClick={() => copyOrderId(order.id)}
                        className="flex items-center gap-1 text-xs text-gray-500 hover:text-blue-400 transition-colors"
                      >
                        {copiedId === order.id ? (
                          <>
                            <Check className="h-3 w-3 text-green-400" />
                            <span className="text-green-400">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span className="font-mono">{order.id.substring(0, 8)}...</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="p-3">
                      <div className="text-white text-sm">
                        {order.creator.firstName} {order.creator.lastName}
                      </div>
                      <div className="text-xs text-gray-400">{order.creator.email}</div>
                    </td>
                    <td className="p-3">
                      <Badge className={order.orderType === 'BUY' ? 'bg-green-600' : 'bg-red-600'}>
                        {order.orderType}
                      </Badge>
                    </td>
                    <td className="p-3 text-white">{order.coinAmount} coins</td>
                    <td className="p-3 text-white">৳ {order.pricePerCoin}</td>
                    <td className="p-3">
                      <Badge variant="outline" className={
                        order.status === 'OPEN' ? 'border-green-600 text-green-600' :
                        order.status === 'COMPLETED' ? 'border-blue-600 text-blue-600' :
                        'border-red-600 text-red-600'
                      }>
                        {order.status}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <Badge variant="outline" className={
                        order.activeTrades > 0 ? 'border-yellow-600 text-yellow-600' : 'border-gray-600 text-gray-600'
                      }>
                        {order.activeTrades}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {order.status === 'OPEN' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                          onClick={() => {
                            setSelectedOrder(order);
                            setCancelDialog(true);
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredOrders.length === 0 && (
              <div className="text-center py-8 text-gray-400">
                No orders found
              </div>
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6">
              <div className="text-sm text-gray-400">
                Showing {startIndex + 1}-{Math.min(endIndex, filteredOrders.length)} of {filteredOrders.length}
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

      {/* Cancel Dialog */}
      <Dialog open={cancelDialog} onOpenChange={setCancelDialog}>
        <DialogContent className="bg-slate-900 border-slate-700 text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400">Cancel P2P Order</DialogTitle>
            <DialogDescription className="text-gray-400">
              Cancel order and refund locked balance to user
            </DialogDescription>
          </DialogHeader>
          
          {selectedOrder && (
            <div className="space-y-4">
              <div className="bg-slate-800 p-4 rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">User:</span>
                  <span className="text-white">{selectedOrder.creator.email}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Type:</span>
                  <Badge className={selectedOrder.orderType === 'BUY' ? 'bg-green-600' : 'bg-red-600'}>
                    {selectedOrder.orderType}
                  </Badge>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Amount:</span>
                  <span className="text-white">{selectedOrder.coinAmount} coins</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">Active Trades:</span>
                  <span className="text-yellow-400">{selectedOrder.activeTrades}</span>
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

              {selectedOrder.activeTrades > 0 && (
                <div className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-lg">
                  <p className="text-yellow-300 text-sm">
                    ⚠️ This order has {selectedOrder.activeTrades} active trade(s). 
                    All trades will be cancelled and balances refunded.
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setCancelDialog(false);
                setSelectedOrder(null);
                setCancelReason('');
              }}
              disabled={cancelling}
              className="border-slate-700"
            >
              Close
            </Button>
            <Button
              onClick={handleCancelOrder}
              disabled={cancelling || !cancelReason}
              className="bg-red-600 hover:bg-red-700"
            >
              {cancelling ? 'Cancelling...' : 'Cancel & Refund'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
