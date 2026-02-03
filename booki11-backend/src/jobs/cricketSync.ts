import cricketDataService from '../services/cricketDataService';
import { getIO } from '../realtime/io';
import { detectDeltaAndStore } from '../realtime/matchDelta';
import * as optionEngine from '../services/bettingOptions/optionEngine';
import redis from '../config/redis';

const LIVE_SYNC_MS = 5000; // 5 seconds for live match updates (faster for better UX)
const UPCOMING_SYNC_MS = 300000; // 5 minutes for upcoming match updates (fallback only)

export function startCricketSyncJobs() {
  setInterval(async () => {
    try {
      const lives = await cricketDataService.getLivescores({ include: 'localteam,visitorteam,league,season,scoreboards,runs' });

      // ✅ OPTIMIZATION: Skip processing if no live matches
      if (lives.length === 0) {
        return;
      }

      const io = getIO();
      for (const m of lives) {
        const fixtureId = Number(m.id);
        
        const prevRaw = await redis.get(`rt:fixture:${fixtureId}`);
        const prevSnapshot = prevRaw ? JSON.parse(prevRaw) : null;
        
        const events = await detectDeltaAndStore(fixtureId, m);
        io.to(`match_${fixtureId}`).emit('match_update', { fixtureId, events, matchData: m });
        io.to('matches_feed').emit('fixtures_updated', { fixtureId });
        
        await optionEngine.updateOptionsOnEvents(fixtureId, prevSnapshot, m, events);
      }
    } catch (e) {
    }
  }, LIVE_SYNC_MS);

  setInterval(async () => {
    try {
      const fixtures = await cricketDataService.getFixtures({ status: 'NS,LIVE', include: 'localteam,visitorteam,league,season,scoreboards' });

      // ✅ OPTIMIZATION: Skip if no upcoming/live matches
      if (fixtures.length === 0) {
        return;
      }

      const io = getIO();
      for (const m of fixtures) {
        const fixtureId = Number(m.id);
        
        const prevRaw = await redis.get(`rt:fixture:${fixtureId}`);
        const prevSnapshot = prevRaw ? JSON.parse(prevRaw) : null;
        
        const events = await detectDeltaAndStore(fixtureId, m);
        io.to(`match_${fixtureId}`).emit('match_update', { fixtureId, events, matchData: m });
        io.to('matches_feed').emit('fixtures_updated', { fixtureId });
        
        await optionEngine.updateOptionsOnEvents(fixtureId, prevSnapshot, m, events);
      }
    } catch (e) {
    }
  }, UPCOMING_SYNC_MS);
}
