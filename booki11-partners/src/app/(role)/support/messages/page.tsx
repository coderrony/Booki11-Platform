'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { MessageSquare, Send, Users, User, Loader2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
}

export default function SupportMessagesPage() {
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    recipientType: 'all',
    userEmail: '',
    title: '',
    content: '',
    type: 'INFO',
    expiresInDays: '30',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.content) {
      toast.error('Validation Error', {
        description: 'Please fill in all required fields',
      });
      return;
    }

    if (formData.recipientType === 'specific' && !formData.userEmail) {
      toast.error('Validation Error', {
        description: 'Please enter user email address',
      });
      return;
    }

    try {
      setLoading(true);

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(formData.expiresInDays));

      const payload = {
        userEmail: formData.recipientType === 'all' ? null : formData.userEmail,
        title: formData.title,
        content: formData.content,
        type: formData.type,
        expiresAt: expiresAt.toISOString(),
      };

      const response = await fetch('/api/admin/messages/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Message sent successfully', {
          description: 'Your message has been delivered to the user(s)',
        });

        // Reset form
        setFormData({
          recipientType: 'all',
          userEmail: '',
          title: '',
          content: '',
          type: 'INFO',
          expiresInDays: '30',
        });
      } else {
        throw new Error(data.message || 'Failed to send message');
      }
    } catch (error: any) {
      toast.error('Failed to send message', {
        description: error.message || 'An error occurred while sending the message',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto py-6 px-4 max-w-4xl">
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20">
            <MessageSquare className="h-6 w-6 text-blue-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Send Message to Users</h1>
            <p className="text-gray-400 text-sm">
              Send notifications and messages to users
            </p>
          </div>
        </div>
      </div>

      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white">Compose Message</CardTitle>
          <CardDescription className="text-gray-400">
            Send a message to all users or a specific user
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Recipient Type */}
            <div className="space-y-2">
              <Label htmlFor="recipientType" className="text-gray-300">Recipient</Label>
              <Select
                value={formData.recipientType}
                onValueChange={(value) =>
                  setFormData({ ...formData, recipientType: value, userEmail: '' })
                }
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="all" className="text-white hover:bg-slate-700">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>All Users (Broadcast)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="specific" className="text-white hover:bg-slate-700">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span>Specific User</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* User Email Input */}
            {formData.recipientType === 'specific' && (
              <div className="space-y-2">
                <Label htmlFor="userEmail" className="text-gray-300">User Email Address *</Label>
                <Input
                  id="userEmail"
                  type="email"
                  placeholder="user@example.com"
                  value={formData.userEmail}
                  onChange={(e) =>
                    setFormData({ ...formData, userEmail: e.target.value })
                  }
                  className="bg-slate-700/50 border-slate-600 text-white placeholder:text-gray-500"
                  required
                />
                <p className="text-xs text-gray-500">Enter the email address of the user you want to send a message to</p>
              </div>
            )}

            {/* Message Type */}
            <div className="space-y-2">
              <Label htmlFor="type" className="text-gray-300">Message Type</Label>
              <Select
                value={formData.type}
                onValueChange={(value) =>
                  setFormData({ ...formData, type: value })
                }
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="INFO" className="text-white hover:bg-slate-700">Info</SelectItem>
                  <SelectItem value="PROMOTION" className="text-white hover:bg-slate-700">Promotion</SelectItem>
                  <SelectItem value="WARNING" className="text-white hover:bg-slate-700">Warning</SelectItem>
                  <SelectItem value="ALERT" className="text-white hover:bg-slate-700">Alert</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label htmlFor="title" className="text-gray-300">Message Title *</Label>
              <Input
                id="title"
                placeholder="Enter message title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="bg-slate-700/50 border-slate-600 text-white placeholder:text-gray-500"
                required
              />
            </div>

            {/* Content */}
            <div className="space-y-2">
              <Label htmlFor="content" className="text-gray-300">Message Content *</Label>
              <Textarea
                id="content"
                placeholder="Enter your message here..."
                value={formData.content}
                onChange={(e) =>
                  setFormData({ ...formData, content: e.target.value })
                }
                rows={6}
                className="bg-slate-700/50 border-slate-600 text-white placeholder:text-gray-500"
                required
              />
            </div>

            {/* Expiry */}
            <div className="space-y-2">
              <Label htmlFor="expiresInDays" className="text-gray-300">Expires In (Days)</Label>
              <Select
                value={formData.expiresInDays}
                onValueChange={(value) =>
                  setFormData({ ...formData, expiresInDays: value })
                }
              >
                <SelectTrigger className="bg-slate-700/50 border-slate-600 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="7" className="text-white hover:bg-slate-700">7 Days</SelectItem>
                  <SelectItem value="14" className="text-white hover:bg-slate-700">14 Days</SelectItem>
                  <SelectItem value="30" className="text-white hover:bg-slate-700">30 Days</SelectItem>
                  <SelectItem value="60" className="text-white hover:bg-slate-700">60 Days</SelectItem>
                  <SelectItem value="90" className="text-white hover:bg-slate-700">90 Days</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Submit Button */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Send Message
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Information Card */}
      <Card className="mt-6 bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm text-white">
            <CheckCircle className="h-4 w-4 text-green-400" />
            Message Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-gray-400 space-y-2">
          <ul className="list-disc list-inside space-y-1">
            <li>Broadcast messages are sent to all users</li>
            <li>Specific messages require valid user email address</li>
            <li>Users can see messages from the last 7 days in their message inbox</li>
            <li>Messages will expire after the selected number of days</li>
            <li>Use appropriate message types for better visibility</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
