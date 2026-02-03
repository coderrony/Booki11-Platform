"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Target,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Calendar,
  DollarSign,
  RefreshCw,
  AlertCircle,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import type { Session } from "next-auth";

interface BetLeg {
  id: string;
  offerId: string;
  makerUserId: string;
  takerUserId: string;
  amount: number;
  termsSnapshot: string;
  status: string;
  createdAt: string;
  ageMinutes: number;
  offer: {
    fixtureId: number;
    innings: number;
    optionKey: string;
    localteamName: string;
    visitorteamName: string;
  };
  maker: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  taker: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

interface Fixture {
  fixtureId: number;
  localteamName: string;
  visitorteamName: string;
  matchName: string;
  unsettledCount: number;
}

interface BettingOption {
  optionKey: string;
  label: string;
  betCount?: number;
  totalAmount?: number;
  localteamId?: number;
  visitorteamId?: number;
  localteamName?: string;
  visitorteamName?: string;
  team1Label?: string;
  team2Label?: string;
}

// Helper function to format option labels
function formatOptionLabel(optionKey: string): string {
  // Handle OVER_TOTAL-{"over":1} format (single over total)
  if (optionKey.startsWith('OVER_TOTAL-')) {
    try {
      const jsonPart = optionKey.replace('OVER_TOTAL-', '');
      const parsed = JSON.parse(jsonPart);
      if (parsed.over !== undefined) {
        return `Over ${parsed.over} - Total Runs`;
      }
    } catch {
      return 'Over Total';
    }
  }
  
  // Handle MULTI_OVER_TOTAL-{"end":6,"start":1} format
  if (optionKey.startsWith('MULTI_OVER_TOTAL-')) {
    try {
      const jsonPart = optionKey.replace('MULTI_OVER_TOTAL-', '');
      const parsed = JSON.parse(jsonPart);
      return `Multi Over Total (${parsed.start}-${parsed.end})`;
    } catch {
      return 'Multi Over Total';
    }
  }
  
  // Handle OVER_0_6 format (range)
  if (optionKey.startsWith('OVER_') && optionKey.includes('_')) {
    const parts = optionKey.replace('OVER_', '').split('_');
    if (parts.length === 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
      return `Over ${parts[0]}-${parts[1]}`;
    }
  }
  
  // Handle MATCH_WINNER
  if (optionKey === 'MATCH_WINNER') {
    return 'Match Winner';
  }
  
  // Handle INNINGS_RUNS
  if (optionKey === 'INNINGS_RUNS') {
    return 'Innings Total Runs';
  }
  
  // Default: capitalize and add spaces
  return optionKey
    .split('_')
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
}

interface SettlementStats {
  total: number;
  settled: number;
  live: number;
  cancelled: number;
  stuckLegs: number;
  settlementRate: string;
  period: string;
}

type TimeRange = '24h' | '7d' | '30d' | 'all';

type SettlementMode = 'individual' | 'bulk';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface ManualSettlementDashboardProps {
  session: Session | null;
}

export default function ManualSettlementDashboard({ session }: ManualSettlementDashboardProps) {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefreshEnabled] = useState(true);
  
  // Settlement Mode
  const [settlementMode, setSettlementMode] = useState<SettlementMode>("bulk");
  
  // Filters
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const [selectedFixture, setSelectedFixture] = useState<string>("");
  const [selectedInnings, setSelectedInnings] = useState<string>("");
  const [selectedOption, setSelectedOption] = useState<string>("");
  const [searchTerm, setSearchTerm] = useState("");
  const [optionsLoading, setOptionsLoading] = useState(false);
  
