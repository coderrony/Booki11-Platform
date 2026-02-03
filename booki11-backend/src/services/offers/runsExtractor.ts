/**
 * Runs Extractor Service
 * 
 * Purpose: Safely extract actual runs from SportMonks API response
 * for bet settlement. Includes comprehensive validation and error handling.
 * 
 * Security: All data is validated before use to prevent settlement errors
 * with real money transactions.
 */

import logger from '../../utils/logger';
import * as overRunsTracker from './overRunsTracker';

export interface RunsExtractionResult {
  success: boolean;
  actualRuns: number | null;
  message: string;
  metadata?: {
    source: string;
    innings: number;
    optionKey: string;
    dataPoints?: number; // Number of data points used for calculation
    requiresManualSettlement?: boolean; // If true, manual settlement needed
    safetyNote?: string; // Additional safety information
    expectedDataPoints?: number; // Expected number of data points
    invalidOvers?: Array<{over: number, runs: any}>; // Invalid overs detected
  };
}

/**
 * Extract actual runs for a betting option from fixture data
 * 
 * @param fixture - SportMonks fixture object with runs array
 * @param optionKey - Betting option key (e.g., FIRST_OVER_TOTAL)
 * @param innings - Innings number (1 or 2)
 * @param meta - Optional metadata (over number, range, etc.)
 * @returns RunsExtractionResult with actual runs or error
 */
/**
 * Fetch runs data directly from SportMonks API if not available in fixture object
 */
async function fetchRunsFromAPI(fixtureId: number): Promise<any[]> {
  try {
    const axios = require('axios');
    const token = process.env.SPORTMONKS_API_TOKEN;
    
    if (!token) {
      return [];
    }
    
    const apiUrl = `https://cricket.sportmonks.com/api/v2.0/fixtures/${fixtureId}?api_token=${token}&include=runs`;
    const response = await axios.get(apiUrl, { timeout: 10000 });
    const fixtureData = response.data?.data;
    
    if (fixtureData && fixtureData.runs) {
      const runsData = fixtureData.runs.data || fixtureData.runs || [];
      return runsData;
    }
    
    return [];
  } catch (error: any) {
    return [];
  }
}

export async function getActualRunsForOption(
  fixture: any,
  optionKey: string,
  innings: number,
  meta?: any
): Promise<RunsExtractionResult> {
  try {
    // Validation: Check required parameters
    if (!fixture) {
      return {
        success: false,
        actualRuns: null,
        message: 'Fixture data is null or undefined'
      };
    }

    if (!optionKey) {
      return {
        success: false,
        actualRuns: null,
        message: 'Option key is required'
      };
    }

    if (!innings || innings < 1 || innings > 2) {
      return {
        success: false,
        actualRuns: null,
        message: `Invalid innings number: ${innings}`
      };
    }

    // Get runs array from fixture
    let runs = fixture.runs || [];
    
    // ✅ FALLBACK: If fixture.runs is empty/invalid, try fetching directly from API
    // This handles cases where fixture is not synced to database or runs not included
    if (!Array.isArray(runs) || runs.length === 0) {
      runs = await fetchRunsFromAPI(fixture.id);
    }
    
    if (!Array.isArray(runs)) {
      runs = [];
    }

    // Filter runs for specific innings
    const inningsRuns = Array.isArray(runs) ? runs.filter((r: any) => 
      r && typeof r === 'object' && (Number(r.inning) === innings || Number(r.innings) === innings)
    ) : [];

    
    // ✅ CRITICAL SAFETY: For 2nd innings bets, verify 2nd innings has actually started
    if (innings === 2 && inningsRuns.length === 0) {
      // Check if 2nd innings has started by looking at scoreboards
      const scoreboards = fixture.scoreboards || [];
      const innings2Started = scoreboards.some((sb: any) => {
        // For 2nd innings to have started, we need at least one team with small overs (0-2)
        const overs = Number(sb.overs || 0);
        return overs > 0 && overs < 3; // 2nd innings just started
      });
      
      if (!innings2Started) {
        
        return {
          success: false,
          actualRuns: null,
          message: '2nd innings bet cannot be settled - 2nd innings has not started yet.',
          metadata: {
            source: '2ND_INNINGS_NOT_STARTED',
            innings,
            optionKey,
            requiresManualSettlement: false // Will auto-settle when 2nd innings starts
          }
        };
      }
    }

    // Handle different option types
    if (optionKey === 'FIRST_OVER_TOTAL' || 
        (optionKey.includes('FIRST_OVER_TOTAL') && meta?.innings === innings)) {
      return extractFirstOverRuns(inningsRuns, innings, optionKey, fixture.id);
    }

    if (optionKey === 'FIRST_INNINGS_TOTAL') {
      return extractFirstInningsTotalRuns(fixture, innings, optionKey);
    }

    if (optionKey.includes('MULTI_OVER_TOTAL')) {
      return await extractMultiOverRuns(inningsRuns, meta, innings, optionKey, fixture.id);
    }

    if (optionKey.includes('OVER_TOTAL') && !optionKey.includes('FIRST') && !optionKey.includes('MULTI')) {
      return await extractSpecificOverRuns(inningsRuns, meta, innings, optionKey, fixture.id);
    }

    return {
      success: false,
      actualRuns: null,
      message: `Unsupported option type: ${optionKey}`
    };

  } catch (error: any) {
    return {
      success: false,
      actualRuns: null,
      message: `Extraction error: ${error?.message || 'Unknown error'}`
    };
  }
}

