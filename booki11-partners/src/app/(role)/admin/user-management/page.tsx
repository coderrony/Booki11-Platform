/**
 * User Management Page
 * Search and manage booki11-backend users
 */

import { UserManagementDashboard } from '@/components/user-management/UserManagementDashboard';

export default function UserManagementPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">User Management</h1>
        <p className="text-slate-400 mt-1 text-xs sm:text-sm md:text-base">
          Search and manage registered users from booki11-backend
        </p>
      </div>

      <UserManagementDashboard />
    </div>
  );
}

