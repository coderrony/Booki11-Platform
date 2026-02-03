import { Router } from 'express';
import { getFixtures, getFixtureById, getLivescores, getLocalFixtures, getFixtureOptions, refreshBettingOptions } from '../controllers/cricketController';

const router = Router();

router.get('/fixtures', getFixtures);
router.get('/fixtures/local', getLocalFixtures);
router.get('/fixtures/:id', getFixtureById);
router.get('/fixtures/:id/options', getFixtureOptions);
router.post('/fixtures/:id/options/refresh', refreshBettingOptions);
router.get('/livescores', getLivescores);

export default router;