/**
 * Extract runs from Over 1
 * Uses tracker fallback if API data not available
 */
async function extractFirstOverRuns(
  inningsRuns: any[],
  innings: number,
  optionKey: string,
  fixtureId: number
): Promise<RunsExtractionResult> {
  // ✅ PRIMARY: Try SportMonks API data first (most reliable)
  const over1 = inningsRuns.find((r: any) => Number(r.over) === 1);

  if (over1) {
    const runs = Number(over1.runs);

    // ✅ CRITICAL: Validate runs is within cricket's possible range (0-36 per over)
    if (!isNaN(runs) && runs >= 0 && runs <= 36) {
      return {
        success: true,
        actualRuns: runs,
        message: 'Successfully extracted Over 1 runs from SportMonks API',
        metadata: {
          source: 'SPORTMONKS_API',
          innings,
          optionKey,
          dataPoints: 1
        }
      };
    } else if (runs > 36) {
    }
  }

  // ✅ PRODUCTION SAFETY: DO NOT use tracker for individual overs (unreliable with batch updates)
  // Tracker calculates: runsInOver = currentScore - previousScore
  // This FAILS when:
  //   - API updates in batches (e.g., jumps from over 1.3 to 2.1)
  //   - Score difference includes multiple overs
  //   - Result: WRONG RUNS attributed to wrong over
  //   - Example: Over 3 shows 2 runs but actual is 8 runs
  //   - Consequence: WRONG WINNER, real money loss!
  
  return {
    success: false,
    actualRuns: null,
    message: 'SportMonks API data not available for Over 1. Manual settlement required to ensure 100% accuracy.',
    metadata: { 
      source: 'API_DATA_MISSING', 
      innings, 
      optionKey,
      requiresManualSettlement: true,
      safetyNote: 'Tracker disabled - prevents wrong settlement due to batch update issues'
    }
  };
}

/**
 * Extract runs from a specific over
 * Uses tracker fallback if API data not available
 */
async function extractSpecificOverRuns(
  inningsRuns: any[],
  meta: any,
  innings: number,
  optionKey: string,
  fixtureId: number
): Promise<RunsExtractionResult> {
  const overNumber = Number(meta?.over);

  if (isNaN(overNumber) || overNumber < 1) {
    return {
      success: false,
      actualRuns: null,
      message: `Invalid over number in meta: ${meta?.over}`
    };
  }

  // ✅ PRIMARY: Try SportMonks API data first (most reliable)
  const overData = inningsRuns.find((r: any) => Number(r.over) === overNumber);

  if (overData) {
    const runs = Number(overData.runs);

    // ✅ CRITICAL: Validate runs is within cricket's possible range (0-36 per over)
    if (!isNaN(runs) && runs >= 0 && runs <= 36) {
      return {
        success: true,
        actualRuns: runs,
        message: `Successfully extracted Over ${overNumber} runs from SportMonks API`,
        metadata: {
          source: 'SPORTMONKS_API',
          innings,
          optionKey,
          dataPoints: 1
        }
      };
    } else if (runs > 36) {
    }
  }

  // ✅ PRODUCTION SAFETY: DO NOT use tracker for individual overs
  // Tracker has PROVEN to be unreliable for individual over runs
  // Evidence: Over 3 actual = 8 runs, tracker stored = 2 runs (screenshots)
  // Cause: Batch updates + score difference calculation = WRONG attribution
  
  return {
    success: false,
    actualRuns: null,
    message: `SportMonks API data not available for Over ${overNumber}. Manual settlement required to ensure 100% accuracy.`,
    metadata: { 
      source: 'API_DATA_MISSING', 
      innings, 
      optionKey,
      requiresManualSettlement: true,
      safetyNote: 'Tracker disabled for production safety - prevents wrong winner'
    }
  };
}

