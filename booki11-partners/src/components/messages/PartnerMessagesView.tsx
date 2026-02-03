/**
 * Partner Messages View Component
 * Displays last week's messages with read/unread status
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Mail, 
  MailOpen, 
  DollarSign, 
  AlertCircle, 
  CheckCircle, 
  Clock,
  Loader2 
} from 'lucide-react';

interface Message {
  id: string;
  type: string;
  title: string;
  content: string;
  amount: number | null;
  isRead: boolean;
  createdAt: Date;
  metadata?: any;
}

export function PartnerMessagesView() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [markingRead, setMarkingRead] = useState<string | null>(null);

  useEffect(() => {
    fetchMessages();
  }, []);

  const fetchMessages = async () => {
    try {
      const response = await fetch('/api/partner/messages');
      const data = await response.json();

      if (data.success) {
        setMessages(data.data.messages);
        setError(null);
      } else {
        setError(data.message || 'Failed to load messages');
      }
    } catch (err) {
      setError('Network error');
      console.error('Error fetching messages:', err);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (messageId: string) => {
    try {
      setMarkingRead(messageId);
      
      const response = await fetch('/api/partner/messages', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId }),
      });

      if (response.ok) {
        setMessages(prev =>
          prev.map(m => m.id === messageId ? { ...m, isRead: true } : m)
        );
      }
    } catch (err) {
      console.error('Error marking message as read:', err);
    } finally {
      setMarkingRead(null);
    }
  };

  const getMessageIcon = (type: string) => {
    switch (type) {
      case 'WITHDRAWAL_COMPLETED':
        return <DollarSign className="w-5 h-5 text-green-400" />;
      case 'SYSTEM_ALERT':
        return <AlertCircle className="w-5 h-5 text-yellow-400" />;
      default:
        return <Mail className="w-5 h-5 text-blue-400" />;
    }
  };

  const getMessageColor = (type: string) => {
    switch (type) {
      case 'WITHDRAWAL_COMPLETED':
        return 'border-green-500/30 bg-green-950/20';
      case 'SYSTEM_ALERT':
        return 'border-yellow-500/30 bg-yellow-950/20';
      default:
        return 'border-blue-500/30 bg-blue-950/20';
    }
  };

  const formatDate = (date: Date) => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <Card className="bg-slate-900">
        <CardContent className="p-8">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="bg-red-950/20 border-red-800/30">
        <CardContent className="p-8">
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="h-5 w-5" />
            <p>{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const unreadMessages = messages.filter(m => !m.isRead);

  return (
    <div className="space-y-4">
      {/* Summary Card */}
      <Card className="bg-slate-900">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Mail className="w-5 h-5 text-blue-400" />
              </div>
              <div>
                <p className="text-slate-100 font-medium">Last 7 Days Messages</p>
                <p className="text-xs text-slate-400">
                  {unreadMessages.length} unread of {messages.length} total
                </p>
              </div>
            </div>
            {unreadMessages.length > 0 && (
              <Badge className="bg-blue-500 text-white">
                {unreadMessages.length} New
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      {messages.length === 0 ? (
        <Card className="bg-slate-900">
          <CardContent className="p-12">
            <div className="text-center">
              <MailOpen className="h-16 w-16 mx-auto mb-4 text-slate-600" />
              <h3 className="text-lg font-semibold mb-2 text-slate-100">No Messages Yet</h3>
              <p className="text-slate-400">
                You don&apos;t have any messages in the last 7 days.
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {messages.map((message) => (
            <Card
              key={message.id}
              className={`${getMessageColor(message.type)} ${
                !message.isRead ? 'border-l-4' : ''
              } hover:shadow-lg transition-shadow`}
            >
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="p-2 bg-slate-800/50 rounded-lg shrink-0">
                    {getMessageIcon(message.type)}
                  </div>
                  
                  <div className="flex-1 space-y-2">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-semibold text-slate-100 flex items-center gap-2">
                          {message.title}
                          {!message.isRead && (
                            <Badge variant="secondary" className="bg-blue-500 text-white text-xs">
                              New
                            </Badge>
                          )}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <p className="text-xs text-slate-400">
                            {formatDate(message.createdAt)}
                          </p>
                        </div>
                      </div>
                      
                      {message.amount && (
                        <div className="text-right shrink-0">
                          <p className="text-xl font-bold text-green-400">
                            +${message.amount.toFixed(2)}
                          </p>
                          <p className="text-xs text-slate-400">USD</p>
                        </div>
                      )}
                    </div>

                    <p className="text-sm text-slate-300 leading-relaxed">
                      {message.content}
                    </p>

                    {!message.isRead && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => markAsRead(message.id)}
                        disabled={markingRead === message.id}
                        className="mt-2 border-slate-600 text-slate-300 hover:bg-slate-800"
                      >
                        {markingRead === message.id ? (
                          <>
                            <Loader2 className="w-3 h-3 mr-2 animate-spin" />
                            Marking...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-3 h-3 mr-2" />
                            Mark as Read
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

