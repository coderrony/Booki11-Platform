/**
 * Admin Withdrawal Management Page
 * Allows admin to view and process pending partner withdrawals
 */

import { WithdrawalManagement } from '@/components/withdrawals/WithdrawalManagement';

export default function AdminWithdrawalsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Withdrawal Management</h1>
        <p className="text-muted-foreground mt-1">
          Process pending partner withdrawals
        </p>
      </div>

      <WithdrawalManagement />
    </div>
  );
}

