/**
 * Manual Settlement Routes
 * 
 * These routes are for bara11-partners admin panel to manually
 * settle or cancel bet legs when automatic settlement fails.
 */

/**
 * Manual Settlement Routes
 * 
 * These routes are for bara11-partners admin panel to manually
 * settle or cancel bet legs when automatic settlement fails.
 * 
 * All routes require authentication from bara11-partners.
 * POST routes require ADMIN or SUPPORT role.
 */

import { Router } from 'express';
import { 
  getPendingManualSettlement, 
  manuallySettleLeg,
  cancelLegManually,
  getSettlementStats,
  getFixturesWithUnsettledBets,
  getAvailableOptions,
  bulkSettleByOption,
  bulkRefundByOption,
  getOptionsWithBetCounts,
  getSettlementProgressEndpoint
} from '../controllers/manualSettlementController';
import { authenticateAdmin } from '../middleware/roleAuth';

const router = Router();

// Public GET endpoints (read-only, no auth required for now)
// In production, you may want to add authentication for these too

// Get pending manual settlements with filters
router.get('/pending', getPendingManualSettlement);

// Get settlement statistics
router.get('/stats', getSettlementStats);

// Get fixtures with unsettled bets
router.get('/fixtures', getFixturesWithUnsettledBets);

// Get available options for a fixture and innings
router.get('/options', getAvailableOptions);

// Get options with bet counts for bulk settlement
router.get('/options-with-counts', getOptionsWithBetCounts);

// Get settlement progress (real-time progress tracking)
router.get('/progress', getSettlementProgressEndpoint);

// Protected POST endpoints (require admin authentication)

// Manually settle a leg (admin/support only)
router.post('/settle', authenticateAdmin, manuallySettleLeg);

// Cancel a leg and refund users (admin/support only)
router.post('/cancel', authenticateAdmin, cancelLegManually);

// Bulk settle all bets for a specific option (admin/support only)
router.post('/bulk-settle', authenticateAdmin, bulkSettleByOption);

// Bulk refund all bets for a specific option (admin/support only)
router.post('/bulk-refund', authenticateAdmin, bulkRefundByOption);

export default router;

