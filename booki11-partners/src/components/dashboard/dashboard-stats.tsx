'use client';

import { Card, CardContent } from "@/components/ui/card";
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Calendar,
  Eye,
  Users,
  Target,
  CheckCircle
} from "lucide-react";
import { useEffect } from "react";
import { dashboardLogger } from '@/utils/logger';

interface StatCardProps {
  title: string;
  value: string;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  color: string;
}

/**
 * Individual statistics card component
 */
function StatCard({ title, value, change, changeType, icon, color }: StatCardProps) {
  const getChangeIcon = () => {
    if (changeType === 'positive') return <TrendingUp className="w-4 h-4" />;
    if (changeType === 'negative') return <TrendingDown className="w-4 h-4" />;
    return null;
  };

  const getChangeColor = () => {
    if (changeType === 'positive') return 'text-green-400';
    if (changeType === 'negative') return 'text-red-400';
    return 'text-gray-400';
  };

  return (
    <Card className="bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/15 transition-all duration-300">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-white/60 mb-1">{title}</p>
            <div className="flex items-center gap-2">
              <span className={`text-2xl font-bold ${color}`}>{value}</span>
              {change && (
                <div className={`flex items-center gap-1 text-sm ${getChangeColor()}`}>
                  {getChangeIcon()}
                  <span>{change}</span>
                </div>
              )}
            </div>
          </div>
          <div className={`p-3 rounded-xl bg-gradient-to-r ${color.includes('blue') ? 'from-blue-500/20 to-blue-600/20' : 
            color.includes('green') ? 'from-green-500/20 to-green-600/20' :
            color.includes('purple') ? 'from-purple-500/20 to-purple-600/20' :
            color.includes('orange') ? 'from-orange-500/20 to-orange-600/20' :
            'from-gray-500/20 to-gray-600/20'}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

interface DashboardStatsProps {
  userRole: 'partner' | 'admin' | 'support';
}

/**
 * Dashboard statistics component with role-based data
 */
export function DashboardStats({ userRole }: DashboardStatsProps) {
  // Filter states for future use
  // const [timeFilter, setTimeFilter] = useState('1m');
  // const [currency, setCurrency] = useState('USD');
  
  // Log dashboard stats component initialization and user interactions
  useEffect(() => {
    dashboardLogger.info(`Dashboard stats component initialized for ${userRole} role`);
    dashboardLogger.business('Stats data loaded', 'dashboard-initialization');
  }, [userRole]);

  // Mock data based on user role
  const getStatsData = () => {
    if (userRole === 'partner') {
      return [
        {
          title: "AVAILABLE TO WITHDRAW",
          value: "$0",
          icon: <DollarSign className="w-6 h-6 text-blue-400" />,
          color: "text-blue-400"
        },
        {
          title: "YESTERDAY",
          value: "$-0.24",
          change: "-0.24",
          changeType: 'negative' as const,
          icon: <Calendar className="w-6 h-6 text-red-400" />,
          color: "text-red-400"
        },
        {
          title: "CURRENT MONTH",
          value: "$57.24",
          change: "+57.24",
          changeType: 'positive' as const,
          icon: <TrendingUp className="w-6 h-6 text-orange-400" />,
          color: "text-orange-400"
        },
        {
          title: "30 DAYS",
          value: "$108.06",
          change: "+108.06",
          changeType: 'positive' as const,
          icon: <Calendar className="w-6 h-6 text-purple-400" />,
          color: "text-purple-400"
        },
        {
          title: "TOTAL",
          value: "$12847.5",
          change: "+12847.5",
          changeType: 'positive' as const,
          icon: <CheckCircle className="w-6 h-6 text-green-400" />,
          color: "text-green-400"
        }
      ];
    } else if (userRole === 'admin') {
      return [
        {
          title: "TOTAL PARTNERS",
          value: "1,247",
          change: "+12%",
          changeType: 'positive' as const,
          icon: <Users className="w-6 h-6 text-blue-400" />,
          color: "text-blue-400"
        },
        {
          title: "MONTHLY REVENUE",
          value: "$45,678",
          change: "+8.5%",
          changeType: 'positive' as const,
          icon: <DollarSign className="w-6 h-6 text-green-400" />,
          color: "text-green-400"
        },
        {
          title: "ACTIVE CAMPAIGNS",
          value: "89",
          change: "+5",
          changeType: 'positive' as const,
          icon: <Target className="w-6 h-6 text-orange-400" />,
          color: "text-orange-400"
        },
        {
          title: "CONVERSION RATE",
          value: "12.4%",
          change: "+2.1%",
          changeType: 'positive' as const,
          icon: <TrendingUp className="w-6 h-6 text-purple-400" />,
          color: "text-purple-400"
        }
      ];
    } else { // support
      return [
        {
          title: "OPEN TICKETS",
          value: "23",
          change: "-5",
          changeType: 'positive' as const,
          icon: <Eye className="w-6 h-6 text-blue-400" />,
          color: "text-blue-400"
        },
        {
          title: "RESOLVED TODAY",
          value: "18",
          change: "+3",
          changeType: 'positive' as const,
          icon: <CheckCircle className="w-6 h-6 text-green-400" />,
          color: "text-green-400"
        },
        {
          title: "AVG RESPONSE TIME",
          value: "2.4h",
          change: "-0.5h",
          changeType: 'positive' as const,
          icon: <Calendar className="w-6 h-6 text-orange-400" />,
          color: "text-orange-400"
        },
        {
          title: "SATISFACTION RATE",
          value: "94.2%",
          change: "+1.2%",
          changeType: 'positive' as const,
          icon: <TrendingUp className="w-6 h-6 text-purple-400" />,
          color: "text-purple-400"
        }
      ];
    }
  };

  const stats = getStatsData();

  return (
    <div className="space-y-6">
      {/* Header with filters - only show for partner role to match the image */}
      {userRole === 'partner' && (
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
          <h1 className="text-2xl font-bold text-white">Dashboard Overview</h1>
        
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
        {stats.map((stat, index) => (
          <StatCard
            key={index}
            title={stat.title}
            value={stat.value}
            change={stat.change}
            changeType={stat.changeType}
            icon={stat.icon}
            color={stat.color}
          />
        ))}
      </div>
    </div>
  );
}
