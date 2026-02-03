/**
 * Partner Messages Page
 * Displays notifications and messages from admin
 */

import { PartnerMessagesView } from '@/components/messages/PartnerMessagesView';

export default function PartnerMessagesPage() {
  return (
    <div className="px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-white">Messages & Notifications</h1>
        <p className="text-slate-400 mt-1 text-xs sm:text-sm md:text-base">
          View your messages and withdrawal notifications from admin
        </p>
      </div>

      <PartnerMessagesView />
    </div>
  );
}

