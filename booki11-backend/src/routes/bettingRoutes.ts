import { Router } from 'express';
import {
  createMatchWinnerBet,
  createOverUnderBet,
  acceptBet,
  getBets,
  getMyBets,
  getBetDetails
} from '../controllers/bettingController';
import {
  validateCreateBet,
  validateCreateMatchWinnerBet,
  validateCreateOverUnderBet,
  validateAcceptBet
} from '../middleware/validation';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.post('/create-match-winner', 
  authenticateToken, 
  validateCreateBet, 
  validateCreateMatchWinnerBet, 
  createMatchWinnerBet
);

router.post('/create-over-under', 
  authenticateToken, 
  validateCreateBet, 
  validateCreateOverUnderBet, 
  createOverUnderBet
);

router.post('/:betId/accept', 
  authenticateToken, 
  validateAcceptBet, 
  acceptBet
);

router.get('/', getBets);
router.get('/my-bets', authenticateToken, getMyBets);
router.get('/:id/details', getBetDetails);

export default router;
