/**
 * Withdrawal Management Component
 * Displays pending withdrawals and allows admin to process them
 */

'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { CheckCircle, AlertCircle, Loader2, DollarSign, Search, ChevronLeft, ChevronRight } from 'lucide-react';

interface PendingWithdrawal {
  userId: string;
  userName: string;
  userEmail: string;
  promoCode: string | null;
  amount: number;
  weekStartDate: Date;
  weekEndDate: Date;
  weekLabel: string;
  commissionCount: number;
}

export function WithdrawalManagement() {
  const [withdrawals, setWithdrawals] = useState<PendingWithdrawal[]>([]);
  const [filteredWithdrawals, setFilteredWithdrawals] = useState<PendingWithdrawal[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<string | null>(null);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<PendingWithdrawal | null>(null);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [searchEmail, setSearchEmail] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    fetchPendingWithdrawals();
  }, []);

  const fetchPendingWithdrawals = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/admin/withdrawals/pending');
      const data = await response.json();

      if (data.success) {
        setWithdrawals(data.data);
        setFilteredWithdrawals(data.data);
        setError(null);
      } else {
        setError(data.message || 'Failed to fetch pending withdrawals');
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Error fetching withdrawals:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter withdrawals by email search
  useEffect(() => {
    if (searchEmail.trim()) {
      const filtered = withdrawals.filter(w =>
        w.userEmail.toLowerCase().includes(searchEmail.toLowerCase()) ||
        w.userName.toLowerCase().includes(searchEmail.toLowerCase())
      );
      setFilteredWithdrawals(filtered);
    } else {
      setFilteredWithdrawals(withdrawals);
    }
    setCurrentPage(1); // Reset to first page on search
  }, [searchEmail, withdrawals]);

  const handleCompleteWithdrawal = async () => {
    if (!selectedWithdrawal) return;

    try {
      setProcessing(selectedWithdrawal.userId);

      const response = await fetch('/api/admin/withdrawals/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedWithdrawal.userId,
          weekStartDate: selectedWithdrawal.weekStartDate,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        // Refresh the list
        await fetchPendingWithdrawals();
        setSelectedWithdrawal(null);
        setNotes('');
      } else {
        // Error is shown by parent component via toast
      }
    } catch (err) {
      console.error('Error completing withdrawal:', err);
    } finally {
      setProcessing(null);
    }
  };

  // Pagination
  const totalPages = Math.ceil(filteredWithdrawals.length / itemsPerPage);
  const paginatedWithdrawals = filteredWithdrawals.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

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
      <Card className="border-red-800/30 bg-red-950/20">
        <CardContent className="p-8">
          <div className="flex items-center gap-2 text-red-400">
            <AlertCircle className="h-5 w-5" />
            <p>{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const totalPendingAmount = withdrawals.reduce((sum, w) => sum + w.amount, 0);

  return (
    <>
      <Card className="bg-slate-900">
        <CardHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-slate-100">Pending Withdrawals</CardTitle>
                <CardDescription className="text-slate-400">
                  {withdrawals.length} withdrawal{withdrawals.length !== 1 ? 's' : ''} ready for processing
                </CardDescription>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold flex items-center gap-1 text-slate-100">
                  <DollarSign className="h-5 w-5 text-green-400" />
                  {totalPendingAmount.toFixed(2)}
                </div>
                <p className="text-sm text-slate-400">Total Pending</p>
              </div>
            </div>
            
            {/* Search Box */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search by email or name..."
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                className="pl-10 bg-slate-800 border-slate-700 text-slate-100 placeholder:text-slate-400"
              />
              {searchEmail && (
                <Badge className="absolute right-3 top-1/2 transform -translate-y-1/2 bg-blue-500 text-white">
                  {filteredWithdrawals.length} found
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {filteredWithdrawals.length === 0 ? (
            <div className="text-center py-12">
              {searchEmail ? (
                <>
                  <Search className="h-12 w-12 mx-auto mb-4 text-slate-600" />
                  <h3 className="text-lg font-semibold mb-2 text-slate-100">No Results Found</h3>
                  <p className="text-slate-400">
                    No withdrawals match &quot;{searchEmail}&quot;
                  </p>
                </>
              ) : (
                <>
                  <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-400" />
                  <h3 className="text-lg font-semibold mb-2 text-slate-100">All Caught Up!</h3>
                  <p className="text-slate-400">
                    No pending withdrawals to process at this time.
                  </p>
                </>
              )}
            </div>
          ) : (
            <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Partner</TableHead>
                <TableHead>Promo Code</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Commissions</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedWithdrawals.map((withdrawal, index) => (
                <TableRow key={`${withdrawal.userId}-${withdrawal.weekStartDate}-${index}`}>
                  <TableCell>
                    <div>
                      <div className="font-medium">{withdrawal.userName}</div>
                      <div className="text-sm text-muted-foreground">{withdrawal.userEmail}</div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {withdrawal.promoCode ? (
                      <Badge variant="outline">{withdrawal.promoCode}</Badge>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{withdrawal.weekLabel}</div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Badge variant="secondary">{withdrawal.commissionCount}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="font-semibold text-green-600 dark:text-green-400">
                      ${withdrawal.amount.toFixed(2)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      onClick={() => setSelectedWithdrawal(withdrawal)}
                      disabled={processing !== null}
                    >
                      Complete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-4 border-t border-slate-800">
              <div className="text-sm text-slate-400">
                Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredWithdrawals.length)} of {filteredWithdrawals.length} results
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                  disabled={currentPage === 1}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                
                <div className="flex gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 p-0 ${
                        currentPage === page 
                          ? "bg-blue-600 text-white border-blue-600" 
                          : "border-slate-700 text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      {page}
                    </Button>
                  ))}
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                  disabled={currentPage === totalPages}
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50"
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

      {/* Confirmation Dialog */}
      <Dialog open={selectedWithdrawal !== null} onOpenChange={(open) => !open && setSelectedWithdrawal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Complete Withdrawal</DialogTitle>
            <DialogDescription>
              Confirm the withdrawal completion for this partner.
            </DialogDescription>
          </DialogHeader>

          {selectedWithdrawal && (
            <div className="space-y-4">
              <div className="bg-slate-800/50 p-4 rounded-lg space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-slate-300">Partner:</span>
                  <span className="text-sm text-slate-100">{selectedWithdrawal.userName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-slate-300">Email:</span>
                  <span className="text-sm text-slate-100">{selectedWithdrawal.userEmail}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-slate-300">Period:</span>
                  <span className="text-sm text-slate-100">{selectedWithdrawal.weekLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm font-medium text-slate-300">Commissions:</span>
                  <span className="text-sm text-slate-100">{selectedWithdrawal.commissionCount}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-700">
                  <span className="font-semibold text-slate-100">Amount:</span>
                  <span className="font-bold text-green-400">
                    ${selectedWithdrawal.amount.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (Optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about this withdrawal..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setSelectedWithdrawal(null);
                setNotes('');
              }}
              disabled={processing !== null}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCompleteWithdrawal}
              disabled={processing !== null}
            >
              {processing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                'Complete Withdrawal'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

