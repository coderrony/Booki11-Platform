/**
 * User Management Dashboard
 * Main component for searching and managing users
 */

'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { Search, User, Mail, Phone, Calendar, Wallet, Edit, Loader2 } from 'lucide-react';
import { UserEditDialog } from './UserEditDialog';
import { BalanceAdjustmentDialog } from './BalanceAdjustmentDialog';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  isActive: boolean;
  emailVerified: boolean;
  country: string | null;
  createdAt: string;
  wallet: {
    balance: number;
    lockedBalance: number;
  } | null;
}

interface SearchResult {
  users: User[];
  totalCount: number;
  limit: number;
  offset: number;
}

interface Props {
  readOnly?: boolean;
}

export function UserManagementDashboard({ readOnly = false }: Props) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult | null>(null);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showBalanceDialog, setShowBalanceDialog] = useState(false);

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      toast.error('Validation Error', {
        description: 'Please enter a search query'
      });
      return;
    }

    setSearching(true);
    try {
      const response = await fetch(
        `/api/backend-proxy/users/search?query=${encodeURIComponent(searchQuery.trim())}`
      );

      const data = await response.json();

      if (data.success) {
        setSearchResults(data.data);
        toast.success('Search Complete', {
          description: `Found ${data.data.totalCount} user(s)`
        });
      } else {
        toast.error('Search Failed', {
          description: data.message || 'Unable to search users'
        });
        setSearchResults(null);
      }
    } catch (error) {
      console.error('Search error:', error);
      toast.error('Search Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setSearching(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setShowEditDialog(true);
  };

  const handleAdjustBalance = (user: User) => {
    setSelectedUser(user);
    setShowBalanceDialog(true);
  };

  const handleUserUpdated = () => {
    // Refresh search results
    if (searchQuery.trim()) {
      handleSearch();
    }
    setShowEditDialog(false);
    setShowBalanceDialog(false);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <Card className="bg-slate-900">
        <CardHeader>
          <CardTitle className="text-slate-100 flex items-center gap-2">
            <Search className="w-5 h-5" />
            Search Users
          </CardTitle>
          <CardDescription className="text-slate-400">
            Search by email, name, or phone number
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <div className="flex-1">
              <Label htmlFor="searchQuery" className="text-slate-300">Search Query</Label>
              <Input
                id="searchQuery"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Enter email, name, or phone..."
                className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              />
            </div>
            <div className="flex items-end">
              <Button
                onClick={handleSearch}
                disabled={searching || !searchQuery.trim()}
                className="bg-blue-600 hover:bg-blue-700 text-white transition-colors"
              >
                {searching ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 mr-2" />
                    Search
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      {searchResults && searchResults.users.length > 0 && (
        <Card className="bg-slate-900">
          <CardHeader>
            <CardTitle className="text-slate-100">
              Search Results ({searchResults.totalCount})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {searchResults.users.map((user) => (
                <div
                  key={user.id}
                  className="p-4 bg-slate-800/50 border border-slate-700 rounded-lg hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 space-y-3">
                      {/* User Basic Info */}
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center">
                          <User className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-slate-100">
                            {user.firstName} {user.lastName}
                          </h3>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant={user.isActive ? 'default' : 'destructive'}>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                            <Badge variant={user.emailVerified ? 'default' : 'secondary'}>
                              {user.emailVerified ? 'Verified' : 'Unverified'}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      {/* Contact Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
                        <div className="flex items-center gap-2 text-slate-300">
                          <Mail className="w-4 h-4 text-slate-400" />
                          <span>{user.email}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <Phone className="w-4 h-4 text-slate-400" />
                          <span>{user.phone}</span>
                        </div>
                        <div className="flex items-center gap-2 text-slate-300">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span>{formatDate(user.createdAt)}</span>
                        </div>
                      </div>

                      {/* Wallet Info */}
                      {user.wallet && (
                        <div className="flex items-center gap-4 p-3 bg-slate-900/50 rounded-lg">
                          <Wallet className="w-5 h-5 text-green-400" />
                          <div className="flex gap-6">
                            <div>
                              <p className="text-xs text-slate-400">Balance</p>
                              <p className="text-lg font-semibold text-green-400">
                                ${Number(user.wallet.balance).toFixed(2)}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-slate-400">Locked</p>
                              <p className="text-lg font-semibold text-yellow-400">
                                ${Number(user.wallet.lockedBalance).toFixed(2)}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    {!readOnly && (
                      <div className="flex flex-col gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleEditUser(user)}
                          className="bg-blue-600 hover:bg-blue-700 text-white transition-colors"
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleAdjustBalance(user)}
                          className="bg-green-600 hover:bg-green-700 text-white transition-colors"
                        >
                          <Wallet className="w-4 h-4 mr-2" />
                          Balance
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Results */}
      {searchResults && searchResults.users.length === 0 && (
        <Card className="bg-slate-900">
          <CardContent className="py-12 text-center">
            <User className="w-12 h-12 mx-auto text-slate-600 mb-4" />
            <h3 className="text-lg font-semibold text-slate-300 mb-2">No Users Found</h3>
            <p className="text-slate-500">
              No users match your search query. Try a different search term.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Edit Dialog */}
      {selectedUser && (
        <UserEditDialog
          user={selectedUser}
          open={showEditDialog}
          onOpenChange={setShowEditDialog}
          onSuccess={handleUserUpdated}
        />
      )}

      {/* Balance Adjustment Dialog */}
      {selectedUser && (
        <BalanceAdjustmentDialog
          user={selectedUser}
          open={showBalanceDialog}
          onOpenChange={setShowBalanceDialog}
          onSuccess={handleUserUpdated}
        />
      )}
    </div>
  );
}

