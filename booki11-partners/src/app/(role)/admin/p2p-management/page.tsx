import { P2PManagement } from '@/components/p2p/P2PManagement';

/**
 * P2P Management Page - Admin & Support only
 */
export default function P2PManagementPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">
          P2P Trading Management
        </h1>
        <p className="text-slate-400 mt-1 text-xs sm:text-sm md:text-base">
          Manage P2P orders, trades, and resolve disputes
        </p>
      </div>

      <P2PManagement />
    </div>
  );
}


