/**
 * Balance Adjustment Dialog
 * Dialog for adjusting user wallet balance
 */

'use client';

import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { Loader2, Plus, Minus, AlertTriangle } from 'lucide-react';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  wallet: {
    balance: number;
    lockedBalance: number;
  } | null;
}

interface Props {
  user: User;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function BalanceAdjustmentDialog({ user, open, onOpenChange, onSuccess }: Props) {
  const [adjusting, setAdjusting] = useState(false);
  const [type, setType] = useState<'ADD' | 'SUBTRACT'>('ADD');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  const currentBalance = user.wallet ? Number(user.wallet.balance) : 0;

  const handleAdjust = async () => {
    const amountNum = parseFloat(amount);

    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      toast.error('Validation Error', {
        description: 'Please enter a valid amount greater than 0'
      });
      return;
    }

    if (type === 'SUBTRACT' && amountNum > currentBalance) {
      toast.error('Validation Error', {
        description: 'Amount exceeds current balance'
      });
      return;
    }

    setAdjusting(true);
    try {
      const response = await fetch(`/api/backend-proxy/users/${user.id}/adjust-balance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: amountNum,
          type,
          reason: reason.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success('Balance Adjusted', {
          description: `${type === 'ADD' ? 'Added' : 'Subtracted'} $${amountNum.toFixed(2)} ${type === 'ADD' ? 'to' : 'from'} user balance`
        });
        setAmount('');
        setReason('');
        onSuccess();
      } else {
        toast.error('Adjustment Failed', {
          description: data.message || 'Unable to adjust balance'
        });
      }
    } catch (error) {
      console.error('Balance adjustment error:', error);
      toast.error('Adjustment Failed', {
        description: 'Network error. Please try again.'
      });
    } finally {
      setAdjusting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] bg-slate-900 border-slate-800 text-slate-100">
        <DialogHeader>
          <DialogTitle className="text-white">Adjust User Balance</DialogTitle>
          <DialogDescription className="text-slate-400">
            Add or subtract coins from {user.firstName} {user.lastName}&apos;s wallet
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Current Balance Display */}
          <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700">
            <p className="text-sm text-slate-400">Current Balance</p>
            <p className="text-2xl font-bold text-green-400">
              ${currentBalance.toFixed(2)}
            </p>
            {user.wallet && user.wallet.lockedBalance > 0 && (
              <p className="text-xs text-yellow-400 mt-1">
                Locked: ${Number(user.wallet.lockedBalance).toFixed(2)}
              </p>
            )}
          </div>

          {/* Adjustment Type */}
          <div>
            <Label className="text-slate-300 mb-2 block">Adjustment Type</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={type === 'ADD' ? 'default' : 'outline'}
                onClick={() => setType('ADD')}
                className={type === 'ADD' 
                  ? 'bg-green-600 hover:bg-green-700 text-white border-0' 
                  : 'border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white'
                }
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Coins
              </Button>
              <Button
                type="button"
                variant={type === 'SUBTRACT' ? 'default' : 'outline'}
                onClick={() => setType('SUBTRACT')}
                className={type === 'SUBTRACT' 
                  ? 'bg-red-600 hover:bg-red-700 text-white border-0' 
                  : 'border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white'
                }
              >
                <Minus className="w-4 h-4 mr-2" />
                Subtract Coins
              </Button>
            </div>
          </div>

          {/* Amount Input */}
          <div>
            <Label htmlFor="amount" className="text-slate-300">
              Amount <span className="text-red-400">*</span>
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
            />
            {type === 'SUBTRACT' && amount && parseFloat(amount) > currentBalance && (
              <p className="text-xs text-red-400 mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Amount exceeds current balance
              </p>
            )}
          </div>

          {/* Reason */}
          <div>
            <Label htmlFor="reason" className="text-slate-300">
              Reason <span className="text-slate-500">(Optional)</span>
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Why is this adjustment being made?"
              className="bg-slate-800 border-slate-700 text-slate-100 mt-2"
              rows={3}
            />
          </div>

          {/* Preview */}
          {amount && !isNaN(parseFloat(amount)) && (
            <div className="p-4 bg-blue-900/20 border border-blue-500/30 rounded-lg">
              <p className="text-sm text-blue-300 font-medium mb-2">Preview:</p>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Current Balance:</span>
                  <span className="text-slate-100">${currentBalance.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">{type === 'ADD' ? 'Add' : 'Subtract'}:</span>
                  <span className={type === 'ADD' ? 'text-green-400' : 'text-red-400'}>
                    {type === 'ADD' ? '+' : '-'}${parseFloat(amount).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-700">
                  <span className="text-slate-300 font-medium">New Balance:</span>
                  <span className="text-white font-bold">
                    ${(type === 'ADD' ? currentBalance + parseFloat(amount) : currentBalance - parseFloat(amount)).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={adjusting}
            className="border-slate-600 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            onClick={handleAdjust}
            disabled={adjusting || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0}
            className={type === 'ADD' 
              ? 'bg-green-600 hover:bg-green-700 text-white' 
              : 'bg-red-600 hover:bg-red-700 text-white'
            }
          >
            {adjusting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {type === 'ADD' ? <Plus className="w-4 h-4 mr-2" /> : <Minus className="w-4 h-4 mr-2" />}
                {type === 'ADD' ? 'Add' : 'Subtract'} ${amount || '0.00'}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

