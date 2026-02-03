'use client';

import { useEffect, useState, useMemo, useCallback } from 'react';
import { messagesApi, UserMessage } from '@/lib/apis/messagesApi';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Mail,
  MailOpen,
  Info,
  AlertTriangle,
  Bell,
  Megaphone,
  CheckCheck,
  Loader2,
  ArrowRightLeft,
  ChevronDown,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// Time filter options
type TimeFilterValue = '24h' | '48h' | '7d' | '30d';

interface TimeFilterOption {
  value: TimeFilterValue;
  label: string;
  days: number;
}

const filterOptions: TimeFilterOption[] = [
  { value: '24h', label: 'Last 24 Hours', days: 1 },
  { value: '48h', label: 'Last 48 Hours', days: 2 },
  { value: '7d', label: 'Last 7 Days', days: 7 },
  { value: '30d', label: 'Last 30 Days', days: 30 },
];

const ITEMS_PER_PAGE = 10;

/**
 * Messages Page - Display user messages from admin
 */
export default function MessagesPage() {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const router = useRouter();
  const [messages, setMessages] = useState<UserMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [timeFilter, setTimeFilter] = useState<TimeFilterValue>('7d');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const selectedFilter = filterOptions.find(opt => opt.value === timeFilter) || filterOptions[2];

  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const response: any = await messagesApi.getUserMessages(selectedFilter.days);
      if (response.success) {
        setMessages(response.data.messages);
      }
    } catch (error) {
      console.error('Failed to fetch messages:', error);
    } finally {
      setLoading(false);
    }
  }, [selectedFilter.days]);

  useEffect(() => {
    if (!authLoading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else {
        fetchMessages();
      }
    }
  }, [isAuthenticated, authLoading, router, fetchMessages]);

  // Reset page when filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [timeFilter]);

  const handleMarkAsRead = async (messageId: string) => {
    try {
      await messagesApi.markAsRead(messageId);
      setMessages(prev =>
        prev.map(msg =>
          msg.id === messageId ? { ...msg, isRead: true } : msg
        )
      );
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true);
      await messagesApi.markAllAsRead();
      setMessages(prev => prev.map(msg => ({ ...msg, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    } finally {
      setMarkingAll(false);
    }
  };

  // Check if message is a transfer notification
  const isTransferMessage = (title: string) => {
    return title === 'TRANSFER_SENT' || title === 'TRANSFER_RECEIVED';
  };

  // Parse transfer message content
  const parseTransferContent = (content: string) => {
    try {
      return JSON.parse(content);
    } catch {
      return null;
    }
  };

  const getMessageIcon = (type: string, title: string) => {
    if (isTransferMessage(title)) {
      return null; // No icon for transfer messages
    }
    
    switch (type) {
      case 'INFO':
        return <Info className="h-5 w-5 text-blue-400" />;
      case 'PROMOTION':
        return <Megaphone className="h-5 w-5 text-green-400" />;
      case 'WARNING':
        return <AlertTriangle className="h-5 w-5 text-yellow-400" />;
      case 'ALERT':
        return <Bell className="h-5 w-5 text-red-400" />;
      default:
        return <Mail className="h-5 w-5 text-gray-400" />;
    }
  };

  const getMessageTypeColor = (type: string) => {
    switch (type) {
      case 'INFO':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'PROMOTION':
        return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'WARNING':
        return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'ALERT':
        return 'bg-red-500/10 text-red-400 border-red-500/20';
      default:
        return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  // Pagination calculations
  const totalPages = Math.ceil(messages.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedMessages = useMemo(() => {
    return messages.slice(startIndex, endIndex);
  }, [messages, startIndex, endIndex]);

  const handlePreviousPage = () => {
    setCurrentPage(prev => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(totalPages, prev + 1));
  };

  if (authLoading) {
    return (
      <div className="min-h-[calc(100vh-80px)] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 text-green-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const unreadCount = messages.filter(m => !m.isRead).length;

  return (
    <div className="min-h-[calc(100vh-80px)] pt-24 pb-12">
      <div className="container mx-auto px-4 max-w-4xl">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-2">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-green-500/10 border border-green-500/20">
                <Mail className="h-6 w-6 sm:h-8 sm:w-8 text-green-400" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-white">Messages</h1>
                <p className="text-gray-400 text-sm mt-1">
                  Messages from admin in the {selectedFilter.label.toLowerCase()}
                </p>
              </div>
            </div>
            {unreadCount > 0 && (
              <Button
                onClick={handleMarkAllAsRead}
                disabled={markingAll}
                className="bg-green-500/10 text-green-400 border border-green-500/20 hover:bg-green-500/20 text-sm"
              >
                {markingAll ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <CheckCheck className="h-4 w-4 mr-2" />
                )}
                Mark All as Read
              </Button>
            )}
          </div>

          {/* Time Filter and Unread Info Row */}
          <div className="flex flex-col sm:flex-row gap-3 mt-4">
            {unreadCount > 0 && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 flex-1">
                <Bell className="h-4 w-4 text-blue-400" />
                <span className="text-sm text-blue-400">
                  You have {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
                </span>
              </div>
            )}
            
            {/* Time Filter Dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className="flex items-center gap-2 px-3 py-2.5 bg-[#1a1f2e] border border-[#2c3e50] rounded-lg text-gray-300 hover:border-green-500/50 hover:text-green-400 transition-all text-sm min-w-[160px]"
              >
                <Calendar className="w-4 h-4 text-gray-500" />
                <span>{selectedFilter.label}</span>
                <ChevronDown className={cn(
                  "w-4 h-4 text-gray-500 transition-transform ml-auto",
                  isFilterOpen && "rotate-180"
                )} />
              </button>

              {isFilterOpen && (
                <div className="absolute z-50 top-full right-0 mt-1 w-full min-w-[180px] bg-[#1a1f2e] border border-[#2c3e50] rounded-lg shadow-xl overflow-hidden">
                  {filterOptions.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => {
                        setTimeFilter(option.value);
                        setIsFilterOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-4 py-2.5 text-sm flex items-center justify-between transition-colors",
                        timeFilter === option.value
                          ? "bg-green-500 text-gray-900 font-semibold"
                          : "text-gray-300 hover:bg-[#2c3e50] hover:text-white"
                      )}
                    >
                      <span>{option.label}</span>
                      {timeFilter === option.value && (
                        <CheckCheck className="w-4 h-4" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Messages List */}
        <div className="space-y-4">
          {loading ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-12 pb-12 text-center">
                <Loader2 className="h-12 w-12 text-green-500 animate-spin mx-auto mb-4" />
                <p className="text-gray-400">Loading messages...</p>
              </CardContent>
            </Card>
          ) : messages.length === 0 ? (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardContent className="pt-12 pb-12 text-center">
                <Mail className="h-16 w-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-gray-400 mb-2">
                  No messages found
                </h3>
                <p className="text-gray-500">
                  {selectedFilter.days < 7 
                    ? 'Try changing the time filter to see more messages'
                    : "You'll see messages from admin here"}
                </p>
              </CardContent>
            </Card>
          ) : (
            <>
              {paginatedMessages.map(message => {
                const isTransfer = isTransferMessage(message.title);
                const transferData = isTransfer ? parseTransferContent(message.content) : null;
                const isSent = message.title === 'TRANSFER_SENT';

                // Transfer message rendering (custom design)
                if (isTransfer && transferData) {
                  return (
                    <Card
                      key={message.id}
                      className={cn(
                        'transition-all duration-200 hover:shadow-lg cursor-pointer overflow-hidden',
                        message.isRead ? 'opacity-75' : '',
                        isSent 
                          ? 'bg-gradient-to-br from-red-950/40 to-slate-900 border-red-600/30 hover:border-red-500/50'
                          : 'bg-gradient-to-br from-green-950/40 to-slate-900 border-green-600/30 hover:border-green-500/50'
                      )}
                      onClick={() => !message.isRead && handleMarkAsRead(message.id)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              'p-2 rounded-lg',
                              isSent ? 'bg-red-500/20' : 'bg-green-500/20'
                            )}>
                              {isSent ? (
                                <ArrowRightLeft className="h-5 w-5 text-red-400" />
                              ) : (
                                <CheckCheck className="h-5 w-5 text-green-400" />
                              )}
                            </div>
                            <div>
                              <CardTitle className={cn(
                                'text-lg font-bold',
                                isSent ? 'text-red-400' : 'text-green-400'
                              )}>
                                {isSent ? '💸 Coins Sent' : '✅ Coins Received'}
                              </CardTitle>
                              <CardDescription className="text-gray-400 text-xs mt-1">
                                {format(new Date(message.createdAt), 'PPp')}
                              </CardDescription>
                            </div>
                          </div>
                          {!message.isRead && (
                            <Badge className={cn(
                              'text-xs',
                              isSent 
                                ? 'bg-red-500/20 text-red-400 border-red-500/30'
                                : 'bg-green-500/20 text-green-400 border-green-500/30'
                            )}>
                              New
                            </Badge>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        {isSent ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-400">Transferred to:</span>
                              <span className="text-white font-medium">{transferData.recipient}</span>
                            </div>
                            <div className="bg-red-900/20 border border-red-600/30 rounded-lg p-3 space-y-2">
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-gray-300">Transfer Amount:</span>
                                <span className="text-white font-semibold">{transferData.amount.toFixed(2)} coins</span>
                              </div>
                              <div className="flex items-center justify-between text-sm">
                                <span className="text-yellow-400">Transfer Charge:</span>
                                <span className="text-yellow-400 font-semibold">{transferData.charge.toFixed(2)} coins</span>
                              </div>
                              <div className="border-t border-red-600/30 pt-2 flex items-center justify-between font-bold">
                                <span className="text-red-300">Total Deducted:</span>
                                <span className="text-red-400 text-lg">{transferData.total.toFixed(2)} coins</span>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-gray-400">Received from:</span>
                              <span className="text-white font-medium">{transferData.senderName}</span>
                            </div>
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-gray-500">Email:</span>
                              <span className="text-gray-400">{transferData.senderEmail}</span>
                            </div>
                            <div className="bg-green-900/20 border border-green-600/30 rounded-lg p-4">
                              <div className="flex items-center justify-between">
                                <span className="text-green-300 font-semibold">Amount Credited:</span>
                                <span className="text-green-400 font-bold text-2xl">+{transferData.amount.toFixed(2)} coins</span>
                              </div>
                            </div>
                            <p className="text-green-300/80 text-sm text-center">
                              Your account has been credited successfully
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                }

                // Regular message rendering (existing style)
                return (
                  <Card
                    key={message.id}
                    className={cn(
                      'bg-slate-800/50 border transition-all duration-200 hover:bg-slate-800/70 cursor-pointer',
                      message.isRead
                        ? 'border-slate-700'
                        : 'border-green-500/30 shadow-lg shadow-green-500/10'
                    )}
                    onClick={() => !message.isRead && handleMarkAsRead(message.id)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          <div className="mt-1">
                            {message.isRead ? (
                              <MailOpen className="h-5 w-5 text-gray-500" />
                            ) : (
                              <Mail className="h-5 w-5 text-green-400" />
                            )}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2 flex-wrap">
                              <CardTitle className="text-white text-lg">
                                {message.title}
                              </CardTitle>
                              {!message.isRead && (
                                <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
                                  New
                                </Badge>
                              )}
                            </div>
                            <CardDescription className="text-gray-400 text-sm">
                              {format(new Date(message.createdAt), 'PPp')}
                            </CardDescription>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge
                            className={cn(
                              'flex items-center gap-1.5',
                              getMessageTypeColor(message.type)
                            )}
                          >
                            {getMessageIcon(message.type, message.title)}
                            <span className="text-xs font-medium hidden sm:inline">
                              {message.type}
                            </span>
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-300 whitespace-pre-wrap leading-relaxed text-sm sm:text-base">
                        {message.content}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-6 px-4 py-4 bg-slate-800/30 rounded-lg">
                  <div className="text-sm text-gray-400 text-center sm:text-left">
                    Showing {startIndex + 1}-{Math.min(endIndex, messages.length)} of {messages.length} messages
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}
