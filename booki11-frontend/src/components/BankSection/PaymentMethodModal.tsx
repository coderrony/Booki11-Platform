'use client';
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { walletApi } from '@/lib/apis/walletApi';

interface PaymentMethodModalProps {
  onClose: () => void;
  onSuccess: () => void;
  editData?: {
    id: string;
    methodName: string;
    accountNumber: string;
    paymentDetails: string;
  };
}

export default function PaymentMethodModal({ onClose, onSuccess, editData }: PaymentMethodModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    methodName: editData?.methodName || '',
    accountNumber: editData?.accountNumber || '',
    paymentDetails: editData?.paymentDetails || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (editData) {
        const data = await walletApi.updatePaymentMethod(editData.id, formData) as any;
        if (data.success) {
          onSuccess();
        } else {
          setError(data.message || 'Failed to update payment method');
        }
      } else {
        const data = await walletApi.createPaymentMethod(formData) as any;
        if (data.success) {
          onSuccess();
        } else {
          setError(data.message || 'Failed to create payment method');
        }
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="bg-[#1a1f2e] border-[#2c3e50] w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-[#00d084]">
                {editData ? 'Edit Payment Method' : 'Add Payment Method'}
              </CardTitle>
              <CardDescription className="text-gray-400">
                {editData ? 'Update your payment method details' : 'Add a new payment method for P2P trading'}
              </CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} className="text-gray-400 hover:text-[#00d084]">
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="methodName" className="text-gray-300">Payment Method Name</Label>
              <Input
                id="methodName"
                type="text"
                placeholder="e.g.,Bkash-personal,Bank Transfer, PayPal, etc."
                value={formData.methodName}
                onChange={(e) => setFormData(prev => ({ ...prev, methodName: e.target.value }))}
                className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="accountNumber" className="text-gray-300">Account Number</Label>
              <Input
                id="accountNumber"
                type="number"
                placeholder="Enter account number"
                value={formData.accountNumber}
                onChange={(e) => setFormData(prev => ({ ...prev, accountNumber: e.target.value }))}
                className="
                bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400
                  [appearance:textfield] 
                  [&::-webkit-outer-spin-button]:appearance-none 
                  [&::-webkit-inner-spin-button]:appearance-none
                "
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentDetails" className="text-gray-300">Payment Details</Label>
              <Input
                id="paymentDetails"
                type="text"
                placeholder="Additional details (e.g., personal/agent account)"
                value={formData.paymentDetails}
                onChange={(e) => setFormData(prev => ({ ...prev, paymentDetails: e.target.value }))}
                className="bg-[#2c3e50] border-[#34495e] text-white placeholder-gray-400"
                required
              />
            </div>

            {error && (
              <div className="text-red-400 text-sm bg-red-900/20 p-3 rounded-md">
                {error}
              </div>
            )}

            <div className="flex space-x-3">
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="flex-1 border-[#2c3e50] text-gray-300 hover:bg-[#2c3e50]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading || !formData.methodName || !formData.accountNumber || !formData.paymentDetails}
                className="flex-1 bg-[#00d084] hover:bg-[#00b874] text-white"
              >
                {loading ? (editData ? 'Updating...' : 'Adding...') : (editData ? 'Update Method' : 'Add Method')}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
