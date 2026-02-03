import ManualSettlementDashboard from "@/components/ManualSettlement/ManualSettlementDashboard";
import { auth } from "@/auth";

/**
 * Support Bet Settlement page
 * Handles bet settlement support and customer assistance
 * 
 * SUPPORT role can manually settle bets that failed auto-settlement
 */
export default async function SupportBetSettlementPage() {
  const session = await auth();
  return <ManualSettlementDashboard session={session} />;
}
