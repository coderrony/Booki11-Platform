/**
 * Support Withdrawal Management Page
 * Same as admin withdrawals - allows support staff to process withdrawals
 */

import { WithdrawalManagement } from '@/components/withdrawals/WithdrawalManagement';

export default function SupportWithdrawalsPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Withdrawal Management</h1>
        <p className="text-slate-400 mt-1">
          Process pending partner withdrawals
        </p>
      </div>

      <WithdrawalManagement />
    </div>
  );
}