/**
 * Extract total runs from 1st innings (from scoreboard)
 */
function extractFirstInningsTotalRuns(
  fixture: any,
  innings: number,
  optionKey: string
): RunsExtractionResult {
  if (innings !== 1) {
    return {
      success: false,
      actualRuns: null,
      message: 'FIRST_INNINGS_TOTAL only applies to innings 1'
    };
  }

  const scoreboards = fixture.scoreboards || [];
  
  if (!Array.isArray(scoreboards) || scoreboards.length === 0) {
    return {
      success: false,
      actualRuns: null,
      message: 'No scoreboard data available'
    };
  }

  const scoreboard = scoreboards[0];

  if (!scoreboard) {
    return {
      success: false,
      actualRuns: null,
      message: '1st innings scoreboard not found'
    };
  }

  const totalRuns = Number(scoreboard.score);

  if (isNaN(totalRuns) || totalRuns < 0) {
    return {
      success: false,
      actualRuns: null,
      message: `Invalid total score in scoreboard: ${scoreboard.score}`
    };
  }

  return {
    success: true,
    actualRuns: totalRuns,
    message: 'Successfully extracted 1st Innings total runs',
    metadata: {
      source: 'FIRST_INNINGS_TOTAL',
      innings: 1,
      optionKey,
      dataPoints: 1
    }
  };
}

/**
 * Extract runs from a range of overs (multi-over total)
 * Uses tracker fallback if API data not available
 */
async function extractMultiOverRuns(
  inningsRuns: any[],
  meta: any,
  innings: number,
  optionKey: string,
  fixtureId: number
): Promise<RunsExtractionResult> {
  const start = Number(meta?.start || 1);
  const end = Number(meta?.end || 15);

  if (isNaN(start) || isNaN(end) || start < 1 || end < start) {
    return {
      success: false,
      actualRuns: null,
      message: `Invalid over range in meta: ${start}-${end}`
    };
  }

  // ✅ CRITICAL VALIDATION: Check we have ALL overs in range from API
  const rangeOvers = inningsRuns.filter((r: any) => {
    const over = Number(r.over);
    return over >= start && over <= end;
  });

  const expectedOvers = end - start + 1;
  const missingOvers = expectedOvers - rangeOvers.length;

  // ✅ FALLBACK: If incomplete API data, try tracker with validation
  if (rangeOvers.length < expectedOvers) {
    
    const trackedRuns = await overRunsTracker.getRangeRuns(fixtureId, innings, start, end);
    
    if (trackedRuns === null) {
      
      return {
        success: false,
        actualRuns: null,
        message: `Overs ${start}-${end} data not available from both API and tracker. Manual settlement required.`,
        metadata: {
          source: 'BOTH_FAILED',
          innings,
          optionKey,
          dataPoints: rangeOvers.length,
          expectedDataPoints: expectedOvers,
          requiresManualSettlement: true
        }
      };
    }
    
    // ✅ VALIDATE: Tracker runs must be reasonable (each over max 36, so total max = expectedOvers * 36)
    const maxPossibleRuns = expectedOvers * 36;
    if (trackedRuns < 0 || trackedRuns > maxPossibleRuns) {
      
      return {
        success: false,
        actualRuns: null,
        message: `Tracker returned invalid runs for Overs ${start}-${end}. Manual settlement required.`,
        metadata: {
          source: 'TRACKER_INVALID',
          innings,
          optionKey,
          requiresManualSettlement: true
        }
      };
    }
    
    
    return {
      success: true,
      actualRuns: trackedRuns,
      message: `Successfully extracted Overs ${start}-${end} runs from tracker (validated)`,
      metadata: {
        source: 'RUNS_TRACKER_VALIDATED',
        innings,
        optionKey,
        dataPoints: expectedOvers
      }
    };
  }

  // ✅ Calculate total runs and validate each over
  let totalRuns = 0;
  const invalidOvers: Array<{over: number, runs: any}> = [];

  for (const overData of rangeOvers) {
    const runs = Number(overData.runs);
    const overNum = Number(overData.over);
    
    // ✅ Validate runs is within cricket's possible range (0-36 per over)
    if (isNaN(runs) || runs < 0 || runs > 36) {
      invalidOvers.push({ over: overNum, runs: overData.runs });
    } else {
      totalRuns += runs;
    }
  }

  if (invalidOvers.length > 0) {
    
    return {
      success: false,
      actualRuns: null,
      message: `Invalid runs data in overs ${start}-${end}: ${invalidOvers.length} overs have invalid values`,
      metadata: {
        source: 'API_DATA_INVALID',
        innings,
        optionKey,
        invalidOvers,
        requiresManualSettlement: true
      }
    };
  }

  // ✅ SUCCESS: All overs validated and complete from SportMonks API
  return {
    success: true,
    actualRuns: totalRuns,
    message: `Successfully extracted Overs ${start}-${end} runs from SportMonks API (${rangeOvers.length} overs validated)`,
    metadata: {
      source: 'SPORTMONKS_API',
      innings,
      optionKey,
      dataPoints: rangeOvers.length
    }
  };
}

