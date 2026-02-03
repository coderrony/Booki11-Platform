/**
 * Re-settlement Page
 * Allows admin/support to manually re-settle incorrectly settled bet offers
 */

import { ReSettlementInterface } from '@/components/re-settlement/ReSettlementInterface';

export default function ReSettlementPage() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-white">Bet Re-settlement</h1>
        <p className="text-slate-400 mt-1">
          Manually re-settle incorrectly settled bet offers and correct balances
        </p>
      </div>

      <ReSettlementInterface />
    </div>
  );
}

