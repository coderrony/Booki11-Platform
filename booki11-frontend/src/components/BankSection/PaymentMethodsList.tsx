'use client';
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreditCard, Edit, Trash2, Plus, AlertTriangle } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';
import PaymentMethodModal from './PaymentMethodModal';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface PaymentMethod {
  id: string;
  methodName: string;
  accountNumber: string;
  paymentDetails: string;
  createdAt: string;
}

export default function PaymentMethodsList() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  
  // Delete dialog state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [methodToDelete, setMethodToDelete] = useState<PaymentMethod | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await walletApi.getPaymentMethods() as any;

      if (data.success) {
        setPaymentMethods(data.data);
      } else {
        setError(data.message || 'Failed to fetch payment methods');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = async (method: PaymentMethod) => {
    // Check if payment method is used in active orders
    try {
      const ordersData = await walletApi.getMyP2POrders({ limit: 100, offset: 0 }) as any;
      if (ordersData.success) {
        const activeOrders = ordersData.data.filter((order: any) => order.status === 'OPEN');
        const isUsedInOrder = activeOrders.some((order: any) => {
          const methods = order.paymentMethods;
          return Object.keys(methods).includes(method.id);
        });

        if (isUsedInOrder) {
          setError('Cannot delete this payment method. It is currently used in active buy/sell orders. Please delete those orders first.');
          return;
        }
      }
    } catch (err) {
      console.error('Error checking order usage:', err);
    }

    setMethodToDelete(method);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!methodToDelete) return;

    try {
      setDeleting(true);
      setError('');
      const data = await walletApi.deletePaymentMethod(methodToDelete.id) as any;
      if (data.success) {
        setPaymentMethods(prev => prev.filter(method => method.id !== methodToDelete.id));
        setDeleteDialogOpen(false);
        setMethodToDelete(null);
      } else {
        setError(data.message || 'Failed to delete payment method');
        setDeleteDialogOpen(false);
        setMethodToDelete(null);
      }
    } catch {
      setError('Network error. Please try again.');
      setDeleteDialogOpen(false);
      setMethodToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleEdit = (method: PaymentMethod) => {
    setEditingMethod(method);
    setShowModal(true);
  };

  const handleModalSuccess = () => {
    setShowModal(false);
    setEditingMethod(null);
    fetchPaymentMethods();
  };

  if (loading) {
    return (
      <div className="text-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00d084] mx-auto mb-4"></div>
        <div className="text-gray-400">Loading payment methods...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <Card className="bg-[#1a1f2e] border-[#2c3e50]">
          <CardContent className="py-8 text-center">
            <div className="text-red-400 mb-4">{error}</div>
            <Button onClick={() => {
              setError('');
              fetchPaymentMethods();
            }} className="bg-[#00d084] hover:bg-[#00b874]">
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <>
      {paymentMethods.length === 0 ? (
        <Card className="bg-[#1a1f2e] border-[#2c3e50]">
          <CardContent className="py-12 text-center">
            <CreditCard className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-400 mb-2">
              No payment methods added
            </h3>
            <p className="text-gray-500 mb-6">
              Add a payment method to start trading
            </p>
            <Button
              onClick={() => setShowModal(true)}
              className="bg-[#00d084] hover:bg-[#00b874] text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Payment Method
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {paymentMethods.map((method) => (
            <Card key={method.id} className="bg-[#1a1f2e] border-[#2c3e50] hover:border-[#00d084] transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-[#00d084] rounded-full flex items-center justify-center">
                      <CreditCard className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-[#00d084] text-lg">{method.methodName}</CardTitle>
                      <p className="text-gray-400 text-sm">Account: {method.accountNumber}</p>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(method)}
                      className="border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteClick(method)}
                      className="border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="text-sm text-gray-400">Details:</div>
                  <div className="text-white bg-[#2c3e50] p-3 rounded-md">
                    {method.paymentDetails}
                  </div>
                  <div className="text-xs text-gray-500">
                    Added: {new Date(method.createdAt).toLocaleDateString()}
                  </div>
                  <Badge variant="outline" className="bg-green-600/20 border-green-600 text-green-600">
                    Active
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Professional Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="bg-[#1a1f2e] border-[#2c3e50] text-white">
          <DialogHeader>
            <DialogTitle className="text-red-400 text-xl flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              Delete Payment Method
            </DialogTitle>
            <DialogDescription className="text-gray-400">
              Are you sure you want to delete this payment method?
            </DialogDescription>
          </DialogHeader>
          
          {methodToDelete && (
            <div className="bg-[#2c3e50]/50 p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Method Name:</span>
                <span className="text-white font-semibold">{methodToDelete.methodName}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Account Number:</span>
                <span className="text-white font-semibold">{methodToDelete.accountNumber}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">Details:</span>
                <span className="text-white text-xs">{methodToDelete.paymentDetails}</span>
              </div>
            </div>
          )}

          <div className="bg-yellow-900/20 border border-yellow-600/30 p-3 rounded-lg">
            <p className="text-yellow-300 text-sm">
              ⚠️ This action cannot be undone. This payment method will be permanently removed.
            </p>
          </div>

          <div className="bg-blue-900/20 border border-blue-600/30 p-3 rounded-lg">
            <p className="text-blue-300 text-xs">
              ℹ️ If this payment method is used in active orders, deletion will be prevented.
            </p>
          </div>

          <DialogFooter className="flex gap-2">
            <Button
              onClick={() => {
                setDeleteDialogOpen(false);
                setMethodToDelete(null);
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
              {deleting ? 'Deleting...' : 'Delete Payment Method'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {showModal && (
        <PaymentMethodModal
          onClose={() => {
            setShowModal(false);
            setEditingMethod(null);
          }}
          onSuccess={handleModalSuccess}
          editData={editingMethod || undefined}
        />
      )}
    </>
  );
}
