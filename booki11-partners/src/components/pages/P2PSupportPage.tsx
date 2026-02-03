'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  Search, 
  Plus, 
  Eye,
  MessageCircle,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  User,
  Calendar,
  Hash,
  ArrowUpRight
} from "lucide-react";
import { useState } from "react";
import { dashboardLogger } from '@/utils/logger';

interface P2PSupportPageProps {
  userRole: 'admin' | 'support';
}

interface SupportTicket {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'in-progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  createdAt: string;
  updatedAt: string;
  assignedTo?: string;
  customerName: string;
  customerEmail: string;
  category: 'payment' | 'account' | 'technical' | 'general';
}

/**
 * P2P Support page component shared between admin and support roles
 * Provides ticket management functionality with role-based permissions
 */
export function P2PSupportPage({ userRole }: P2PSupportPageProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterPriority, setFilterPriority] = useState('all');

  // Mock support tickets data
  const mockTickets: SupportTicket[] = [
    {
      id: 'TK-001',
      title: 'Payment Gateway Issue',
      description: 'Unable to process payment through main gateway',
      status: 'open',
      priority: 'high',
      createdAt: '2025-09-25T10:30:00Z',
      updatedAt: '2025-09-25T10:30:00Z',
      customerName: 'John Doe',
      customerEmail: 'john@example.com',
      category: 'payment'
    },
    {
      id: 'TK-002',
      title: 'Account Verification Problem',
      description: 'Customer unable to verify account with documents',
      status: 'in-progress',
      priority: 'medium',
      createdAt: '2025-09-25T09:15:00Z',
      updatedAt: '2025-09-25T11:45:00Z',
      assignedTo: 'Sarah Wilson',
      customerName: 'Alice Smith',
      customerEmail: 'alice@example.com',
      category: 'account'
    },
    {
      id: 'TK-003',
      title: 'Website Loading Issues',
      description: 'Dashboard not loading properly on mobile devices',
      status: 'resolved',
      priority: 'low',
      createdAt: '2025-09-24T14:20:00Z',
      updatedAt: '2025-09-25T08:30:00Z',
      assignedTo: 'Mike Johnson',
      customerName: 'Bob Wilson',
      customerEmail: 'bob@example.com',
      category: 'technical'
    },
    {
      id: 'TK-004',
      title: 'Commission Calculation Error',
      description: 'Partner reporting incorrect commission calculations',
      status: 'open',
      priority: 'urgent',
      createdAt: '2025-09-25T12:00:00Z',
      updatedAt: '2025-09-25T12:00:00Z',
      customerName: 'Emma Davis',
      customerEmail: 'emma@example.com',
      category: 'payment'
    }
  ];

  // Log page access
  useState(() => {
    dashboardLogger.info(`P2P Support page accessed by ${userRole}`);
    dashboardLogger.business('Support tickets loaded', 'page-access');
  });

  // Get status badge styling
  const getStatusBadge = (status: string) => {
    const styles = {
      'open': { bg: 'bg-blue-100', text: 'text-blue-800', icon: <AlertCircle className="w-3 h-3" /> },
      'in-progress': { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: <Clock className="w-3 h-3" /> },
      'resolved': { bg: 'bg-green-100', text: 'text-green-800', icon: <CheckCircle className="w-3 h-3" /> },
      'closed': { bg: 'bg-gray-100', text: 'text-gray-800', icon: <XCircle className="w-3 h-3" /> }
    };
    const style = styles[status as keyof typeof styles];
    return (
      <Badge className={`${style.bg} ${style.text} flex items-center gap-1`}>
        {style.icon}
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  // Get priority badge styling
  const getPriorityBadge = (priority: string) => {
    const styles = {
      'low': { bg: 'bg-gray-100', text: 'text-gray-600' },
      'medium': { bg: 'bg-blue-100', text: 'text-blue-600' },
      'high': { bg: 'bg-orange-100', text: 'text-orange-600' },
      'urgent': { bg: 'bg-red-100', text: 'text-red-600' }
    };
    const style = styles[priority as keyof typeof styles];
    return (
      <Badge className={`${style.bg} ${style.text}`}>
        {priority.charAt(0).toUpperCase() + priority.slice(1)}
      </Badge>
    );
  };

  // Filter tickets based on search and filters
  const filteredTickets = mockTickets.filter(ticket => {
    const matchesSearch = ticket.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         ticket.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || ticket.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || ticket.priority === filterPriority;
    
    return matchesSearch && matchesStatus && matchesPriority;
  });

  // Handle ticket actions
  const handleTicketAction = (ticketId: string, action: string) => {
    dashboardLogger.business(`Ticket ${action} action performed`, `ticket-${ticketId}`);
    // Here you would implement actual ticket management logic
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">P2P Support</h1>
          <p className="text-white/60">
            {userRole === 'admin' ? 'Manage and oversee all support tickets' : 'Handle customer support requests'}
          </p>
        </div>
        
        {/* Action buttons - different based on role */}
        <div className="flex gap-3">
          {userRole === 'admin' && (
            <Button 
              variant="outline" 
              className="border-white/20 text-white hover:bg-white/10"
              onClick={() => handleTicketAction('new', 'export')}
            >
              <ArrowUpRight className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          )}
          
          <Button 
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => handleTicketAction('new', 'create')}
          >
            <Plus className="w-4 h-4 mr-2" />
            New Ticket
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-white/10 backdrop-blur-md border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Open Tickets</p>
                <p className="text-2xl font-bold text-white">
                  {mockTickets.filter(t => t.status === 'open').length}
                </p>
              </div>
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <AlertCircle className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">In Progress</p>
                <p className="text-2xl font-bold text-white">
                  {mockTickets.filter(t => t.status === 'in-progress').length}
                </p>
              </div>
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <Clock className="w-6 h-6 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Resolved Today</p>
                <p className="text-2xl font-bold text-white">
                  {mockTickets.filter(t => t.status === 'resolved').length}
                </p>
              </div>
              <div className="p-2 bg-green-500/20 rounded-lg">
                <CheckCircle className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Response Time</p>
                <p className="text-2xl font-bold text-white">2.4h</p>
              </div>
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <MessageCircle className="w-6 h-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="bg-white/10 backdrop-blur-md border border-white/20">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-white/40" />
              <Input
                placeholder="Search tickets, customers, or ticket ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white/10 border-white/20 text-white placeholder:text-white/40"
              />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white text-sm"
            >
              <option value="all">All Status</option>
              <option value="open">Open</option>
              <option value="in-progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            {/* Priority Filter */}
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-3 py-2 bg-white/10 border border-white/20 rounded-md text-white text-sm"
            >
              <option value="all">All Priority</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      <Card className="bg-white/10 backdrop-blur-md border border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center gap-2">
            <Hash className="w-5 h-5" />
            Support Tickets ({filteredTickets.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-white/10">
                <tr className="text-left">
                  <th className="p-4 text-white/80 font-medium">Ticket ID</th>
                  <th className="p-4 text-white/80 font-medium">Title</th>
                  <th className="p-4 text-white/80 font-medium">Customer</th>
                  <th className="p-4 text-white/80 font-medium">Status</th>
                  <th className="p-4 text-white/80 font-medium">Priority</th>
                  <th className="p-4 text-white/80 font-medium">Created</th>
                  <th className="p-4 text-white/80 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredTickets.map((ticket) => (
                  <tr key={ticket.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <span className="text-blue-400 font-mono text-sm">{ticket.id}</span>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="text-white font-medium">{ticket.title}</p>
                        <p className="text-white/60 text-sm truncate max-w-xs">{ticket.description}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                          <User className="w-4 h-4 text-white" />
                        </div>
                        <div>
                          <p className="text-white text-sm">{ticket.customerName}</p>
                          <p className="text-white/60 text-xs">{ticket.customerEmail}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      {getStatusBadge(ticket.status)}
                    </td>
                    <td className="p-4">
                      {getPriorityBadge(ticket.priority)}
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 text-white/60 text-sm">
                        <Calendar className="w-3 h-3" />
                        {new Date(ticket.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-white/20 text-white hover:bg-white/10"
                          onClick={() => handleTicketAction(ticket.id, 'view')}
                        >
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-white/20 text-white hover:bg-white/10"
                          onClick={() => handleTicketAction(ticket.id, 'message')}
                        >
                          <MessageCircle className="w-3 h-3" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
