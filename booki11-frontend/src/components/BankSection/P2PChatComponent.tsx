'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Send, User, CheckCircle, AlertCircle } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';
import { io } from 'socket.io-client';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface P2PMessage {
  id: string;
  content: string;
  messageType: string;
  createdAt: string;
  sender: {
    firstName: string;
    lastName: string;
  };
  senderId: string;
}

interface P2PTrade {
  id: string;
  orderId: string;
  buyerId: string;
  sellerId: string;
  coinAmount: number;
  pricePerCoin: number;
  totalAmount: number;
  paymentMethod: string;
  paymentDetails: any;
  status: string;
  transactionToken?: string;
  buyer: {
    firstName: string;
    lastName: string;
  };
  seller: {
    firstName: string;
    lastName: string;
  };
  order: any;
}

interface P2PChatComponentProps {
  trade: P2PTrade;
}

export default function P2PChatComponent({ trade: initialTrade }: P2PChatComponentProps) {
  const [trade, setTrade] = useState<P2PTrade>(initialTrade);
  const [messages, setMessages] = useState<P2PMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Dialog states
  const [confirmPaymentDialog, setConfirmPaymentDialog] = useState(false);
  const [acceptPaymentDialog, setAcceptPaymentDialog] = useState(false);

  const { user } = useAuth();

  const isBuyer = user?.id === trade.buyerId;
  const isSeller = user?.id === trade.sellerId;
  const otherUser = isBuyer ? trade.seller : trade.buyer;

  const fetchMessages = useCallback(async () => {
    try {
      const data = (await walletApi.getP2PMessages(trade.id)) as any;
      if (data.success) {
        setMessages(data.data);
      }
    } catch {
      console.error('Failed to fetch messages');
    }
  }, [trade.id]);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 3000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  // Socket.io for real-time trade status updates
  useEffect(() => {
    const newSocket = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000');
    
    // Join user's personal room
    if (user) {
      newSocket.emit('join_user_room', user.id);
    }

    // Listen for trade status updates
    newSocket.on('p2p:trade:update', (data: { tradeId: string; status: string }) => {
      if (data.tradeId === trade.id) {
        // console.log('[P2P Chat] Trade status updated:', data.status);
        setTrade(prev => ({ ...prev, status: data.status }));
        // Fetch messages to get payment confirmation message
        fetchMessages();
      }
    });

    // Listen for trade completion
    newSocket.on('p2p:trade:completed', (data: { tradeId: string }) => {
      if (data.tradeId === trade.id) {
        // console.log('[P2P Chat] Trade completed');
        setTrade(prev => ({ ...prev, status: 'COMPLETED' }));
        fetchMessages();
      }
    });

    return () => {
      newSocket.disconnect();
    };
  }, [user, trade.id, fetchMessages]);

  useEffect(() => {}, [messages]);

  const sendMessage = async () => {
    if (!newMessage.trim()) return;
    setLoading(true);
    try {
      const data = (await walletApi.sendP2PMessage(
        trade.id,
        newMessage.trim(),
      )) as any;
      if (data.success) {
        setNewMessage('');
        fetchMessages();
      } else {
        setError(data.message || 'Failed to send message');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentConfirmation = async () => {
    setLoading(true);
    setError('');
    try {
      const data = (await walletApi.confirmP2PPayment(trade.id)) as any;
      if (data.success) {
        // console.log('[P2PChatComponent] Payment confirmed, triggering balance refresh');
        setConfirmPaymentDialog(false);
        
        // CRITICAL: Trigger balance refresh immediately
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        await fetchMessages();
        
        // Trigger another refresh after message fetch
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
      } else {
        setError(data.message || 'Failed to confirm payment');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentAcceptance = async () => {
    setLoading(true);
    setError('');
    try {
      const data = (await walletApi.acceptP2PPayment(trade.id)) as any;
      if (data.success) {
        // console.log('[P2PChatComponent] Payment accepted, triggering balance refresh');
        setAcceptPaymentDialog(false);
        
        // CRITICAL: Trigger balance refresh immediately
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        // Wait for backend to process completely
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        await fetchMessages();
        
        // Trigger another refresh after processing
        window.dispatchEvent(new CustomEvent('balance-refresh-needed'));
        
        // Update trade status locally
        setTrade(prev => ({ ...prev, status: 'COMPLETED' }));
      } else {
        setError(data.message || 'Failed to accept payment');
      }
    } catch (err: any) {
      console.error('Payment acceptance error:', err);
      setError(err.message || 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      PENDING_PAYMENT: {
        color: 'border-yellow-600 text-yellow-600',
        text: 'Pending Payment',
      },
      PAYMENT_SENT: {
        color: 'border-blue-600 text-blue-600',
        text: 'Payment Sent',
      },
      COMPLETED: {
        color: 'border-green-600 text-green-600',
        text: 'Completed',
      },
      CANCELLED: { color: 'border-red-600 text-red-600', text: 'Cancelled' },
    };
    const config =
      statusConfig[status as keyof typeof statusConfig] ||
      statusConfig['PENDING_PAYMENT'];
    return (
      <Badge variant='outline' className={config.color}>
        {config.text}
      </Badge>
    );
  };

  return (
    <div className='flex flex-col h-[600px] sm:h-[700px]'>
      {/* scrollable part */}
      <div className='flex-1 overflow-y-auto custom-scrollbar'>
        {/* top header & trade details */}
        <div className='p-3 sm:p-4 border-b border-[#2c3e50]'>
          <div className='flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4'>
            <div className='flex items-center space-x-3'>
              <User className='w-5 h-5 text-[#00d084]' />
              <span className='text-white font-semibold text-sm sm:text-base'>
                Trading with {otherUser.firstName} {otherUser.lastName}
              </span>
            </div>
            {getStatusBadge(trade.status)}
          </div>
          {/* trade info */}
          <div className='grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-4 text-sm'>
            <div className="col-span-2">
              <div className='text-gray-400 text-xs mb-1'>Order ID (Share with Admin)</div>
              <div className='text-blue-400 font-mono text-xs font-semibold break-all'>
                {trade.orderId}
              </div>
            </div>
            <div>
              <div className='text-gray-400'>Amount</div>
              <div className='text-[#00d084] font-semibold'>
                {trade.coinAmount} Coins
              </div>
            </div>
            <div>
              <div className='text-sm text-gray-400'>Price per Coin</div>
              <div className='text-lg font-bold text-[#00d084]'>
                ৳ {trade.pricePerCoin}
              </div>
            </div>
            <div>
              <div className='text-gray-400'>Total Amount</div>
              <div className='text-[#00d084] font-semibold'>
                ৳ {Number(trade.totalAmount).toFixed(2)}
              </div>
            </div>
            <div>
              <div className='text-gray-400'>Payment Method</div>
              <div className='text-[#00d084] font-semibold'>
                {trade.paymentMethod} - {trade.paymentDetails.accountNumber}
              </div>
            </div>
            {trade.transactionToken && (
              <div>
                <div className='text-gray-400'>Transaction ID</div>
                <div className='text-[#00d084] font-semibold text-xs'>
                  {trade.transactionToken}
                </div>
              </div>
            )}
          </div>
          {/* Seller payment details (for buyer to send payment) */}
          {trade.status === 'PENDING_PAYMENT' && isBuyer && trade.paymentDetails && (
            <div className='mt-4 p-4 bg-gradient-to-r from-blue-900/30 to-cyan-900/30 border border-blue-500/30 rounded-lg'>
              <div className='text-blue-300 font-semibold mb-3 flex items-center gap-2'>
                <CheckCircle className='w-4 h-4' />
                <span>Seller&apos;s Payment Details - Send Payment Here:</span>
              </div>
              <div className='space-y-2 bg-blue-950/40 p-3 rounded-md'>
                <div className='flex justify-between'>
                  <span className='text-gray-400 text-sm'>Method:</span>
                  <span className='text-white font-semibold'>{trade.paymentDetails.methodName || trade.paymentMethod}</span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-gray-400 text-sm'>Account Number:</span>
                  <span className='text-blue-300 font-bold text-lg'>{trade.paymentDetails.accountNumber}</span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-gray-400 text-sm'>Account Details:</span>
                  <span className='text-white'>{trade.paymentDetails.paymentDetails}</span>
                </div>
              </div>
              <p className='text-yellow-300 text-xs mt-3'>
                💡 Copy these details and send payment. After sending, click &quot;Fund Transfer Completed&quot; button below.
              </p>
            </div>
          )}
        </div>

        {/* chat messages */}
        <div className='p-3 sm:p-4 space-y-3'>
          {messages.map(message => (
            <div
              key={message.id}
              className={`flex ${
                message.senderId === user?.id ? 'justify-end' : 'justify-start'
              }`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  message.senderId === user?.id
                    ? 'bg-[#00d084] text-white'
                    : 'bg-[#2c3e50] text-gray-300'
                }`}
              >
                <div className='text-sm'>
                  {message.messageType === 'PAYMENT_CONFIRMATION' ? (
                    <div className='flex items-center space-x-2'>
                      <CheckCircle className='w-4 h-4' />
                      <span>{message.content}</span>
                    </div>
                  ) : (
                    message.content
                  )}
                </div>
                <div className='text-xs opacity-70 mt-1'>
                  {new Date(message.createdAt).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* payment instructions / acceptance */}
        {trade.status === 'PENDING_PAYMENT' && isBuyer && (
          <div className='border-t border-[#2c3e50] bg-yellow-900/10 p-3 sm:p-4 rounded-lg'>
            <div className='flex items-start space-x-3 mb-4'>
              <AlertCircle className='w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0' />
              <div className='flex-1'>
                <div className='text-yellow-600 font-semibold text-sm mb-2'>
                  পেমেন্ট নির্দেশনা
                </div>
                <p className='text-yellow-200 text-xs sm:text-sm leading-relaxed'>
                  বিক্রেতার প্রদত্ত তথ্য ব্যবহার করে পেমেন্ট পাঠান। ট্রান্সফার
                  সম্পন্ন হলে নিচের &quot;Fund Transfer Completed&quot; ক্লিক
                  করুন।
                </p>
                <p className='text-red-400 text-xs sm:text-sm mt-2'>
                  ⚠️ পেমেন্ট পাঠানোর আগে &quot;Fund Transfer Completed&quot;
                  ক্লিক করলে অ্যাকাউন্ট স্থগিত হতে পারে।
                </p>
              </div>
            </div>
            <Button
              onClick={() => setConfirmPaymentDialog(true)}
              className='w-full bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base cursor-pointer'
            >
              <CheckCircle className='w-4 h-4 mr-2' />
              Fund Transfer Completed
            </Button>
          </div>
        )}

        {trade.status === 'PAYMENT_SENT' && isSeller && (
          <div className='p-3 sm:p-4 border-t border-[#2c3e50] bg-green-900/20'>
            <div className='flex items-center space-x-2 mb-3'>
              <CheckCircle className='w-5 h-5 text-green-600' />
              <span className='text-green-600 font-semibold text-sm sm:text-base'>
                Payment Received?
              </span>
            </div>
            <p className='text-green-200 text-xs sm:text-sm mb-3'>
              The buyer has confirmed payment. Please verify and accept to
              complete the trade.
            </p>
            <Button
              onClick={() => setAcceptPaymentDialog(true)}
              className='w-full bg-[#00d084] hover:bg-[#00b874] text-white text-sm sm:text-base'
            >
              <CheckCircle className='w-4 h-4 mr-2' />
              Payment Received
            </Button>
          </div>
        )}
        
        {trade.status === 'COMPLETED' && (
          <div className='p-3 sm:p-4 border-t border-[#2c3e50] bg-green-900/20'>
            <div className='flex items-center justify-center space-x-2'>
              <CheckCircle className='w-5 h-5 text-green-600' />
              <span className='text-green-600 font-semibold text-sm sm:text-base'>
                Trade Completed Successfully!
              </span>
            </div>
          </div>
        )}
      </div>

      {/* fixed input area */}
      {['PENDING_PAYMENT', 'PAYMENT_SENT'].includes(trade.status) && (
        <div className='border-t border-[#2c3e50] bg-[#1c2833] p-3 sm:p-4'>
          <div className='flex space-x-2'>
            <Input
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              placeholder='Type a message...'
              className='flex-1 bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400 text-sm sm:text-base'
              onKeyPress={e => e.key === 'Enter' && sendMessage()}
            />
            <Button
              onClick={sendMessage}
              disabled={loading || !newMessage.trim()}
              className='bg-[#00d084] hover:bg-[#00b874] text-white'
            >
              <Send className='w-4 h-4' />
            </Button>
          </div>
          {error && (
            <div className='text-red-400 text-xs sm:text-sm mt-2'>{error}</div>
          )}
        </div>
      )}

      {/* footer */}
      <div className='p-2 sm:p-3 bg-[#2c3e50] text-center'>
        <div className='text-xs text-gray-400'>
          Need help? Contact support: @booki11support
        </div>
      </div>

      {/* Confirm Payment Dialog */}
      <Dialog open={confirmPaymentDialog} onOpenChange={setConfirmPaymentDialog}>
        <DialogContent className="bg-[#1a1f2e] border-[#2c3e50] text-white">
          <DialogHeader>
            <DialogTitle className="text-green-400 text-xl">Confirm Fund Transfer</DialogTitle>
            <DialogDescription className="space-y-3 text-sm">
              <p className="text-gray-300">আপনি কি নিশ্চিত যে আপনি পেমেন্ট পাঠিয়েছেন?</p>
              <div className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-lg">
                <p className="text-yellow-300 font-medium">
                  ⚠️ শুধুমাত্র পেমেন্ট সম্পন্ন করার পরেই এই button click করুন।  
                  মিথ্যা তথ্য দিলে আপনার অ্যাকাউন্ট স্থগিত হবে।
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => setConfirmPaymentDialog(false)}
              disabled={loading}
              className="border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePaymentConfirmation}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {loading ? 'Processing...' : 'Yes, I Sent Payment'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Accept Payment Dialog */}
      <Dialog open={acceptPaymentDialog} onOpenChange={setAcceptPaymentDialog}>
        <DialogContent className="bg-[#1a1f2e] border-[#2c3e50] text-white">
          <DialogHeader>
            <DialogTitle className="text-green-400 text-xl">Confirm Payment Received</DialogTitle>
            <DialogDescription className="space-y-3 text-sm">
              <p className="text-gray-300">আপনি কি নিশ্চিত যে আপনি পেমেন্ট পেয়েছেন?</p>
              <div className="bg-red-900/20 border border-red-600/30 p-3 rounded-lg">
                <p className="text-red-400 font-medium">
                  ⚠️ পেমেন্ট না পেয়ে confirm করলে আপনার coins হারিয়ে যাবে এবং অ্যাকাউন্ট স্থগিত হবে।  
                  সম্পূর্ণ নিশ্চিত হওয়ার পরেই confirm করুন।
                </p>
              </div>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2">
            <Button 
              variant="outline" 
              onClick={() => setAcceptPaymentDialog(false)}
              disabled={loading}
              className="border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
            >
              Cancel
            </Button>
            <Button
              onClick={handlePaymentAcceptance}
              disabled={loading}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              {loading ? 'Processing...' : 'Yes, Payment Received'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

