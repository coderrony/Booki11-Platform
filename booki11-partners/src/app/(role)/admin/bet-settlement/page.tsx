import ManualSettlementDashboard from "@/components/ManualSettlement/ManualSettlementDashboard";
import { auth } from "@/auth";

/**
 * Admin Bet Settlement page
 * Handles bet settlement management and dispute resolution
 * 
 * ADMIN role can manually settle bets that failed auto-settlement
 */
export default async function AdminBetSettlementPage() {
  const session = await auth();
  return <ManualSettlementDashboard session={session} />;
}
