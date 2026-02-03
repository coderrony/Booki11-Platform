/**
 * Support Re-settlement Page
 * Same as admin re-settlement - allows support staff to fix incorrect settlements
 */

import { ReSettlementInterface } from '@/components/re-settlement/ReSettlementInterface';

export default function SupportReSettlementPage() {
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

