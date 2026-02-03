'use client';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { User, Clock, DollarSign, Trash2, MessageCircle, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Copy, Check } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import TradeDetailsModal from './TradeDetailsModal';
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

interface P2POrder {
  id: string;
  creatorId: string;
  orderType: 'BUY' | 'SELL';
  coinAmount: number;
  pricePerCoin: number;
  totalAmount: number;
  minLimit?: number;
  maxLimit?: number;
  paymentMethods: Record<string, string>;
  description?: string;
  status?: string;
  creator: {
    firstName: string;
    lastName: string;
  };
  createdAt: string;
  hasActiveTrades?: boolean;
}

interface P2POrdersListProps {
  orderType: 'BUY' | 'SELL';
  timeFilter: TimeFilterValue;
}

const ITEMS_PER_PAGE = 10;

export default function P2POrdersList({ orderType, timeFilter }: P2POrdersListProps) {
  const [orders, setOrders] = useState<P2POrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [, setSocket] = useState<Socket | null>(null);
  const { user } = useAuth();

  // Delete confirmation dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<P2POrder | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [selectedOrder, setSelectedOrder] = useState<P2POrder | null>(null);
  const [selectedTradeOrder, setSelectedTradeOrder] = useState<P2POrder | null>(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const data = await walletApi.getP2POrders({ orderType, limit: 100, offset: 0 }) as any;

      if (data.success) {
        const activeOrders = data.data.filter((order: P2POrder) => order.status !== 'COMPLETED');
        setOrders(activeOrders);
      } else {
        setError(data.message || 'Failed to fetch orders');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [orderType]);

  useEffect(() => {
    fetchOrders();
    setCurrentPage(1); // Reset to first page when orderType changes
  }, [fetchOrders]);

  // Reset page when timeFilter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [timeFilter]);

  // Socket.io for real-time updates
  useEffect(() => {
    const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
    
    // Join P2P orders room
    newSocket.emit('join_p2p_room', { orderType });
    
    // Join user's personal room for admin actions
    if (user) {
      newSocket.emit('join_user_room', user.id);
    }

    // Listen for new orders
    newSocket.on('p2p:order:new', (data: P2POrder) => {
      if (data.orderType === orderType) {
        setOrders(prev => [data, ...prev]);
      }
    });

    // Listen for order updates
    newSocket.on('p2p:order:update', (data: { orderId: string; status: string }) => {
      setOrders(prev => prev.map(order => 
        order.id === data.orderId ? { ...order, status: data.status } : order
      ));
    });

    // Listen for order deletions
    newSocket.on('p2p:order:deleted', (data: { orderId: string }) => {
      setOrders(prev => prev.filter(order => order.id !== data.orderId));
    });

    // CRITICAL: Listen for admin cancellations (remove from user's view)
    newSocket.on('p2p:order:cancelled_by_admin', (data: { orderId: string }) => {
      setOrders(prev => prev.filter(order => order.id !== data.orderId));
      setTimeout(() => {
        fetchOrders();
      }, 500);
    });

    // Listen for order completion (after settlement)
    newSocket.on('p2p:order:completed', (data: { orderId: string }) => {
      setOrders(prev => prev.filter(order => order.id !== data.orderId));
      setTimeout(() => {
        fetchOrders();
      }, 300);
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [orderType, user, fetchOrders]);

  // Filter orders by time
  const filteredOrders = useMemo(() => {
    return filterByDate(orders, timeFilter);
  }, [orders, timeFilter]);

  const handleDeleteClick = (order: P2POrder) => {
    setOrderToDelete(order);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!orderToDelete) return;

    try {
      setDeleting(true);
      setError('');
      const data = await walletApi.deleteP2POrder(orderToDelete.id) as any;
      if (data.success) {
        setOrders(prev => prev.filter(order => order.id !== orderToDelete.id));
        setDeleteDialogOpen(false);
        setOrderToDelete(null);
      } else {
        setError(data.message || 'Failed to delete order');
        setDeleting(false);
      }
    } catch (err: any) {
      setError(err.message || 'Network error. Please try again.');
      setDeleting(false);
    }
  };

  const handleTrade = async (order: P2POrder) => {
    setSelectedOrder(order);
  };

  const handleViewTrade = async (order: P2POrder) => {
    setSelectedTradeOrder(order);
  };

  const copyOrderId = (orderId: string) => {
    navigator.clipboard.writeText(orderId);
    setCopiedOrderId(orderId);
    setTimeout(() => setCopiedOrderId(null), 2000);
  };

  // Pagination calculations using filtered orders
  const totalPages = Math.ceil(filteredOrders.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentOrders = filteredOrders.slice(startIndex, endIndex);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00d084] mx-auto mb-4"></div>
        <div className="text-gray-400">Loading orders...</div>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="bg-[#1a1f2e] border-[#2c3e50]">
        <CardContent className="py-8 text-center">
          <div className="text-red-400 mb-4">{error}</div>
          <Button onClick={fetchOrders} className="bg-[#00d084] hover:bg-[#00b874]">
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (filteredOrders.length === 0) {
    return (
      <Card className="bg-[#1a1f2e] border-[#2c3e50]">
        <CardContent className="py-12 text-center">
          <DollarSign className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-400 mb-2">
            No {orderType.toLowerCase()} orders found
          </h3>
          <p className="text-gray-500">
            {orders.length > 0 
              ? 'Try changing the time filter to see more orders'
              : orderType === 'BUY' 
                ? 'Create a buy order or wait for sellers to list their coins'
                : 'Create a sell order to start trading'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {currentOrders.map((order) => (
          <Card key={order.id} className={`transition-all hover:shadow-lg ${
            order.orderType === 'BUY' 
              ? 'bg-gradient-to-br from-green-950/40 to-slate-900 border-green-600/30 hover:border-green-500/50' 
              : 'bg-gradient-to-br from-red-950/40 to-slate-900 border-red-600/30 hover:border-red-500/50'
          }`}>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                    order.orderType === 'BUY' ? 'bg-green-600' : 'bg-red-600'
                  }`}>
                    <User className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <Badge className={order.orderType === 'BUY' ? 'bg-green-600' : 'bg-red-600'}>
                        {order.orderType === 'BUY' ? '🔼 BUYING' : '🔽 SELLING'}
                      </Badge>
                      <span className="text-white font-semibold">
                        {order.creator.firstName} {order.creator.lastName}
                      </span>
                    </div>
                    <div className="flex items-center space-x-1 text-xs text-gray-400 mt-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    </div>
                    {user?.id !== order.creatorId && (
                      <p className="text-xs text-gray-400 mt-1">
                        {order.orderType === 'BUY' 
                          ? '💰 Wants to buy coins - You can sell here' 
                          : '💸 Selling coins - You can buy here'}
                      </p>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        copyOrderId(order.id);
                      }}
                      className="mt-2 flex items-center gap-2 px-3 py-1.5 bg-slate-800/50 hover:bg-slate-700 rounded-lg transition-all border border-slate-700 hover:border-[#00d084]"
                    >
                      {copiedOrderId === order.id ? (
                        <>
                          <Check className="w-4 h-4 text-green-400" />
                          <div className="flex flex-col items-start">
                            <span className="text-green-400 text-xs font-semibold">Copied!</span>
                            <span className="text-gray-500 text-[10px] font-mono">{order.id}</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 text-gray-400" />
                          <div className="flex flex-col items-start">
                            <span className="text-gray-400 text-xs">Copy Order ID</span>
                            <span className="text-gray-500 text-[10px] font-mono">{order.id}</span>
                          </div>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                  {user?.id === order.creatorId ? (
                    <>
                      <Button
                        onClick={() => handleDeleteClick(order)}
                        variant="outline"
                        size="sm"
                        className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Delete
                      </Button>
                      {order.hasActiveTrades && (
                        <Button
                          onClick={() => handleViewTrade(order)}
                          variant="outline"
                          size="sm"
                          className="border-[#00d084] text-[#00d084] hover:bg-[#00d084] hover:text-white"
                        >
                          <MessageCircle className="w-4 h-4 mr-1" />
                          Message
                        </Button>
                      )}
                    </>
                  ) : (
                    <Button
                      onClick={() => handleTrade(order)}
                      className={order.orderType === 'BUY' 
                        ? 'bg-red-600 hover:bg-red-700 text-white' 
                        : 'bg-green-600 hover:bg-green-700 text-white'
                      }
                      size="sm"
                    >
                      {order.orderType === 'BUY' ? (
                        <>
                          <TrendingDown className="w-4 h-4 mr-1" />
                          Sell Coins
                        </>
                      ) : (
                        <>
                          <TrendingUp className="w-4 h-4 mr-1" />
                          Buy Coins
                        </>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <div className="text-xs text-gray-400 mb-1">Amount</div>
                  <div className="text-[#00d084] font-bold text-lg">{order.coinAmount} Coins</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 mb-1">Price per Coin</div>
                  <div className="text-white font-semibold">৳ {order.pricePerCoin}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 mb-1">Total Value</div>
                  <div className="text-white font-semibold">৳ {order.totalAmount.toFixed(2)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 mb-1">Limits</div>
                  <div className="text-white font-semibold text-sm">
                    {order.minLimit && order.maxLimit 
                      ? `${order.minLimit} - ${order.maxLimit}` 
                      : 'No limit'}
                  </div>
                </div>
              </div>

              {Object.keys(order.paymentMethods).length > 0 && (
                <div className="mt-4 pt-4 border-t border-[#2c3e50]">
                  <div className="text-xs text-gray-400 mb-2">Accepted Payment Methods:</div>
                  <div className="flex flex-wrap gap-2">
                    {Object.values(order.paymentMethods).map((methodName, index) => (
                      <Badge key={index} variant="outline" className="bg-[#2c3e50] border-[#00d084] text-[#00d084]">
                        {methodName}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 px-4">
            <div className="text-sm text-gray-400 text-center sm:text-left">
              Showing {startIndex + 1}-{Math.min(endIndex, filteredOrders.length)} of {filteredOrders.length} orders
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
      </div>

      {/* Professional Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="bg-[#1a1f2e] border-[#2c3e50] text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400 text-xl">Delete Order</DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to delete this order?
            </DialogDescription>
          </DialogHeader>
          
          {orderToDelete && (
            <div className="bg-[#2c3e50]/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Type:</span>
                <Badge className={orderToDelete.orderType === 'BUY' ? 'bg-green-600' : 'bg-red-600'}>
                  {orderToDelete.orderType}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Amount:</span>
                <span className="text-white font-semibold">{orderToDelete.coinAmount} coins</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Price per Coin:</span>
                <span className="text-white font-semibold">৳ {orderToDelete.pricePerCoin}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Total Value:</span>
                <span className="text-[#00d084] font-bold">৳ {orderToDelete.totalAmount.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-lg">
            <p className="text-yellow-300 text-sm">
              ⚠️ This action cannot be undone. The order will be permanently removed.
            </p>
          </div>

          {error && (
            <div className="bg-red-900/20 border border-red-600/30 p-3 rounded-lg">
              <p className="text-red-400 text-sm font-semibold">
                {error}
              </p>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              onClick={() => {
                setDeleteDialogOpen(false);
                setOrderToDelete(null);
              }}
              variant="outline"
              disabled={deleting}
              className="border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteConfirm}
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {deleting ? 'Deleting...' : 'Delete Order'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Trade Details Modal */}
      {selectedOrder && (
        <TradeDetailsModal
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onTradeCreated={() => {
            setSelectedOrder(null);
            fetchOrders();
          }}
        />
      )}

      {selectedTradeOrder && (
        <TradeDetailsModal
          order={selectedTradeOrder}
          onClose={() => setSelectedTradeOrder(null)}
          onTradeCreated={() => {
            setSelectedTradeOrder(null);
            fetchOrders();
          }}
        />
      )}
    </>
  );
}
