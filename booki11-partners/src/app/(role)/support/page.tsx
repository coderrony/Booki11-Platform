import { DashboardStats } from '@/components/dashboard/dashboard-stats';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';

/**
 * Support dashboard page showing ticket metrics and response analytics
 */
function SupportPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">Support Dashboard</h1>
        <p className="text-slate-400 mt-1 text-xs sm:text-sm md:text-base">
          Monitor support tickets and user assistance
        </p>
      </div>
      
      {/* Dashboard Statistics */}
      <DashboardStats userRole="support" />
      
      {/* Dashboard Charts */}
      <DashboardCharts userRole="support" />
    </div>
  );
}

export default SupportPage;
