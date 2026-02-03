'use client';
import React, { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Send, User, CheckCircle, AlertCircle } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import { useAuth } from '@/contexts/AuthContext';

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

export default function P2PChatComponent({ trade }: P2PChatComponentProps) {
  const [messages, setMessages] = useState<P2PMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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
    if (!confirm('Confirm that you have sent the payment?')) return;
    try {
      const data = (await walletApi.confirmP2PPayment(trade.id)) as any;
      if (data.success) {
        fetchMessages();
      } else {
        setError(data.message || 'Failed to confirm payment');
      }
    } catch {
      setError('Network error. Please try again.');
    }
  };

  const handlePaymentAcceptance = async () => {
    if (!confirm('Confirm that you have received the payment?')) return;
    try {
      const data = (await walletApi.acceptP2PPayment(trade.id)) as any;
      if (data.success) {
        fetchMessages();
      } else {
        setError(data.message || 'Failed to accept payment');
      }
    } catch {
      setError('Network error. Please try again.');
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
          {/* buyer payment details */}
          {trade.status === 'PENDING_PAYMENT' && isBuyer && (
            <div className='mt-4 p-3 bg-blue-900/20 border border-blue-600 rounded-md'>
              <div className='text-blue-400 text-sm'>
                <strong>Payment Details:</strong>
                <div className='mt-2 space-y-1 text-blue-300'>
                  <div>
                    <strong>Method:</strong> {trade.paymentDetails.methodName}
                  </div>
                  <div>
                    <strong>Account:</strong>{' '}
                    {trade.paymentDetails.accountNumber}
                  </div>
                  <div>
                    <strong>Details:</strong>{' '}
                    {trade.paymentDetails.paymentDetails}
                  </div>
                </div>
              </div>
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
              onClick={handlePaymentConfirmation}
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
              onClick={handlePaymentAcceptance}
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
    </div>
  );
}

