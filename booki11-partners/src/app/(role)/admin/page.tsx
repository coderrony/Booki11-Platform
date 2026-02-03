import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';
import { AdminCommissionCards } from '@/components/dashboard/AdminCommissionCards';
import { AdminTransferChargeCards } from '@/components/dashboard/AdminTransferChargeCards';

/**
 * Admin dashboard page showing partner management and revenue analytics
 */
function AdminPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">Admin Dashboard</h1>
        <p className="text-slate-400 mt-1 text-xs sm:text-sm md:text-base">
          Monitor platform performance and commission earnings
        </p>
      </div>

      {/* Dashboard Statistics */}
      <DashboardStats userRole="admin" />

      {/* Commission Paid Cards (Admin Only) */}
      <AdminCommissionCards />

      {/* Platform Charges Cards (Admin Only) */}
      <div className="mt-6">
        <h2 className="text-lg sm:text-xl font-semibold text-white mb-4">Platform Revenue (Transfers + P2P Trading)</h2>
        <AdminTransferChargeCards />
      </div>
      
      {/* Dashboard Charts */}
      <DashboardCharts userRole="admin" />
    </div>
  );
}

export default AdminPage;
