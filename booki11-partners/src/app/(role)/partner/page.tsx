import { DashboardStats } from '@/components/dashboard/DashboardStats';
import { DashboardCharts } from '@/components/dashboard/DashboardCharts';

/**
 * Partner dashboard page showing earnings statistics and performance metrics
 */
function PartnerPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">Partner Dashboard</h1>
        <p className="text-muted-foreground mt-1 text-xs sm:text-sm md:text-base">
          Track your earnings and performance metrics
        </p>
      </div>

      {/* Dashboard Statistics */}
      <DashboardStats userRole="partner" />
      
      {/* Dashboard Charts */}
      <DashboardCharts userRole="partner" />
    </div>
  );
}

export default PartnerPage;