/**
 * Check if an option can be settled based on current match progress
 * 
 * @param optionKey - Betting option key
 * @param meta - Option metadata
 * @param currentOvers - Current overs completed in the innings
 * @param inningsStatus - Current match/innings status
 * @param matchType - Match type (T20, ODI, etc.)
 * @returns boolean - true if option can be settled
 */
export function canSettleOption(
  optionKey: string,
  meta: any,
  currentOvers: number,
  inningsStatus: string,
  matchType: string
): boolean {
  try {
    // Validate inputs
    if (!optionKey || typeof currentOvers !== 'number' || currentOvers < 0) {
      return false;
    }

    const status = String(inningsStatus || '').toUpperCase();

    // FIRST_OVER_TOTAL - Settle after Over 1 is complete
    if (optionKey === 'FIRST_OVER_TOTAL' || optionKey.includes('FIRST_OVER_TOTAL')) {
      const canSettle = currentOvers >= 1.0;
      return canSettle;
    }

    // FIRST_INNINGS_TOTAL - Settle after 1st innings ends
    if (optionKey === 'FIRST_INNINGS_TOTAL') {
      const statusCheck = status.includes('INNINGS BREAK') || 
                         status.includes('2ND INNINGS') ||
                         status.includes('FINISHED');
      
      const type = (matchType || 'T20').toUpperCase();
      let maxOvers = 20; // Default T20
      if (type.includes('ODI')) maxOvers = 50;
      else if (type.includes('T10')) maxOvers = 10;
      
      const oversCheck = currentOvers >= maxOvers;
      
      const canSettle = statusCheck || oversCheck;
      
      return canSettle;
    }

    // MULTI_OVER_TOTAL - Settle after end over is complete
    if (optionKey.includes('MULTI_OVER_TOTAL')) {
      const endOver = Number(meta?.end || 15);
      
      if (!meta?.end) {
      }
      
      const canSettle = currentOvers >= endOver;
      return canSettle;
    }

    // OVER_TOTAL (specific over) - Settle after that over is complete
    if (optionKey.includes('OVER_TOTAL') && !optionKey.includes('FIRST') && !optionKey.includes('MULTI')) {
      const overNumber = Number(meta?.over || 1);
      // ✅ CRITICAL FIX: Check >= overNumber (not overNumber-1)
      // Over must be complete before settlement. OverRunsTracker will have data only when over is complete.
      const canSettle = currentOvers >= overNumber;
      return canSettle;
    }

    return false;

  } catch (error: any) {
    return false;
  }
}


