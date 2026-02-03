/**
 * Re-settlement Routes
 * Routes for manual bet re-settlement and refunds
 */

import { Router } from 'express';
import { getOfferForReSettlement, executeReSettlement, executeRefund } from '../controllers/reSettlementController';

const router = Router();

// Get offer details for re-settlement preview
// Auth handled by bara11-partners proxy layer
router.get('/preview/:offerId', getOfferForReSettlement);

// Execute re-settlement
// Auth handled by bara11-partners proxy layer
router.post('/execute', executeReSettlement);

// Execute full refund (returns stakes to all participants)
// Auth handled by bara11-partners proxy layer
router.post('/refund', executeRefund);

export default router;

