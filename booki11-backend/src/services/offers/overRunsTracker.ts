/**
 * Over Runs Tracker
 * 
 * Purpose: Track runs scored in each over by monitoring scoreboard changes
 * This is a fallback when SportMonks doesn't provide complete runs array
 * 
 * Strategy: When over completes, calculate runs = current score - previous score
 */

import redis from '../../config/redis';
import logger from '../../utils/logger';

interface OverRunsData {
  fixtureId: number;
  innings: number;
  over: number;
  runs: number;
  wickets: number;
  timestamp: number;
}

const RUNS_KEY = (fixtureId: number, innings: number, over: number) => 
  `runs:${fixtureId}:${innings}:${over}`;

const INNINGS_SCORE_KEY = (fixtureId: number, innings: number) => 
  `innings_score:${fixtureId}:${innings}`;

/**
 * Track over completion and calculate runs
 * Called from cricketSync when scoreboard updates
 */
export async function trackOverCompletion(
  fixtureId: number,
  innings: number,
  completedOver: number,
  currentScore: number,
  currentWickets: number
): Promise<void> {
  try {
    // Get previous innings score
    const prevKey = INNINGS_SCORE_KEY(fixtureId, innings);
    const prevData = await redis.get(prevKey);
    const prev = prevData ? JSON.parse(prevData) : { score: 0, lastOver: 0 };
    
    // ✅ CRITICAL FIX: Detect data mismatch (e.g., trying to track over 5 but lastOver is 20)
    // This happens when innings detection was wrong and stored 1st innings data as 2nd innings
    if (prev.lastOver > 0 && completedOver < prev.lastOver - 5) {
      
      // Reset to allow fresh tracking
      await redis.set(prevKey, JSON.stringify({
        score: 0,
        wickets: 0,
        lastOver: 0
      }), 'EX', 86400);
      
      // Update prev to reflect reset
      prev.score = 0;
      prev.wickets = 0;
      prev.lastOver = 0;
    }
    
    // If this is the same over we already tracked, skip
    if (completedOver <= prev.lastOver) {
      return;
    }
    
    // Calculate runs in this over
    const runsInOver = currentScore - prev.score;
    const wicketsInOver = currentWickets - (prev.wickets || 0);
    
    // Store runs for this over
    const key = RUNS_KEY(fixtureId, innings, completedOver);
    const data: OverRunsData = {
      fixtureId,
      innings,
      over: completedOver,
      runs: runsInOver,
      wickets: wicketsInOver,
      timestamp: Date.now()
    };
    
    // ✅ OPTIMIZATION: Shorter TTL since tracker is NO LONGER used for settlement
    // Tracker disabled for individual overs - keeping for debugging only
    // TTL: 6 hours (match duration + buffer) instead of 24 hours
    const TTL_SECONDS = 6 * 60 * 60; // 6 hours
    
    await redis.set(key, JSON.stringify(data), 'EX', TTL_SECONDS);
    
    // Update innings tracking
    await redis.set(prevKey, JSON.stringify({
      score: currentScore,
      wickets: currentWickets,
      lastOver: completedOver
    }), 'EX', TTL_SECONDS);
    
    
  } catch (error: any) {
  }
}

/**
 * Get runs for a specific over
 * First tries SportMonks API data, then falls back to our tracked data
 */
export async function getOverRuns(
  fixtureId: number,
  innings: number,
  over: number
): Promise<number | null> {
  try {
    // ✅ CRITICAL VALIDATION: Ensure innings is valid
    if (innings !== 1 && innings !== 2) {
      return null;
    }
    
    const key = RUNS_KEY(fixtureId, innings, over);
    const data = await redis.get(key);
    
    if (!data) {
      return null;
    }
    
    const parsed: OverRunsData = JSON.parse(data);
    
    // ✅ CRITICAL VALIDATION: Verify innings matches
    if (parsed.innings !== innings) {
      return null;
    }
    
    
    return parsed.runs;
    
  } catch (error: any) {
    return null;
  }
}

/**
 * Get runs for a range of overs (for multi-over options)
 */
export async function getRangeRuns(
  fixtureId: number,
  innings: number,
  startOver: number,
  endOver: number
): Promise<number | null> {
  try {
    let totalRuns = 0;
    let missingOvers: number[] = [];
    
    for (let over = startOver; over <= endOver; over++) {
      const runs = await getOverRuns(fixtureId, innings, over);
      
      if (runs === null) {
        missingOvers.push(over);
      } else {
        totalRuns += runs;
      }
    }
    
    const totalOversChecked = endOver - startOver + 1;
    const availableOvers = totalOversChecked - missingOvers.length;
    const availabilityPercentage = (availableOvers / totalOversChecked) * 100;
    
    if (missingOvers.length > 0) {
      
      // ✅ CRITICAL DECISION: DO NOT settle with incomplete data
      // Reason: Missing overs could have had significant runs
      // Settling with partial data = WRONG WINNER = Real money loss!
      
      // Example why this is dangerous:
      // Actual: Overs 1-10 total = 100 runs
      // Available: 6 overs = 49 runs
      // Missing: 4 overs = 51 runs (actual)
      // If we settle with 49 runs but bet was Over 60.5:
      //   UNDER would win (49 < 60.5) ❌ WRONG!
      //   Actual OVER should win (100 > 60.5) ✅ CORRECT
      
      return null;
    }
    
    
    return totalRuns;
    
  } catch (error: any) {
    return null;
  }
}

/**
 * Clear tracking data for a fixture (when match ends)
 */
export async function clearFixtureTracking(fixtureId: number): Promise<void> {
  try {
    // Clear innings scores
    await redis.del(INNINGS_SCORE_KEY(fixtureId, 1));
    await redis.del(INNINGS_SCORE_KEY(fixtureId, 2));
    
    // Note: Individual over keys will expire naturally after 24 hours
    
  } catch (error: any) {
  }
}

