'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface ChartData {
  date: string;
  views: number;
  clicks: number;
  directLinks: number;
  registrations: number;
  newDepositors: number;
  commissionAmount: number;
}

// Mock chart data
const mockChartData: ChartData[] = [
  { date: '25. Aug', views: 120, clicks: 45, directLinks: 23, registrations: 8, newDepositors: 5, commissionAmount: 125.50 },
  { date: '1. Sep', views: 145, clicks: 52, directLinks: 28, registrations: 12, newDepositors: 8, commissionAmount: 185.75 },
  { date: '8. Sep', views: 98, clicks: 38, directLinks: 18, registrations: 6, newDepositors: 3, commissionAmount: 95.25 },
  { date: '15. Sep', views: 165, clicks: 68, directLinks: 35, registrations: 15, newDepositors: 11, commissionAmount: 245.80 },
  { date: '22. Sep', views: 132, clicks: 48, directLinks: 25, registrations: 9, newDepositors: 6, commissionAmount: 145.30 },
];

interface DashboardChartsProps {
  userRole: 'partner' | 'admin' | 'support';
}

/**
 * Dashboard charts component showing conversion and registration statistics
 */
export function DashboardCharts({ userRole }: DashboardChartsProps) {
  // Filter states for future use
  // const [conversionFilter, setConversionFilter] = useState('1m');
  // const [registrationFilter, setRegistrationFilter] = useState('1m');

  // Simple bar chart component
  const SimpleBarChart = ({ data, title, filters }: { 
    data: { label: string; value: number; color: string }[], 
    title: string,
    filters: string[]
  }) => {
    const maxValue = Math.max(...data.map(d => d.value));
    
    return (
      <Card className="bg-white/5 backdrop-blur-md border border-white/10">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg text-white">{title}</CardTitle>
            <div className="flex gap-2">
              {filters.map(filter => (
                <Button
                  key={filter}
                  variant="ghost"
                  size="sm"
                  className="text-xs text-white/60 hover:text-white h-6 px-2"
                >
                  {filter}
                </Button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Chart area */}
          <div className="h-48 relative">
            <div className="absolute inset-0 flex items-end justify-between gap-2">
              {mockChartData.map((item, index) => (
                <div key={index} className="flex-1 flex flex-col items-center">
                  {/* Bars */}
                  <div className="w-full flex flex-col gap-1 h-40">
                    {data.map((series, seriesIndex) => {
                      const height = (series.value / maxValue) * 100;
                      return (
                        <div
                          key={seriesIndex}
                          className={`w-full ${series.color} rounded-sm opacity-80`}
                          style={{ height: `${height}%` }}
                        />
                      );
                    })}
                  </div>
                  {/* Date label */}
                  <span className="text-xs text-white/60 mt-2 transform -rotate-45 origin-left">
                    {item.date}
                  </span>
                </div>
              ))}
            </div>
          </div>
          
          {/* Legend */}
          <div className="flex flex-wrap gap-4 justify-center">
            {data.map((series, index) => (
              <div key={index} className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-sm ${series.color}`} />
                <span className="text-xs text-white/80">{series.label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  };

  if (userRole === 'partner') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* Conversion Statistics */}
        <SimpleBarChart
          title="Conversion statistics"
          filters={['1w', '1m', 'All']}
          data={[
            { label: 'Views', value: 120, color: 'bg-cyan-500' },
            { label: 'Clicks', value: 45, color: 'bg-blue-600' },
            { label: 'Direct links', value: 23, color: 'bg-cyan-400' }
          ]}
        />

        {/* Registration Statistics */}
        <SimpleBarChart
          title="Registration statistics"
          filters={['1w', '1m', 'All']}
          data={[
            { label: 'Registrations', value: 8, color: 'bg-red-500' },
            { label: 'New depositors', value: 5, color: 'bg-green-500' },
            { label: 'Commission amount', value: 125, color: 'bg-yellow-500' }
          ]}
        />
      </div>
    );
  }

  // For admin and support roles, show different charts
  if (userRole === 'admin') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <SimpleBarChart
          title="Partner Performance"
          filters={['1w', '1m', 'All']}
          data={[
            { label: 'Active Partners', value: 89, color: 'bg-blue-500' },
            { label: 'New Signups', value: 12, color: 'bg-green-500' },
            { label: 'Top Performers', value: 23, color: 'bg-purple-500' }
          ]}
        />

        <SimpleBarChart
          title="Revenue Analytics"
          filters={['1w', '1m', 'All']}
          data={[
            { label: 'Total Revenue', value: 45678, color: 'bg-green-600' },
            { label: 'Commission Paid', value: 12543, color: 'bg-orange-500' },
            { label: 'Net Profit', value: 33135, color: 'bg-emerald-500' }
          ]}
        />
      </div>
    );
  }

  // Support role charts
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
      <SimpleBarChart
        title="Support Metrics"
        filters={['1w', '1m', 'All']}
        data={[
          { label: 'Tickets Opened', value: 45, color: 'bg-blue-500' },
          { label: 'Tickets Resolved', value: 38, color: 'bg-green-500' },
          { label: 'Pending', value: 7, color: 'bg-yellow-500' }
        ]}
      />

      <SimpleBarChart
        title="Response Times"
        filters={['1w', '1m', 'All']}
        data={[
          { label: 'Avg Response', value: 2.4, color: 'bg-purple-500' },
          { label: 'Fastest', value: 0.5, color: 'bg-green-500' },
          { label: 'Slowest', value: 8.2, color: 'bg-red-500' }
        ]}
      />
    </div>
  );
}
