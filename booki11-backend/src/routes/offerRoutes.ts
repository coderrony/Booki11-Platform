import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { createOffer, acceptOffer, cancelOffer, listOffers, getMyOffers, getGlobalOffers } from '../controllers/offerController';
import { rateLimit } from '../middleware/rateLimit';
import { idempotency } from '../middleware/idempotency';

const router = Router();

router.post(
  '/create',
  authenticateToken,
  rateLimit({ keyPrefix: 'offers:create', limit: 20, windowSec: 10 }),
  idempotency({ keyPrefix: 'offers:create', ttlSec: 60 }),
  createOffer
);

router.post(
  '/accept',
  authenticateToken,
  rateLimit({ keyPrefix: 'offers:accept', limit: 30, windowSec: 10 }),
  idempotency({ keyPrefix: 'offers:accept', ttlSec: 60 }),
  acceptOffer
);

router.post(
  '/cancel',
  authenticateToken,
  rateLimit({ keyPrefix: 'offers:cancel', limit: 20, windowSec: 10 }),
  idempotency({ keyPrefix: 'offers:cancel', ttlSec: 60 }),
  cancelOffer
);

router.get(
  '/',
  listOffers
);

router.get(
  '/my-offers',
  authenticateToken,
  getMyOffers
);

router.get(
  '/global',
  rateLimit({ keyPrefix: 'offers:global', limit: 100, windowSec: 60 }),
  getGlobalOffers
);

export default router;