  // Data
  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [bettingOptions, setBettingOptions] = useState<BettingOption[]>([]);
  const [betLegs, setBetLegs] = useState<BetLeg[]>([]);
  const [stats, setStats] = useState<SettlementStats | null>(null);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalBets, setTotalBets] = useState(0);
  const [itemsPerPage] = useState(20);
  
  // Individual Settlement Dialog
  const [settlementDialogOpen, setSettlementDialogOpen] = useState(false);
  const [selectedLeg, setSelectedLeg] = useState<BetLeg | null>(null);
  const [settlementType, setSettlementType] = useState<"settle" | "refund">("settle");
  const [selectedWinner, setSelectedWinner] = useState<string>("");
  const [actualValue, setActualValue] = useState<string>("");
  const [reason, setReason] = useState("");
  
  // Bulk Settlement Dialog
  const [bulkSettlementDialogOpen, setBulkSettlementDialogOpen] = useState(false);
  const [selectedBulkOption, setSelectedBulkOption] = useState<BettingOption | null>(null);
  const [bulkSettlementType, setBulkSettlementType] = useState<"settle" | "refund">("settle");
  const [bulkActualValue, setBulkActualValue] = useState<string>("");
  const [bulkReason, setBulkReason] = useState("");
  
  // Match Winner specific (for future use)
  // const [selectedMatch, setSelectedMatch] = useState<Fixture | null>(null);

  // ✅ Refresh all data (called after settlement/refund)
  const refreshAllData = async () => {
    try {
      setRefreshing(true);
      
      // Refresh fixtures list
      await fetchFixtures();
      
      // Refresh stats
      await fetchStats();
      
      // Refresh options if fixture and innings are selected
      if (selectedFixture && selectedInnings) {
        await fetchBettingOptions(selectedFixture, selectedInnings);
      }
      
      // Refresh bet legs if in individual mode
      if (settlementMode === 'individual') {
        await fetchBetLegs();
      }
      
      toast.success("✅ Data refreshed successfully");
    } catch (error) {
      console.error("Failed to refresh data:", error);
      toast.error("Failed to refresh data");
    } finally {
      setRefreshing(false);
    }
  };

  // Fetch fixtures with unsettled bets
  const fetchFixtures = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/settlement/fixtures?timeRange=${timeRange}`);
      const data = await response.json();
      if (data.success) {
        setFixtures(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch fixtures:", error);
    }
  };

  // Fetch betting options when fixture and innings selected
  const fetchBettingOptions = async (fixtureId: string, innings: string) => {
    setOptionsLoading(true);
    try {
      // Use different endpoint based on settlement mode
      const endpoint = settlementMode === "bulk"
        ? `${API_BASE_URL}/settlement/options-with-counts?fixtureId=${fixtureId}&innings=${innings}`
        : `${API_BASE_URL}/settlement/options?fixtureId=${fixtureId}&innings=${innings}`;
      
      const response = await fetch(endpoint);
      const data = await response.json();
      if (data.success) {
        setBettingOptions(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch options:", error);
      toast.error("Failed to load betting options");
    } finally {
      setOptionsLoading(false);
    }
  };
  
  // Get team ID from bet offers for Match Winner (for future use)
  /* const getTeamIdFromOffers = async (fixtureId: string, teamType: 'localteam' | 'visitorteam'): Promise<number | null> => {
    try {
      // Fetch one bet offer to get team ID from expectedValue
      const response = await fetch(
        `${API_BASE_URL}/settlement/pending?fixtureId=${fixtureId}&optionKey=MATCH_WINNER&status=live`
      );
      const data = await response.json();
      
      if (data.success && data.data.length > 0) {
        const firstLeg = data.data[0];
        // Parse termsSnapshot to get team IDs
        try {
          const terms = JSON.parse(firstLeg.termsSnapshot || '{}');
          // The expectedValue in MATCH_WINNER bets is the team ID
          if (terms.expectedValue) {
            return Number(terms.expectedValue);
          }
        } catch {
          return null;
        }
      }
      return null;
    } catch {
      return null;
    }
  }; */

  // Fetch bet legs based on filters
  const fetchBetLegs = async (page: number = currentPage, search: string = searchTerm) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ 
        status: "live",
        page: page.toString(),
        limit: itemsPerPage.toString()
      });
      if (selectedFixture && selectedFixture !== "all") params.append("fixtureId", selectedFixture);
      if (selectedInnings) params.append("innings", selectedInnings);
      if (selectedOption && selectedOption !== "all") params.append("optionKey", selectedOption);
      if (search && search.trim()) params.append("search", search.trim());

      const response = await fetch(`${API_BASE_URL}/settlement/pending?${params}`);
      const data = await response.json();
      if (data.success) {
        setBetLegs(data.data);
        if (data.pagination) {
          setCurrentPage(data.pagination.page);
          setTotalPages(data.pagination.totalPages);
          setTotalBets(data.pagination.total);
        }
      }
    } catch (error) {
      console.error("Failed to fetch bet legs:", error);
      toast.error("Failed to load unsettled bets");
    } finally {
      setLoading(false);
    }
  };

  // Fetch statistics
  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/settlement/stats`);
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Failed to fetch stats:", error);
    }
  };

  // Handle settlement
  const handleSettle = async () => {
    if (!selectedLeg || !session?.user) {
      toast.error("Session expired. Please refresh the page.");
      return;
    }

    if (settlementType === "settle" && !selectedWinner) {
      toast.error("Please select winner");
      return;
    }

    // For non-Match Winner options, actual value is required
    if (settlementType === "settle" && selectedLeg.offer.optionKey !== 'MATCH_WINNER' && !actualValue) {
      toast.error("Please enter actual value");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        settlementType === "settle"
          ? `${API_BASE_URL}/settlement/settle`
          : `${API_BASE_URL}/settlement/cancel`;

      const body: any =
        settlementType === "settle"
          ? {
              legId: selectedLeg.id,
              winnerId: selectedWinner,
              adminId: session.user.id,
            }
          : {
              legId: selectedLeg.id,
              adminId: session.user.id,
            };

      // Add actualValue only for non-Match Winner options
      if (settlementType === "settle" && selectedLeg.offer.optionKey !== 'MATCH_WINNER' && actualValue) {
        body.actualValue = parseFloat(actualValue);
      }

      // Add reason if provided
      if (reason) {
        body.reason = reason;
      }

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(
          settlementType === "settle"
            ? "Bet settled successfully!"
            : "Bet refunded successfully!"
        );
        setSettlementDialogOpen(false);
        setSelectedLeg(null);
        setSelectedWinner("");
        setActualValue("");
        setReason("");
        fetchBetLegs(currentPage); // Refresh current page
        fetchStats();
      } else {
        toast.error(data.message || "Settlement failed");
      }
    } catch (error) {
      console.error("Settlement error:", error);
      toast.error("Failed to process settlement");
    } finally {
      setLoading(false);
    }
  };

  // Open settlement dialog
  const openSettlementDialog = (leg: BetLeg, type: "settle" | "refund") => {
    setSelectedLeg(leg);
    setSettlementType(type);
    setSettlementDialogOpen(true);
  };

  // Open bulk settlement dialog
  const openBulkSettlementDialog = (option: BettingOption, type: "settle" | "refund" = "settle") => {
    setSelectedBulkOption(option);
    setBulkSettlementType(type);
    setBulkSettlementDialogOpen(true);
  };

  // Handle bulk settlement
  const handleBulkSettle = async () => {
    if (!selectedBulkOption || !session?.user) {
      toast.error("Session expired. Please refresh the page.");
      return;
    }

    // Validate based on type
    if (bulkSettlementType === "settle" && !bulkActualValue) {
      if (selectedBulkOption.optionKey === 'MATCH_WINNER') {
        toast.error("Please select winning team");
      } else {
        toast.error("Please enter actual value");
      }
      return;
    }

    // ✅ Show processing toast for large batches
    const betCount = selectedBulkOption.betCount || 0;
    
    // ✅ Confirmation for very large batches (>100 bets)
    if (betCount > 100) {
      const confirmed = window.confirm(
        `⚠️ আপনি ${betCount}টি bet একসাথে ${bulkSettlementType === 'settle' ? 'settle' : 'refund'} করতে চাইছেন।\n\n` +
        `এটি সময় নিতে পারে: ${Math.ceil(betCount / 50) * 2}-${Math.ceil(betCount / 50) * 5} seconds\n\n` +
        `আপনি কি নিশ্চিত?`
      );
      if (!confirmed) {
        return;
      }
    }
    
    if (betCount > 50) {
      toast.info(`⏳ Processing ${betCount} bets... This may take ${Math.ceil(betCount / 50) * 2}-${Math.ceil(betCount / 50) * 5} seconds`, { duration: 10000 });
    }

    setLoading(true);
    try {
      const endpoint = bulkSettlementType === "settle"
        ? `${API_BASE_URL}/settlement/bulk-settle`
        : `${API_BASE_URL}/settlement/bulk-refund`;

      const body: any = {
        fixtureId: parseInt(selectedFixture),
        innings: parseInt(selectedInnings),
        optionKey: selectedBulkOption.optionKey,
        adminId: session.user.id,
      };

      if (bulkSettlementType === "settle") {
        // For Match Winner, send actualValue as-is (could be team ID number or "localteam"/"visitorteam" string)
        // Backend will handle both cases
        if (selectedBulkOption.optionKey === 'MATCH_WINNER') {
          // Check if it's a number (team ID) or string ("localteam"/"visitorteam")
          const parsedValue = parseFloat(bulkActualValue);
          body.actualValue = isNaN(parsedValue) ? bulkActualValue : parsedValue;
        } else {
          // For other options, it's runs (number)
          body.actualValue = parseFloat(bulkActualValue);
        }
      }

      if (bulkReason) {
        body.reason = bulkReason;
      }

      // ✅ Create AbortController with timeout for large batches (60 seconds max)
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 second timeout

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.user.accessToken}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data = await response.json();

      if (data.success) {
        const count = data.data.settledCount || data.data.refundedCount;
        if (bulkSettlementType === "settle") {
          toast.success(`🎉 Successfully settled ${count} bets!`);
        } else {
          toast.success(`✅ Successfully refunded ${count} bets!`);
        }
        
        // ✅ Close dialog and reset
        setBulkSettlementDialogOpen(false);
        setSelectedBulkOption(null);
        setBulkActualValue("");
        setBulkReason("");
        
        // ✅ AUTO-REFRESH: Refresh all data after settlement/refund
        if (autoRefreshEnabled) {
          setTimeout(() => {
            toast.info("🔄 Refreshing data...");
            refreshAllData();
          }, 1000); // 1 second delay to allow backend processing
        }
        
        if (settlementMode === 'individual') {
          fetchBetLegs();
        }
        fetchStats();
        fetchBettingOptions(selectedFixture, selectedInnings);
      } else {
        console.error('[BULK SETTLE] Operation failed:', data);
        
        // ✅ Special handling for NO_ESCROW_FUNDS error
        if (data.code === 'NO_ESCROW_FUNDS') {
          toast.error(
            "⚠️ These are old bets without escrow funds. Please use 'Refund All Bets' instead.",
            { duration: 6000 }
          );
        } else {
          toast.error(data.message || "Bulk operation failed");
        }
      }
    } catch (error: any) {
      console.error("Bulk settlement error:", error);
      if (error?.name === 'AbortError') {
        toast.error("⏱️ Request timeout. The operation may still be processing on the server. Please check the stats and refresh.", { duration: 8000 });
      } else {
        toast.error("Failed to process bulk operation");
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle refresh
  const handleRefresh = async () => {
    await refreshAllData();
  };

  // Initial load
  useEffect(() => {
    fetchFixtures();
    fetchStats();
    if (settlementMode === 'individual') {
      fetchBetLegs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch fixtures when time range changes
  useEffect(() => {
    fetchFixtures();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange]);

  // Reset Innings and Option when Fixture changes
  useEffect(() => {
    setSelectedInnings("");
    setSelectedOption("");
    setBettingOptions([]);
  }, [selectedFixture]);

  // Fetch options when fixture, innings, or mode changes
  useEffect(() => {
    if (selectedFixture && selectedFixture !== "all" && selectedInnings) {
      fetchBettingOptions(selectedFixture, selectedInnings);
    } else {
      setBettingOptions([]);
      setSelectedOption("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFixture, selectedInnings, settlementMode]);

  // Fetch bet legs when filters change (only in individual mode)
  useEffect(() => {
    if (settlementMode === 'individual') {
      setCurrentPage(1); // Reset to page 1 when filters change
      fetchBetLegs(1, searchTerm);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedFixture, selectedInnings, selectedOption, settlementMode]);

  // Debounced search - fetch when search term changes
  useEffect(() => {
    if (settlementMode !== 'individual') return;
    
    const debounceTimer = setTimeout(() => {
      setCurrentPage(1);
      fetchBetLegs(1, searchTerm);
    }, 500); // 500ms debounce for search
    
    return () => clearTimeout(debounceTimer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm]);

  // Use betLegs directly since search is now server-side
  const filteredBetLegs = betLegs;

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-[1920px] mx-auto">
      {/* Header Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-8">
        <div className="flex-1">
          <h1 className="text-3xl sm:text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl shadow-lg">
              <Target className="w-7 h-7 text-white" />
            </div>
            Manual Bet Settlement
          </h1>
          <p className="text-white/70 text-sm sm:text-base ml-16">
            Manually settle bets that failed to auto-settle due to network or other issues
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
          {/* Time Range Filter */}
          <Select value={timeRange} onValueChange={(value: TimeRange) => setTimeRange(value)}>
            <SelectTrigger className="h-11 bg-slate-800/50 border-slate-600/30 text-white hover:border-purple-500/50 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all min-w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-slate-800 border-slate-600/50">
              <SelectItem value="24h" className="text-white hover:bg-slate-700">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-400" />
                  Last 24 Hours
                </div>
              </SelectItem>
              <SelectItem value="7d" className="text-white hover:bg-slate-700">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-green-400" />
                  Last 7 Days
                </div>
              </SelectItem>
              <SelectItem value="30d" className="text-white hover:bg-slate-700">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-purple-400" />
                  Last 30 Days
                </div>
              </SelectItem>
              <SelectItem value="all" className="text-white hover:bg-slate-700">
                <div className="flex items-center gap-2">
                  <Target className="w-4 h-4 text-orange-400" />
                  All Time
                </div>
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Mode Switcher */}
          <div className="flex bg-slate-800/50 border border-slate-600/30 rounded-lg p-1 gap-1">
            <button
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                settlementMode === "bulk"
                  ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/50"
              }`}
              onClick={() => setSettlementMode("bulk")}
            >
              Bulk Settlement
            </button>
            <button
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-200 ${
                settlementMode === "individual"
                  ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md"
                  : "text-slate-400 hover:text-white hover:bg-slate-700/50"
              }`}
              onClick={() => setSettlementMode("individual")}
            >
              Individual
            </button>
          </div>

          <Button
            variant="outline"
            className="border-blue-500/40 bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-blue-200 hover:from-blue-500/30 hover:to-purple-500/30 hover:border-blue-400/60 hover:text-white transition-all duration-200 shadow-md hover:shadow-blue-500/20"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {/* Unsettled Bets Card */}
          <Card className="bg-gradient-to-br from-yellow-500/10 to-orange-500/5 backdrop-blur-md border border-yellow-500/30 hover:border-yellow-400/50 transition-all duration-300 shadow-lg hover:shadow-yellow-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-yellow-200/80 mb-2">Unsettled Bets</p>
                  <p className="text-3xl font-bold text-yellow-100">{stats.live}</p>
                  <p className="text-xs text-yellow-200/60 mt-1">Pending settlement</p>
                </div>
                <div className="p-3 bg-yellow-500/20 rounded-xl shadow-inner">
                  <Clock className="w-8 h-8 text-yellow-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Settled Today Card */}
          <Card className="bg-gradient-to-br from-green-500/10 to-emerald-500/5 backdrop-blur-md border border-green-500/30 hover:border-green-400/50 transition-all duration-300 shadow-lg hover:shadow-green-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-green-200/80 mb-2">Settled Today</p>
                  <p className="text-3xl font-bold text-green-100">{stats.settled}</p>
                  <p className="text-xs text-green-200/60 mt-1">Successfully processed</p>
                </div>
                <div className="p-3 bg-green-500/20 rounded-xl shadow-inner">
                  <CheckCircle className="w-8 h-8 text-green-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Stuck Bets Card */}
          <Card className="bg-gradient-to-br from-red-500/10 to-pink-500/5 backdrop-blur-md border border-red-500/30 hover:border-red-400/50 transition-all duration-300 shadow-lg hover:shadow-red-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-200/80 mb-2">Stuck Bets (&gt;1hr)</p>
                  <p className="text-3xl font-bold text-red-100">{stats.stuckLegs}</p>
                  <p className="text-xs text-red-200/60 mt-1">Needs attention</p>
                </div>
                <div className="p-3 bg-red-500/20 rounded-xl shadow-inner">
                  <AlertTriangle className="w-8 h-8 text-red-300" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Settlement Rate Card */}
          <Card className="bg-gradient-to-br from-blue-500/10 to-cyan-500/5 backdrop-blur-md border border-blue-500/30 hover:border-blue-400/50 transition-all duration-300 shadow-lg hover:shadow-blue-500/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <p className="text-sm font-medium text-blue-200/80 mb-2">Settlement Rate</p>
                  <p className="text-3xl font-bold text-blue-100">{stats.settlementRate}</p>
                  <p className="text-xs text-blue-200/60 mt-1">Success rate</p>
                </div>
                <div className="p-3 bg-blue-500/20 rounded-xl shadow-inner">
                  <Target className="w-8 h-8 text-blue-300" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Filters Section */}
      <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/30 backdrop-blur-md border border-slate-600/30 shadow-xl">
        <CardHeader className="border-b border-slate-600/20 pb-4">
          <CardTitle className="text-white flex items-center gap-3 text-lg">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Filter className="w-5 h-5 text-purple-300" />
            </div>
            Advanced Filters
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-6 space-y-5">
          {/* Search */}
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 group-hover:text-blue-400 transition-colors" />
            <Input
              placeholder="Search by bet ID, user email, or name..."
              className="pl-12 h-12 bg-slate-800/50 border-slate-600/30 text-white placeholder:text-slate-400 hover:border-blue-500/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-300 font-medium text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                Match
              </Label>
              <Select value={selectedFixture} onValueChange={setSelectedFixture}>
                <SelectTrigger className="h-11 bg-slate-800/50 border-slate-600/30 text-white hover:border-blue-500/50 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all">
                  <SelectValue placeholder="All Matches" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600/50">
                  <SelectItem value="all" className="text-white hover:bg-slate-700">All Matches</SelectItem>
                  {fixtures.map((fixture) => (
                    <SelectItem key={fixture.fixtureId} value={fixture.fixtureId.toString()} className="text-white hover:bg-slate-700">
                      {fixture.matchName} <span className="text-blue-400">({fixture.unsettledCount})</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300 font-medium text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
                Innings
              </Label>
              <Select
                value={selectedInnings}
                onValueChange={setSelectedInnings}
                disabled={!selectedFixture || selectedFixture === "all"}
              >
                <SelectTrigger className="h-11 bg-slate-800/50 border-slate-600/30 text-white hover:border-purple-500/50 focus:border-purple-500 focus:ring-2 focus:ring-purple-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                  <SelectValue placeholder="Select Innings" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600/50">
                  <SelectItem value="1" className="text-white hover:bg-slate-700">1st Innings</SelectItem>
                  <SelectItem value="2" className="text-white hover:bg-slate-700">2nd Innings</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-slate-300 font-medium text-sm flex items-center gap-2">
                <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                Betting Option
              </Label>
              <Select
                value={selectedOption}
                onValueChange={setSelectedOption}
                disabled={!selectedInnings || bettingOptions.length === 0}
              >
                <SelectTrigger className="h-11 bg-slate-800/50 border-slate-600/30 text-white hover:border-green-500/50 focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
                  <SelectValue placeholder="Select Option" />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-600/50">
                  <SelectItem value="all" className="text-white hover:bg-slate-700">All Options</SelectItem>
                  {bettingOptions.map((option) => (
                    <SelectItem key={option.optionKey} value={option.optionKey} className="text-white hover:bg-slate-700">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Clear Filters Button */}
          {(selectedFixture || selectedInnings || selectedOption || searchTerm) && (
            <div className="flex justify-end pt-2">
              <Button
                variant="outline"
                className="border-slate-600/40 bg-slate-800/30 text-slate-300 hover:bg-slate-700/50 hover:border-slate-500/60 hover:text-white transition-all duration-200"
                onClick={() => {
                  setSelectedFixture("");
                  setSelectedInnings("");
                  setSelectedOption("");
                  setSearchTerm("");
                }}
              >
                <XCircle className="w-4 h-4 mr-2" />
                Clear All Filters
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Bulk Settlement Mode: Show Options Cards */}
      {settlementMode === "bulk" && (
        <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/30 backdrop-blur-md border border-slate-600/30 shadow-xl">
          <CardHeader className="border-b border-slate-600/20 pb-4 bg-slate-800/30">
            <CardTitle className="text-white flex items-center gap-3 text-lg">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Target className="w-5 h-5 text-purple-300" />
              </div>
              Betting Options
              {bettingOptions.length > 0 && (
                <Badge className="ml-2 bg-purple-500/20 text-purple-300 border-purple-400/30 px-3 py-1">
                  {bettingOptions.length} options
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-6">
            {!selectedFixture || selectedFixture === "all" || !selectedInnings ? (
              <div className="flex flex-col items-center justify-center p-12 text-white/60">
                <div className="p-4 bg-blue-500/10 rounded-full mb-4">
                  <Filter className="w-16 h-16 text-blue-400" />
                </div>
                <p className="text-xl font-medium text-white mb-2">Select Match & Innings</p>
                <p className="text-sm text-white/50">Choose a specific match and innings to see available betting options</p>
              </div>
            ) : optionsLoading ? (
              <div className="flex flex-col items-center justify-center p-12 text-white/60">
                <RefreshCw className="w-10 h-10 text-blue-400 animate-spin mb-4" />
                <p className="text-lg">Loading betting options...</p>
              </div>
            ) : bettingOptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-white/60">
                <div className="p-4 bg-green-500/10 rounded-full mb-4">
                  <CheckCircle className="w-16 h-16 text-green-400" />
                </div>
                <p className="text-xl font-medium text-white mb-2">All Options Settled!</p>
                <p className="text-sm text-white/50">No unsettled bets for this match and innings</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {bettingOptions.map((option) => (
                  <Card
                    key={option.optionKey}
                    className="bg-gradient-to-br from-slate-700/30 to-slate-800/20 border border-slate-600/40 hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/20 transition-all duration-300 cursor-pointer group"
                  >
                    <CardContent className="p-5">
                      <div className="space-y-4">
                        {/* Option Title */}
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-white font-bold text-lg mb-1 group-hover:text-blue-300 transition-colors">
                              {formatOptionLabel(option.optionKey)}
                            </h3>
                            <p className="text-slate-400 text-xs truncate" title={option.optionKey}>
                              {option.optionKey.length > 40 ? option.optionKey.substring(0, 40) + '...' : option.optionKey}
                            </p>
                          </div>
                          <div className="p-2 bg-blue-500/10 rounded-lg">
                            <Target className="w-5 h-5 text-blue-400" />
                          </div>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center justify-between pt-3 border-t border-slate-600/30">
                          <div>
                            <p className="text-slate-400 text-xs mb-1">Total Bets</p>
                            <p className="text-white font-bold text-2xl">{option.betCount || 0}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-slate-400 text-xs mb-1">Total Amount</p>
                            <p className="text-green-400 font-bold text-lg flex items-center gap-1 justify-end">
                              <DollarSign className="w-4 h-4" />
                              {(option.totalAmount || 0).toFixed(2)}
                            </p>
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="space-y-2">
                          <Button
                            className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-semibold shadow-md hover:shadow-lg hover:shadow-green-500/30 transition-all duration-200"
                            onClick={() => openBulkSettlementDialog(option, "settle")}
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Settle All {option.betCount} Bets
                          </Button>
                          <Button
                            variant="outline"
                            className="w-full border-orange-500/40 bg-orange-600/10 text-orange-300 hover:bg-orange-600/20 hover:border-orange-400/60 hover:text-orange-200 transition-all duration-200"
                            onClick={() => openBulkSettlementDialog(option, "refund")}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Refund All {option.betCount} Bets
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Individual Settlement Mode: Show Bets Table */}
      {settlementMode === "individual" && (
        <Card className="bg-gradient-to-br from-slate-800/50 to-slate-900/30 backdrop-blur-md border border-slate-600/30 shadow-xl overflow-hidden">
          <CardHeader className="border-b border-slate-600/20 pb-4 bg-slate-800/30">
            <CardTitle className="text-white flex items-center justify-between">
              <div className="flex items-center gap-3 text-lg">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <Target className="w-5 h-5 text-blue-300" />
                </div>
                Unsettled Bets
                <Badge className="ml-2 bg-blue-500/20 text-blue-300 border-blue-400/30 px-3 py-1">
                  {filteredBetLegs.length}
                </Badge>
              </div>
              {totalBets > 0 && (
                <div className="text-sm text-slate-400 font-normal">
                  Total: <strong className="text-white">{totalBets}</strong> bets
                </div>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-12 text-white/60">
                <RefreshCw className="w-10 h-10 text-blue-400 animate-spin mb-4" />
                <p className="text-lg">Loading unsettled bets...</p>
              </div>
            ) : filteredBetLegs.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-12 text-white/60">
              <div className="p-4 bg-green-500/10 rounded-full mb-4">
                <CheckCircle className="w-16 h-16 text-green-400" />
              </div>
              <p className="text-xl font-medium text-white mb-2">All caught up!</p>
              <p className="text-sm text-white/50">No unsettled bets found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-slate-800/50 border-b border-slate-600/30">
                  <tr className="text-left">
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Bet ID</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Match</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Option</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Users</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Amount</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Age</th>
                    <th className="p-4 text-slate-300 font-semibold text-sm uppercase tracking-wide">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBetLegs.map((leg) => (
                    <tr
                      key={leg.id}
                      className="border-b border-slate-700/30 hover:bg-slate-700/20 transition-all duration-200"
                    >
                      <td className="p-4">
                        <span className="text-blue-400 font-mono text-sm bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20">
                          {leg.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="p-4">
                        <div>
                          <p className="text-white font-semibold text-sm">
                            {leg.offer.localteamName} vs {leg.offer.visitorteamName}
                          </p>
                          <p className="text-slate-400 text-xs mt-1 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-purple-400 rounded-full"></span>
                            Innings {leg.offer.innings}
                          </p>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 text-purple-200 border-purple-400/30 px-3 py-1.5 font-medium">
                          {leg.offer.optionKey.replace(/_/g, " ")}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2 bg-slate-700/30 px-3 py-1.5 rounded-lg">
                            <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                              <span className="text-xs font-bold text-white">{leg.maker.firstName.charAt(0)}</span>
                            </div>
                            <span className="text-white text-sm">
                              {leg.maker.firstName} {leg.maker.lastName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 bg-slate-700/30 px-3 py-1.5 rounded-lg">
                            <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                              <span className="text-xs font-bold text-white">{leg.taker.firstName.charAt(0)}</span>
                            </div>
                            <span className="text-white text-sm">
                              {leg.taker.firstName} {leg.taker.lastName}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-4 h-4 text-green-400" />
                          <span className="text-green-400 font-bold text-lg">{leg.amount.toFixed(2)}</span>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2 text-slate-300 text-sm bg-slate-700/30 px-3 py-1.5 rounded-lg w-fit">
                          <Clock className="w-4 h-4 text-orange-400" />
                          {leg.ageMinutes}m ago
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-medium shadow-md hover:shadow-lg hover:shadow-green-500/30 transition-all duration-200 border-0"
                            onClick={() => openSettlementDialog(leg, "settle")}
                          >
                            <CheckCircle className="w-4 h-4 mr-1" />
                            Settle
                          </Button>
                          <Button
                            size="sm"
                            className="bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500 text-white font-medium shadow-md hover:shadow-lg hover:shadow-orange-500/30 transition-all duration-200 border-0"
                            onClick={() => openSettlementDialog(leg, "refund")}
                          >
                            <XCircle className="w-4 h-4 mr-1" />
                            Refund
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          
          {/* Pagination */}
          {!loading && filteredBetLegs.length > 0 && totalPages > 1 && (
            <div className="border-t border-slate-600/30 p-4 bg-slate-800/30">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                {/* Page Info */}
                <div className="text-slate-300 text-sm">
                  Showing <strong className="text-white">{filteredBetLegs.length}</strong> of{" "}
                  <strong className="text-white">{totalBets}</strong> bets
                  {searchTerm && (
                    <span className="text-slate-400 ml-2">(filtered)</span>
                  )}
                </div>

                {/* Pagination Controls */}
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-slate-600/40 bg-slate-800/30 text-slate-300 hover:bg-slate-700/50 hover:border-slate-500/60 hover:text-white transition-all"
                    onClick={() => {
                      const newPage = Math.max(1, currentPage - 1);
                      setCurrentPage(newPage);
                      fetchBetLegs(newPage);
                    }}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </Button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNum: number;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }

                      return (
                        <Button
                          key={pageNum}
                          size="sm"
                          className={`w-10 h-10 ${
                            currentPage === pageNum
                              ? "bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-lg"
                              : "bg-slate-800/50 text-slate-300 hover:bg-slate-700/70 hover:text-white border border-slate-600/40"
                          }`}
                          onClick={() => {
                            setCurrentPage(pageNum);
                            fetchBetLegs(pageNum);
                          }}
                        >
                          {pageNum}
                        </Button>
                      );
                    })}
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    className="border-slate-600/40 bg-slate-800/30 text-slate-300 hover:bg-slate-700/50 hover:border-slate-500/60 hover:text-white transition-all"
                    onClick={() => {
                      const newPage = Math.min(totalPages, currentPage + 1);
                      setCurrentPage(newPage);
                      fetchBetLegs(newPage);
                    }}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      )}

      {/* Individual Settlement Dialog */}
      <Dialog open={settlementDialogOpen} onOpenChange={setSettlementDialogOpen}>
        <DialogContent className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 border-2 border-slate-600/40 text-white w-[95vw] max-w-[650px] max-h-[90vh] overflow-hidden shadow-2xl p-0">
          {/* Header - Sticky */}
          <div className="sticky top-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 z-20 px-6 pt-6 pb-3 border-b border-slate-600/30">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2 mb-1">
                <div className={`p-2 rounded-lg shadow-lg ${
                  settlementType === "settle" 
                    ? "bg-gradient-to-br from-green-500 to-emerald-600" 
                    : "bg-gradient-to-br from-orange-500 to-red-600"
                }`}>
                  {settlementType === "settle" ? (
                    <CheckCircle className="w-5 h-5 text-white" />
                  ) : (
                    <XCircle className="w-5 h-5 text-white" />
                  )}
                </div>
                <span className="bg-gradient-to-r from-white to-slate-200 bg-clip-text text-transparent">
                  {settlementType === "settle" ? "Settle Bet" : "Refund Bet"}
                </span>
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs sm:text-sm ml-10">
                {settlementType === "settle"
                  ? "Select winner and enter match result"
                  : "Refund both users - Full stakes with zero commission"}
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4">
            {selectedLeg && (
              <div className="space-y-4">
              {/* Bet Details - Compact Card */}
              <div className={`rounded-xl border ${
                settlementType === "settle"
                  ? "bg-gradient-to-br from-blue-600/20 to-purple-600/15 border-blue-500/40"
                  : "bg-gradient-to-br from-orange-600/20 to-red-600/15 border-orange-500/40"
              }`}>
                <div className="p-4 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-current/20">
                    <span className="text-slate-300 text-xs font-medium">Bet ID:</span>
                    <span className="text-blue-400 font-mono text-xs bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20">
                      {selectedLeg.id.slice(0, 16)}...
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 text-xs font-medium">Match:</span>
                    <span className="text-white font-semibold text-sm">
                      {selectedLeg.offer.localteamName} vs {selectedLeg.offer.visitorteamName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-300 text-xs font-medium">Option:</span>
                    <span className="text-white font-medium text-sm">{formatOptionLabel(selectedLeg.offer.optionKey)}</span>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-current/20">
                    <span className="text-slate-300 text-xs font-medium">Stake:</span>
                    <div className="flex items-center gap-1">
                      <DollarSign className="w-4 h-4 text-green-400" />
                      <span className="text-green-400 font-bold text-lg">{selectedLeg.amount.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>

              {settlementType === "settle" && (
                <>
                  {/* Winner Selection */}
                  <div className="bg-gradient-to-br from-slate-800/50 to-slate-900/30 p-4 rounded-xl border border-slate-600/40 space-y-2.5">
                    <Label className="text-white font-semibold text-sm flex items-center gap-2">
                      <div className="p-1.5 bg-green-500/15 rounded-lg">
                        <Users className="w-3.5 h-3.5 text-green-300" />
                      </div>
                      Select Winner *
                    </Label>
                    <Select value={selectedWinner} onValueChange={setSelectedWinner}>
                      <SelectTrigger className="h-11 bg-slate-900/70 border-2 border-slate-600/40 text-white hover:border-green-400 focus:border-green-400 focus:ring-2 focus:ring-green-500/30 transition-all">
                        <SelectValue placeholder="Choose the winning user" />
                      </SelectTrigger>
                      <SelectContent className="bg-slate-800 border-slate-600/50">
                        <SelectItem value={selectedLeg.makerUserId} className="text-white hover:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-full flex items-center justify-center">
                              <span className="text-xs font-bold">{selectedLeg.maker.firstName.charAt(0)}</span>
                            </div>
                            {selectedLeg.maker.firstName} {selectedLeg.maker.lastName} <span className="text-blue-400 ml-1">(Maker)</span>
                          </div>
                        </SelectItem>
                        <SelectItem value={selectedLeg.takerUserId} className="text-white hover:bg-slate-700">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 bg-gradient-to-br from-green-500 to-emerald-500 rounded-full flex items-center justify-center">
                              <span className="text-xs font-bold">{selectedLeg.taker.firstName.charAt(0)}</span>
                            </div>
                            {selectedLeg.taker.firstName} {selectedLeg.taker.lastName} <span className="text-green-400 ml-1">(Taker)</span>
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Actual Value - Only for non-Match Winner options */}
                  {selectedLeg.offer.optionKey !== 'MATCH_WINNER' && (
                    <div className="bg-gradient-to-br from-blue-600/15 to-indigo-600/10 p-4 rounded-xl border border-blue-500/40 space-y-2.5">
                      <Label className="text-white font-semibold text-sm flex items-center gap-2">
                        <div className="p-1.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                          <Target className="w-4 h-4 text-white" />
                        </div>
                        Actual Match Result *
                      </Label>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="e.g., 45"
                        className="h-12 bg-slate-900/70 border-2 border-blue-500/40 text-white placeholder:text-slate-500 hover:border-blue-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-500/30 transition-all text-xl font-bold text-center"
                        value={actualValue}
                        onChange={(e) => setActualValue(e.target.value)}
                      />
                      <div className="flex items-center gap-2 text-blue-200 text-xs bg-blue-900/30 px-3 py-2 rounded-lg">
                        <AlertCircle className="w-3.5 h-3.5 text-blue-300" />
                        <p>Determines winner/loser for this bet</p>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Reason - Optional */}
              <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-600/40 space-y-2">
                <Label className="text-slate-200 font-semibold text-sm flex items-center gap-2">
                  <div className="p-1.5 bg-purple-500/15 rounded-lg">
                    <AlertCircle className="w-3.5 h-3.5 text-purple-300" />
                  </div>
                  Reason (Optional)
                </Label>
                <Textarea
                  placeholder={`Optional: Why ${settlementType === "settle" ? "settle manually?" : "refund?"}...`}
                  className="bg-slate-900/70 border border-slate-600/40 text-white placeholder:text-slate-500 min-h-[70px] hover:border-purple-400/50 focus:border-purple-400 focus:ring-2 focus:ring-purple-500/30 transition-all resize-none text-xs"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </div>

              {/* Warning - Compact Design */}
              <div className={`rounded-xl border shadow-lg ${
                settlementType === "settle"
                  ? "bg-gradient-to-br from-green-600/15 to-emerald-600/10 border-green-500/40"
                  : "bg-gradient-to-br from-orange-600/15 to-red-600/10 border-orange-500/40"
              }`}>
                <div className="p-4 flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${
                    settlementType === "settle" 
                      ? "bg-green-500/20" 
                      : "bg-orange-500/20"
                  }`}>
                    <AlertTriangle className={`w-5 h-5 ${
                      settlementType === "settle" ? "text-green-400" : "text-orange-400"
                    }`} />
                  </div>
                  <div className={`flex-1 ${
                    settlementType === "settle" ? "text-green-50" : "text-orange-50"
                  }`}>
                    {settlementType === "settle" ? (
                      <>
                        <h4 className="font-bold text-base mb-2">⚠️ Settlement Action</h4>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-start gap-2">
                            <span className="text-green-400 mt-0.5">✓</span>
                            <span>Winner gets payout <strong className="text-white">minus 5%</strong></span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-400 mt-0.5">✗</span>
                            <span>Loser forfeits stake</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-red-300 mt-0.5">⚡</span>
                            <span><strong className="text-red-200">IRREVERSIBLE</strong></span>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <h4 className="font-bold text-base mb-2">🔄 Refund Action</h4>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-start gap-2">
                            <span className="text-green-400 mt-0.5">✓</span>
                            <span>Both users get <strong className="text-white">100% back</strong></span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-green-400 mt-0.5">✓</span>
                            <span><strong className="text-white">No commission</strong></span>
                          </div>
                          <div className="flex items-start gap-2">
                            <span className="text-orange-400 mt-0.5">⚡</span>
                            <span><strong className="text-orange-200">IRREVERSIBLE</strong></span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              </div>
            )}
          </div>

          {/* Footer - Sticky */}
          <div className="sticky bottom-0 bg-gradient-to-t from-slate-950 via-slate-900 to-slate-900/90 z-20 px-6 pb-5 pt-4 border-t border-slate-600/40">
            <DialogFooter className="gap-2.5 flex-col sm:flex-row">
              <Button
                variant="outline"
                className="w-full sm:w-auto border border-slate-500/60 bg-slate-800/60 text-slate-200 hover:bg-slate-700/80 hover:border-slate-400/80 hover:text-white transition-all duration-200 min-w-[120px] h-11 font-semibold text-sm"
                onClick={() => {
                  setSettlementDialogOpen(false);
                  setSelectedWinner("");
                  setActualValue("");
                  setReason("");
                }}
                disabled={loading}
              >
                <XCircle className="w-4 h-4 mr-1.5" />
                Cancel
              </Button>
              <Button
                className={`relative w-full sm:flex-1 h-11 font-bold text-sm shadow-xl transition-all duration-300 overflow-hidden group ${
                  settlementType === "settle"
                    ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500"
                    : "bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500"
                }`}
                onClick={handleSettle}
                disabled={loading}
              >
                {/* Glow effect */}
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${
                  settlementType === "settle"
                    ? "bg-green-400/20 blur-xl"
                    : "bg-orange-400/20 blur-xl"
                }`}></div>
                
                <span className="relative z-10 flex items-center justify-center">
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                      Processing...
                    </>
                  ) : settlementType === "settle" ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-1.5" />
                      Confirm Settlement
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-1.5" />
                      Confirm Refund
                    </>
                  )}
                </span>
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bulk Settlement Dialog - Professional Design */}
      <Dialog open={bulkSettlementDialogOpen} onOpenChange={setBulkSettlementDialogOpen}>
        <DialogContent className="bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 border-2 border-slate-600/40 text-white w-[95vw] max-w-[650px] max-h-[90vh] overflow-hidden shadow-2xl p-0">
          {/* Header - Sticky */}
          <div className="sticky top-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 z-20 px-6 pt-6 pb-3 border-b border-slate-600/30">
            <DialogHeader>
              <DialogTitle className="text-xl sm:text-2xl font-bold flex items-center gap-2 mb-1">
                <div className={`p-2 rounded-lg shadow-lg ${
                  bulkSettlementType === "settle" 
                    ? "bg-gradient-to-br from-green-500 to-emerald-600" 
                    : "bg-gradient-to-br from-orange-500 to-red-600"
                }`}>
                  {bulkSettlementType === "settle" ? (
                    <CheckCircle className="w-5 h-5 text-white" />
                  ) : (
                    <XCircle className="w-5 h-5 text-white" />
                  )}
                </div>
                <span className="bg-gradient-to-r from-white to-slate-200 bg-clip-text text-transparent">
                  {bulkSettlementType === "settle" ? "Bulk Settlement" : "Bulk Refund"}
                </span>
              </DialogTitle>
              <DialogDescription className="text-slate-400 text-xs sm:text-sm ml-10">
                {bulkSettlementType === "settle"
                  ? "Automatically settle all bets based on match result"
                  : "Refund all users - Full stakes with zero commission"}
              </DialogDescription>
            </DialogHeader>
          </div>

          {/* Scrollable Content */}
          <div className="overflow-y-auto max-h-[calc(90vh-200px)] px-6 py-4">
            {selectedBulkOption && (
              <div className="space-y-5">
                {/* Option Details Card - Enhanced */}
                <div className={`relative overflow-hidden rounded-xl border ${
                  bulkSettlementType === "settle"
                    ? "bg-gradient-to-br from-blue-600/20 via-purple-600/15 to-indigo-600/10 border-blue-500/40"
                    : "bg-gradient-to-br from-orange-600/20 via-red-600/15 to-pink-600/10 border-orange-500/40"
                }`}>
                  <div className="p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-3 border-b border-current/20">
                      <div className="flex-1">
                        <h3 className="text-lg sm:text-xl font-bold text-white mb-1">
                          {formatOptionLabel(selectedBulkOption.optionKey)}
                        </h3>
                        <p className="text-slate-400 text-xs bg-slate-800/30 px-2 py-1 rounded w-fit font-mono">
                          {selectedBulkOption.optionKey}
                        </p>
                      </div>
                      <div className={`px-3 py-1 rounded-lg font-bold text-xs ${
                        bulkSettlementType === "settle"
                          ? "bg-green-500/20 text-green-300 border border-green-400/30"
                          : "bg-orange-500/20 text-orange-300 border border-orange-400/30"
                      }`}>
                        {bulkSettlementType === "settle" ? "SETTLEMENT" : "REFUND"}
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-600/30">
                        <div className="flex items-center gap-1.5 mb-1">
                          <Users className="w-4 h-4 text-blue-400" />
                          <p className="text-slate-300 text-xs font-semibold">BETS</p>
                        </div>
                        <p className="text-white font-black text-2xl">{selectedBulkOption.betCount || 0}</p>
                      </div>
                      <div className="bg-slate-800/40 p-3 rounded-lg border border-slate-600/30">
                        <div className="flex items-center gap-1.5 mb-1">
                          <DollarSign className="w-4 h-4 text-green-400" />
                          <p className="text-slate-300 text-xs font-semibold">AMOUNT</p>
                        </div>
                        <p className="text-green-400 font-black text-xl">
                          {(selectedBulkOption.totalAmount || 0).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Input - Only for Settlement */}
                {bulkSettlementType === "settle" && (
                  <div className="bg-gradient-to-br from-blue-600/15 to-indigo-600/10 p-4 rounded-xl border border-blue-500/40 space-y-2.5">
                    <Label className="text-white font-semibold text-sm flex items-center gap-2">
                      <div className="p-1.5 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg">
                        <Target className="w-4 h-4 text-white" />
                      </div>
                      {selectedBulkOption.optionKey === 'MATCH_WINNER' ? 'Select Winning Team *' : 'Actual Match Result *'}
                    </Label>
                    
                    {selectedBulkOption.optionKey === 'MATCH_WINNER' ? (
                      <Select value={bulkActualValue} onValueChange={setBulkActualValue}>
                        <SelectTrigger className="h-12 bg-slate-900/70 border-2 border-blue-500/40 text-white hover:border-blue-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-500/30 transition-all font-semibold">
                          <SelectValue placeholder="Select winning team" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-600/50">
                          {/* Team 1 - Always show with proper name and ID */}
                          {selectedBulkOption.localteamId && (
                            <SelectItem 
                              value={selectedBulkOption.localteamId.toString()} 
                              className="text-white hover:bg-slate-700 font-semibold"
                            >
                              🏏 {selectedBulkOption.team1Label || `${selectedBulkOption.localteamName} (ID: ${selectedBulkOption.localteamId})`}
                            </SelectItem>
                          )}
                          
                          {/* Team 2 - Always show with proper name and ID */}
                          {selectedBulkOption.visitorteamId && (
                            <SelectItem 
                              value={selectedBulkOption.visitorteamId.toString()}
                              className="text-white hover:bg-slate-700 font-semibold"
                            >
                              🏏 {selectedBulkOption.team2Label || `${selectedBulkOption.visitorteamName} (ID: ${selectedBulkOption.visitorteamId})`}
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                    ) : (
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="e.g., 45"
                        className="h-12 bg-slate-900/70 border-2 border-blue-500/40 text-white placeholder:text-slate-500 hover:border-blue-400 focus:border-blue-300 focus:ring-2 focus:ring-blue-500/30 transition-all text-xl font-bold text-center"
                        value={bulkActualValue}
                        onChange={(e) => setBulkActualValue(e.target.value)}
                      />
                    )}
                    
                    <div className="flex items-center gap-2 text-blue-200 text-xs bg-blue-900/30 px-3 py-2 rounded-lg">
                      <AlertCircle className="w-3.5 h-3.5 text-blue-300" />
                      <p>Determines <strong className="text-white">{selectedBulkOption.betCount} winners/losers</strong></p>
                    </div>
                  </div>
                )}

                {/* Reason - Optional */}
                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-600/40 space-y-2">
                  <Label className="text-slate-200 font-semibold text-sm flex items-center gap-2">
                    <div className="p-1.5 bg-purple-500/15 rounded-lg">
                      <AlertCircle className="w-3.5 h-3.5 text-purple-300" />
                    </div>
                    Reason (Optional)
                  </Label>
                  <Textarea
                    placeholder={`Optional: ${bulkSettlementType === "settle" ? "Why settle manually?" : "Why refund?"}...`}
                    className="bg-slate-900/70 border border-slate-600/40 text-white placeholder:text-slate-500 min-h-[70px] hover:border-purple-400/50 focus:border-purple-400 focus:ring-2 focus:ring-purple-500/30 transition-all resize-none text-xs"
                    value={bulkReason}
                    onChange={(e) => setBulkReason(e.target.value)}
                  />
                </div>

                {/* Warning Banner - Compact Design */}
                <div className={`rounded-xl border shadow-lg ${
                  bulkSettlementType === "settle"
                    ? "bg-gradient-to-br from-amber-600/15 to-orange-600/10 border-amber-500/40"
                    : "bg-gradient-to-br from-orange-600/15 to-red-600/10 border-orange-500/40"
                }`}>
                  <div className="p-4 flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${
                      bulkSettlementType === "settle" 
                        ? "bg-yellow-500/20" 
                        : "bg-orange-500/20"
                    }`}>
                      <AlertTriangle className={`w-5 h-5 ${
                        bulkSettlementType === "settle" ? "text-yellow-400" : "text-orange-400"
                      }`} />
                    </div>
                    <div className={`flex-1 ${
                      bulkSettlementType === "settle" ? "text-amber-50" : "text-orange-50"
                    }`}>
                      {bulkSettlementType === "settle" ? (
                        <>
                          <h4 className="font-bold text-base mb-2">⚠️ Critical Action</h4>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-start gap-2">
                              <span className="text-yellow-400 mt-0.5">•</span>
                              <span>Settles <strong className="text-white">{selectedBulkOption.betCount} bets</strong> automatically</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-green-400 mt-0.5">✓</span>
                              <span>Winners get payout <strong className="text-white">minus 5%</strong></span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-red-400 mt-0.5">✗</span>
                              <span>Losers forfeit stake</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-red-300 mt-0.5">⚡</span>
                              <span><strong className="text-red-200">IRREVERSIBLE</strong></span>
                            </div>
                          </div>
                          <div className="mt-3 p-2.5 bg-yellow-500/15 rounded-lg border border-yellow-400/30">
                            <p className="font-bold text-xs text-yellow-100">💡 Verify value before confirming!</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <h4 className="font-bold text-base mb-2">🔄 Refund Action</h4>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-start gap-2">
                              <span className="text-green-400 mt-0.5">✓</span>
                              <span>Refunds <strong className="text-white">{selectedBulkOption.betCount} bets</strong> instantly</span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-green-400 mt-0.5">✓</span>
                              <span>Users get <strong className="text-white">100% back</strong></span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-green-400 mt-0.5">✓</span>
                              <span><strong className="text-white">No commission</strong></span>
                            </div>
                            <div className="flex items-start gap-2">
                              <span className="text-orange-400 mt-0.5">⚡</span>
                              <span><strong className="text-orange-200">IRREVERSIBLE</strong></span>
                            </div>
                          </div>
                          <div className="mt-3 p-2.5 bg-green-500/15 rounded-lg border border-green-400/30">
                            <p className="font-bold text-xs text-green-100">✅ Fair refund for all users</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Footer - Sticky with Enhanced Buttons */}
          <div className="sticky bottom-0 bg-gradient-to-t from-slate-950 via-slate-900 to-slate-900/90 z-20 px-6 pb-5 pt-4 border-t border-slate-600/40">
            <DialogFooter className="gap-2.5 flex-col sm:flex-row">
              <Button
                variant="outline"
                className="w-full sm:w-auto border border-slate-500/60 bg-slate-800/60 text-slate-200 hover:bg-slate-700/80 hover:border-slate-400/80 hover:text-white transition-all duration-200 min-w-[120px] h-11 font-semibold text-sm"
                onClick={() => {
                  setBulkSettlementDialogOpen(false);
                  setBulkActualValue("");
                  setBulkReason("");
                }}
                disabled={loading}
              >
                <XCircle className="w-4 h-4 mr-1.5" />
                Cancel
              </Button>
              <Button
                className={`relative w-full sm:flex-1 h-11 font-bold text-sm shadow-xl transition-all duration-300 overflow-hidden group ${
                  bulkSettlementType === "settle"
                    ? "bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500"
                    : "bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-500 hover:to-red-500"
                }`}
                onClick={handleBulkSettle}
                disabled={loading}
              >
                {/* Glow effect */}
                <div className={`absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity ${
                  bulkSettlementType === "settle"
                    ? "bg-green-400/20 blur-xl"
                    : "bg-orange-400/20 blur-xl"
                }`}></div>
                
                <span className="relative z-10 flex items-center justify-center">
                  {loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-1.5 animate-spin" />
                      Processing {selectedBulkOption?.betCount || 0} bets...
                    </>
                  ) : bulkSettlementType === "settle" ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-1.5" />
                      Settle All {selectedBulkOption?.betCount} Bets
                    </>
                  ) : (
                    <>
                      <XCircle className="w-4 h-4 mr-1.5" />
                      Refund All {selectedBulkOption?.betCount} Bets
                    </>
                  )}
                </span>
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

