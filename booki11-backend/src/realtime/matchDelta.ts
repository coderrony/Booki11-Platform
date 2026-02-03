import redis from '../config/redis';
import type { CricketMatch } from '../interfaces/cricketDataProvider';
import { trackOverCompletion } from '../services/offers/overRunsTracker';

type Snapshot = {
  status: string;
  live: boolean;
  tossWonTeamId?: number | null;
  totalOversPlayed?: number | null;
  scoreboards: Record<string, { score?: number|null; wickets?: number|null; overs?: number|null }>;
  runs?: Array<{ inning: number; over: number; runs: number; wickets?: number }>;
};

function toSnapshot(m: CricketMatch): Snapshot {
  const scoreboards: Snapshot['scoreboards'] = {};
  for (const sb of (m.scoreboards || [])) {
    const key = `${sb.teamId}:${sb.type}`;
    scoreboards[key] = { score: sb.score ?? null, wickets: sb.wickets ?? null, overs: sb.overs ?? null };
  }
  
  // CRITICAL: Include runs data for settlement
  const runs = (m.runs || []).map((r: any) => ({
    inning: Number(r.inning || r.innings || 1),
    over: Number(r.over),
    runs: Number(r.runs || 0),
    wickets: r.wickets !== undefined ? Number(r.wickets) : undefined
  }));
  
  return {
    status: m.status,
    live: !!m.live,
    tossWonTeamId: m.tossWonTeamId ? Number(m.tossWonTeamId) : null,
    totalOversPlayed: m.totalOversPlayed ? Number(m.totalOversPlayed) : null,
    scoreboards,
    runs: runs.length > 0 ? runs : undefined,
  };
}

export type MatchEvent =
  | { type: 'status_changed'; from: string; to: string; fixtureId: number }
  | { type: 'live_flag_changed'; from: boolean; to: boolean; fixtureId: number }
  | { type: 'toss_set'; fixtureId: number; tossWonTeamId: number|null }
  | { type: 'overs_changed'; fixtureId: number; from?: number|null; to?: number|null }
  | { type: 'scoreboard_updated'; fixtureId: number; updates: Array<{ key: string; from: any; to: any }> };

export async function detectDeltaAndStore(fixtureId: number, match: CricketMatch): Promise<MatchEvent[]> {
  const key = `rt:fixture:${fixtureId}`;
  const prevRaw = await redis.get(key);
  const curr = toSnapshot(match);
  const events: MatchEvent[] = [];

  if (!prevRaw) {
    await redis.set(key, JSON.stringify(curr), 'EX', 3600);
    if (curr.live) {
      events.push({ type: 'status_changed', from: 'NS', to: curr.status, fixtureId });
    }
    return events;
  }

  const prev: Snapshot = JSON.parse(prevRaw);

  if (prev.status !== curr.status) {
    events.push({ type: 'status_changed', from: prev.status, to: curr.status, fixtureId });
  }
  if (prev.live !== curr.live) {
    events.push({ type: 'live_flag_changed', from: prev.live, to: curr.live, fixtureId });
  }
  if (prev.tossWonTeamId !== curr.tossWonTeamId) {
    events.push({ type: 'toss_set', fixtureId, tossWonTeamId: curr.tossWonTeamId ?? null });
  }
  if (prev.totalOversPlayed !== curr.totalOversPlayed) {
    events.push({ type: 'overs_changed', fixtureId, from: prev.totalOversPlayed ?? null, to: curr.totalOversPlayed ?? null });
  }

  const updates: Array<{ key: string; from: any; to: any }> = [];
  const allKeys = new Set([...Object.keys(prev.scoreboards), ...Object.keys(curr.scoreboards)]);
  for (const k of allKeys) {
    const a = prev.scoreboards[k] || {};
    const b = curr.scoreboards[k] || {};
    if ((a.score ?? null) !== (b.score ?? null) ||
        (a.wickets ?? null) !== (b.wickets ?? null) ||
        String(a.overs ?? '') !== String(b.overs ?? '')) {
      updates.push({ key: k, from: a, to: b });
      
      // Track over completion for settlement
      const prevOvers = a.overs ? Number(a.overs) : 0;
      const currOvers = b.overs ? Number(b.overs) : 0;
      
      // If over increased (completed), track the runs
      if (currOvers > prevOvers && Math.floor(currOvers) > Math.floor(prevOvers)) {
        const completedOver = Math.floor(prevOvers) + 1;
        const currentScore = b.score || 0;
        const currentWickets = b.wickets || 0;
        
        // Get previous score for this scoreboard to calculate runs in this over
        const prevScore = a.score || 0;
        
        // ✅ CRITICAL FIX: Determine innings by checking which scoreboard is actively changing
        const matchStatus = String(curr.status || '').toUpperCase();
        const matchType = String(match.type || 'T20').toUpperCase();
        
        let maxOvers = 20;
        if (matchType.includes('ODI')) maxOvers = 50;
        else if (matchType.includes('T10')) maxOvers = 10;
        else if (matchType.includes('T20')) maxOvers = 20;
        else if (matchType.includes('TEST')) maxOvers = 90; // Test match per innings
        
        let innings = 1;
        
        // Primary method: Check match status (most reliable)
        if (matchStatus.includes('2ND INNINGS') || 
            matchStatus.includes('SECOND INNINGS') ||
            matchStatus.includes('2ND INN')) {
          innings = 2;
        }
        // Secondary method: Check which scoreboard is changing and compare overs
        else {
          // Get the other scoreboard
          const allScoreboards = Object.entries(curr.scoreboards);
          const otherScoreboard = allScoreboards.find(([key]) => key !== k);
          
          if (otherScoreboard) {
            const [otherKey, otherData] = otherScoreboard;
            const otherOvers = otherData.overs ? Number(otherData.overs) : 0;
            
            // If the other team has completed their innings (high overs) and this team is starting fresh (low overs)
            // then this is 2nd innings
            if (otherOvers >= maxOvers * 0.9 && currOvers < maxOvers * 0.5) {
              innings = 2;
            }
            // Also check if other team has significant overs and this scoreboard was just reset/started
            else if (otherOvers > 5 && prevOvers === 0 && currOvers > 0) {
              innings = 2;
            }
          }
        }
        
        const runsInOver = currentScore - prevScore;
        
        
        trackOverCompletion(fixtureId, innings, completedOver, currentScore, currentWickets).catch(err => {
        });
      }
    }
  }
  if (updates.length) {
    events.push({ type: 'scoreboard_updated', fixtureId, updates });
  }

  await redis.set(key, JSON.stringify(curr), 'EX', 3600);
  return events;
}
