'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { 
  Users, 
  Search, 
  RefreshCw,
  AlertCircle,
  UserCheck,
  UserX,
  Calendar,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { PartnersTable } from './components/PartnersTable';
import { UserDetailsModal } from './components/UserDetailsModal';
import { Logger } from '@/utils/logger';

/**
 * Interface for User data from API
 */
interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'PENDING' | 'APPROVED' | 'RESTRICTED';
  contact?: string;
  contactUrl?: string;
  website?: string;
  phone?: string;
  promoCode?: string | null;
  emailVerified?: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Interface for API response statistics
 */
interface UserStats {
  pending: number;
  approved: number;
  restricted: number;
  totalPartners: number;
  currentMonthPartners: number;
  last30DaysApproved: number;
}

/**
 * Admin Partners Management page
 * Provides comprehensive partner oversight and management capabilities
 * Features: View all users, approve/restrict accounts, edit user details
 */
function AdminPartnersPage() {
  // State management for users data and UI
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<UserStats>({ 
    pending: 0, 
    approved: 0, 
    restricted: 0, 
    totalPartners: 0,
    currentMonthPartners: 0,
    last30DaysApproved: 0
  });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('pending'); // Default to pending
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  
  const logger = new Logger('AdminPartnersPage');

  /**
   * Fetches users data from API
   * Updates both users list and statistics
   */
  const fetchUsers = async (showRefreshIndicator = false) => {
    if (showRefreshIndicator) setRefreshing(true);
    
    try {
      const response = await fetch('/api/admin/users');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch users');
      }

      setUsers(data.users);
      setStats(data.stats);
      logger.info(`Fetched ${data.users.length} users from API`);
    } catch (error) {
      logger.error('Failed to fetch users:', error);
      toast.error('Failed to load partners', {
        description: 'Unable to fetch partner data. Please try again.'
      });
    } finally {
      setLoading(false);
      if (showRefreshIndicator) setRefreshing(false);
    }
  };

  /**
   * Updates user data via API
   * Refreshes the users list after successful update
   */
  const updateUser = async (userId: string, updates: Partial<User>) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update user');
      }

      // Update local state immediately for better UX
      setUsers(prevUsers => 
        prevUsers.map(user => 
          user.id === userId ? { ...user, ...updates } : user
        )
      );

      // Update stats
      await fetchUsers();
      
      logger.info(`User updated successfully: ${userId} with updates: ${JSON.stringify(updates)}`);
      toast.success('User Updated!', {
        description: 'Partner information has been updated successfully.'
      });
    } catch (error) {
      logger.error(`Failed to update user ${userId}:`, error);
      toast.error('Update Failed', {
        description: error instanceof Error ? error.message : 'Failed to update user. Please try again.'
      });
      throw error; // Re-throw to handle in calling component
    }
  };

  /**
   * Handles user view/edit modal
   */
  const handleUserView = (user: User) => {
    setSelectedUser(user);
    setIsModalOpen(true);
  };

  /**
   * Permanently deletes a user from the database
   */
  const deleteUser = async (userId: string) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete user');
      }

      // Remove user from local state immediately for better UX
      setUsers(prevUsers => prevUsers.filter(user => user.id !== userId));
      
      // Refresh data to get updated stats
      await fetchUsers();
      
      logger.info(`User deleted successfully: ${userId}`);
      toast.success('User Deleted', {
        description: 'Partner account has been permanently deleted.'
      });
    } catch (error) {
      logger.error(`Failed to delete user ${userId}:`, error);
      toast.error('Delete Failed', {
        description: error instanceof Error ? error.message : 'Failed to delete user. Please try again.'
      });
      throw error; // Re-throw to handle in calling component
    }
  };

  /**
   * Filters users based on search term and status with enhanced filtering options
   * When search term is present, it searches across ALL users regardless of status filter
   */
  const filterUsers = () => {
    let filtered = users;

    // Apply search filter first
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(user => 
        user.name.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.phone?.toLowerCase().includes(term) ||
        user.website?.toLowerCase().includes(term) ||
        user.promoCode?.toLowerCase().includes(term)
      );
      
      // When searching, show ALL matching users regardless of status filter
      // This allows admin to search and edit any user by email
      setFilteredUsers(filtered);
      setTotalPages(Math.ceil(filtered.length / itemsPerPage));
      
      if (currentPage > Math.ceil(filtered.length / itemsPerPage)) {
        setCurrentPage(1);
      }
      return; // Exit early, don't apply status filter when searching
    }

    // Apply status and time-based filters only when NOT searching
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    switch (statusFilter) {
      case 'pending':
        filtered = filtered.filter(user => user.status === 'PENDING');
        // Sort pending users by registration date (oldest first - FIFO)
        filtered.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'approved':
        filtered = filtered.filter(user => user.status === 'APPROVED');
        break;
      case 'restricted':
        filtered = filtered.filter(user => user.status === 'RESTRICTED');
        break;
      case 'current-month':
        filtered = filtered.filter(user => new Date(user.createdAt) >= currentMonthStart);
        break;
      case 'last-30-days-approved':
        filtered = filtered.filter(user => 
          user.status === 'APPROVED' && 
          new Date(user.updatedAt) >= thirtyDaysAgo
        );
        break;
      case 'all':
      default:
        // No additional filtering for 'all'
        break;
    }

    setFilteredUsers(filtered);
    setTotalPages(Math.ceil(filtered.length / itemsPerPage));
    
    // Reset to first page if current page is beyond available pages
    if (currentPage > Math.ceil(filtered.length / itemsPerPage)) {
      setCurrentPage(1);
    }
  };

  /**
   * Gets paginated users for current page
   */
  const getPaginatedUsers = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredUsers.slice(startIndex, endIndex);
  };

  // Effect to fetch users on component mount
  useEffect(() => {
    fetchUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Effect to filter users when search term, status filter, or users change
  useEffect(() => {
    filterUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, statusFilter, users]);

  return (
    <div className="p-6 space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Partners Management</h1>
          <p className="text-white/60">Manage and oversee all affiliate partners</p>
        </div>
        
        <div className="flex gap-3">
          <Button 
            variant="outline" 
            className="border-white/20 text-black hover:text-gray-500 cursor-pointer"
            onClick={() => fetchUsers(true)}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
        </div>
      </div>

      {/* Quick Guide */}
      <Card className="bg-blue-500/10 border-blue-500/30">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg shrink-0">
              <Search className="w-5 h-5 text-blue-300" />
            </div>
            <div className="space-y-1">
              <h3 className="font-semibold text-blue-100">Quick Guide: Search & Edit Users</h3>
              <p className="text-sm text-blue-200/80">
                Use the search box below to find any partner by <strong>email</strong>, name, phone, or website. 
                Click on any user row to view details and <strong>edit their information</strong>.
                You can change status, contact info, website, phone, and promo code.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-colors cursor-pointer"
              onClick={() => setStatusFilter('all')}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Total Partners</p>
                <p className="text-2xl font-bold text-white">
                  {loading ? '...' : stats.totalPartners}
                </p>
              </div>
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Users className="w-6 h-6 text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-colors cursor-pointer"
              onClick={() => setStatusFilter('current-month')}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Current Month</p>
                <p className="text-2xl font-bold text-white">
                  {loading ? '...' : stats.currentMonthPartners}
                </p>
              </div>
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Calendar className="w-6 h-6 text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-colors cursor-pointer"
              onClick={() => setStatusFilter('last-30-days-approved')}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Last 30d Approved</p>
                <p className="text-2xl font-bold text-white">
                  {loading ? '...' : stats.last30DaysApproved}
                </p>
              </div>
              <div className="p-2 bg-green-500/20 rounded-lg">
                <UserCheck className="w-6 h-6 text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={`bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-colors cursor-pointer ${
          statusFilter === 'pending' ? 'ring-2 ring-yellow-400' : ''
        }`} onClick={() => setStatusFilter('pending')}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Pending Approval</p>
                <p className="text-2xl font-bold text-white">
                  {loading ? '...' : stats.pending}
                </p>
              </div>
              <div className="p-2 bg-yellow-500/20 rounded-lg">
                <AlertCircle className="w-6 h-6 text-yellow-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-colors cursor-pointer"
              onClick={() => setStatusFilter('restricted')}>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-white/60 mb-1">Restricted Users</p>
                <p className="text-2xl font-bold text-white">
                  {loading ? '...' : stats.restricted}
                </p>
              </div>
              <div className="p-2 bg-red-500/20 rounded-lg">
                <UserX className="w-6 h-6 text-red-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card className="bg-white/10 backdrop-blur-md border border-white/20">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/50" />
              <Input
                placeholder="🔍 Search by email, name, phone, or website to edit user..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-12 pr-4 py-3 bg-white/5 border-white/30 text-white placeholder:text-white/50 rounded-lg focus:bg-white/10 focus:border-white/50 transition-all duration-200"
              />
              {searchTerm && (
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2">
                  <Badge variant="secondary" className="bg-blue-500/20 text-blue-300 border-blue-500/30">
                    {filteredUsers.length} found
                  </Badge>
                </div>
              )}
            </div>
            {searchTerm && filteredUsers.length > 0 && (
              <div className="w-full sm:w-auto">
                <p className="text-xs text-blue-300 bg-blue-500/10 px-3 py-2 rounded-lg border border-blue-500/20">
                  💡 Click on any row to view and edit user details
                </p>
              </div>
            )}
            <div className="flex items-center gap-3">
              <div className="relative">
                <select 
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1); // Reset to first page when filter changes
                  }}
                  disabled={!!searchTerm}
                  className={`px-4 py-3 bg-gray-800 border rounded-lg text-white text-sm focus:bg-gray-700 transition-all duration-200 ${
                    searchTerm 
                      ? 'opacity-50 cursor-not-allowed border-gray-700' 
                      : 'border-gray-600 focus:border-gray-500 cursor-pointer'
                  }`}
                  style={{
                    backgroundColor: '#1f2937',
                    borderColor: searchTerm ? '#374151' : '#4b5563',
                    color: 'white'
                  }}
                >
                  <option value="all" style={{ backgroundColor: '#1f2937', color: 'white' }}>All Status</option>
                  <option value="pending" style={{ backgroundColor: '#1f2937', color: 'white' }}>Pending</option>
                  <option value="approved" style={{ backgroundColor: '#1f2937', color: 'white' }}>Approved</option>
                  <option value="restricted" style={{ backgroundColor: '#1f2937', color: 'white' }}>Restricted</option>
                  <option value="current-month" style={{ backgroundColor: '#1f2937', color: 'white' }}>Current Month</option>
                  <option value="last-30-days-approved" style={{ backgroundColor: '#1f2937', color: 'white' }}>Last 30d Approved</option>
                </select>
                {searchTerm && (
                  <div className="absolute -top-6 left-0 text-xs text-yellow-300">
                    Status filter disabled while searching
                  </div>
                )}
              </div>
              <Badge variant="secondary" className="bg-white/20 text-white">
                {filteredUsers.length} results
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Partners Table */}
      <Card className="bg-white/10 backdrop-blur-md border border-white/20">
        <CardHeader>
          <CardTitle className="text-white flex items-center justify-between">
            <span>Partner List ({filteredUsers.length})</span>
            {loading && (
              <div className="flex items-center gap-2 text-sm text-white/60">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Loading...
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex items-center gap-3 text-white/60">
                <RefreshCw className="w-5 h-5 animate-spin" />
                Loading partners data...
              </div>
            </div>
          ) : (
            <>
              <PartnersTable 
                users={getPaginatedUsers()}
                onUserUpdate={updateUser}
                onUserView={handleUserView}
                onUserDelete={deleteUser}
              />
              
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-white/10">
                  <div className="text-sm text-white/60">
                    Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredUsers.length)} of {filteredUsers.length} results
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      Previous
                    </Button>
                    
                    <div className="flex items-center gap-1">
                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        const page = i + 1;
                        return (
                          <Button
                            key={page}
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className={`w-8 h-8 p-0 cursor-pointer ${
                              currentPage === page 
                                ? "bg-blue-600 text-white border-blue-600" 
                                : "border-white/20 text-white hover:bg-white/10"
                            }`}
                          >
                            {page}
                          </Button>
                        );
                      })}
                      {totalPages > 5 && (
                        <>
                          <span className="text-white/60 px-2">...</span>
                          <Button
                            variant={currentPage === totalPages ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(totalPages)}
                            className={`w-8 h-8 p-0 cursor-pointer ${
                              currentPage === totalPages 
                                ? "bg-blue-600 text-white border-blue-600" 
                                : "border-white/20 text-white hover:bg-white/10"
                            }`}
                          >
                            {totalPages}
                          </Button>
                        </>
                      )}
                    </div>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      className="border-white/20 text-white hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* User Details Modal */}
      <UserDetailsModal
        user={selectedUser}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedUser(null);
        }}
        onUpdate={updateUser}
      />
    </div>
  );
}

export default AdminPartnersPage;
