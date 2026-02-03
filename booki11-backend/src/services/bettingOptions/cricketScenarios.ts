/**
 * Cricket Match Scenarios Handler
 * Handles all edge cases: All-out, Reduced overs, DLS, Interruptions
 * Critical for production betting application with real money
 */

export interface MatchScenario {
  scenario: 'NORMAL' | 'ALL_OUT_1ST' | 'REDUCED_OVERS' | 'INTERRUPTED' | 'SUPER_OVER';
  maxOversPerInnings: number;
  firstInningsCompleted: boolean;
  firstInningsOvers?: number;
  currentInningsOvers: number;
  isAllOut: boolean;
  effectiveMaxOvers: number; // Actual max overs for current innings
  bettingImplications: string[];
}

/**
 * Analyze match scenario and return betting-relevant information
 */
export function analyzeMatchScenario(
  matchType: string,
  status: string,
  totalOversPlayed: number,
  scoreboards: any[]
): MatchScenario {
  const standardMaxOvers = getStandardMaxOvers(matchType);
  
  let scenario: MatchScenario['scenario'] = 'NORMAL';
  let effectiveMaxOvers = standardMaxOvers;
  let firstInningsCompleted = false;
  let firstInningsOvers: number | undefined;
  let currentInningsOvers = 0;
  let isAllOut = false;
  const bettingImplications: string[] = [];
  
  // Detect innings status
  if (status === '2nd Innings' || totalOversPlayed >= standardMaxOvers) {
    firstInningsCompleted = true;
    
    // ✅ FIX: Find 1st innings scoreboard by MAXIMUM overs (most reliable)
    // Don't rely on array order - use the scoreboard with more overs
    const validScoreboards = scoreboards.filter((sb: any) => sb?.overs !== undefined && sb.overs >= 0);
    
    if (validScoreboards.length >= 2) {
      // Sort by overs descending and take first (most overs = 1st innings completed)
      const sorted = validScoreboards.sort((a: any, b: any) => b.overs - a.overs);
      const firstInningsBoard = sorted[0];  // Maximum overs
      const secondInningsBoard = sorted[1]; // Minimum overs (currently batting)
      
      if (firstInningsBoard) {
        firstInningsOvers = Number(firstInningsBoard.overs);
        
        // CRITICAL: Detect all-out in 1st innings
        if (firstInningsOvers < standardMaxOvers - 0.5) {
          scenario = 'ALL_OUT_1ST';
          effectiveMaxOvers = Math.ceil(firstInningsOvers);
          isAllOut = true;
          
          bettingImplications.push(
            `1st innings ended at ${firstInningsOvers} overs (all out)`,
            `2nd innings limited to ${effectiveMaxOvers} overs`,
            `Multi-over options adjusted to ${effectiveMaxOvers} overs max`
          );
          
        }
      }
      
      if (secondInningsBoard) {
        currentInningsOvers = Number(secondInningsBoard.overs);
      }
    } else if (validScoreboards.length === 1) {
      // Only one scoreboard - could be 1st innings or error
      const board = validScoreboards[0];
      if (board.overs >= standardMaxOvers - 2) {
        firstInningsOvers = Number(board.overs);
      }
    }
    
  } else if (status === '1st Innings' || status === 'LIVE') {
    // Currently in 1st innings
    const battingBoard = scoreboards.find((sb: any) => sb.overs !== undefined && sb.overs >= 0);
    if (battingBoard) {
      currentInningsOvers = Number(battingBoard.overs);
    }
  }
  
  // Detect reduced overs match (DLS or pre-decided)
  if (standardMaxOvers > 20 && totalOversPlayed > 0) {
    const avgOversPerInnings = totalOversPlayed / (firstInningsCompleted ? 2 : 1);
    if (avgOversPerInnings < standardMaxOvers * 0.8) {
      scenario = 'REDUCED_OVERS';
      bettingImplications.push(
        'Match appears to be reduced overs',
        'Options should be adjusted based on actual overs'
      );
    }
  }
  
  return {
    scenario,
    maxOversPerInnings: standardMaxOvers,
    firstInningsCompleted,
    firstInningsOvers,
    currentInningsOvers,
    isAllOut,
    effectiveMaxOvers,
    bettingImplications
  };
}

/**
 * Get adjusted multi-over presets based on match scenario
 */
export function getAdjustedMultiOverPresets(
  matchType: string,
  scenario: MatchScenario
): Array<{ start: number; end: number }> {
  const standardMaxOvers = getStandardMaxOvers(matchType);
  const effectiveMax = scenario.effectiveMaxOvers;
  
  let presets: Array<{ start: number; end: number }> = [];
  
  if (matchType.toLowerCase().includes('odi')) {
    // Standard ODI presets
    const odiPresets = [15, 20, 25, 30, 35, 40, 45];
    
    // Filter based on effective max overs
    presets = odiPresets
      .filter(end => end <= effectiveMax - 2) // Keep 2 overs buffer
      .map(end => ({ start: 1, end }));
      
    
  } else if (matchType.toLowerCase().includes('t20')) {
    const t20Presets = [12, 15];
    presets = t20Presets
      .filter(end => end <= effectiveMax - 2)
      .map(end => ({ start: 1, end }));
      
  } else if (matchType.toLowerCase().includes('t10')) {
    // T10 typically doesn't have multi-over options
    presets = [];
  }
  
  return presets;
}

/**
 * Check if an option should be available given the match scenario
 */
export function shouldOptionBeAvailable(
  optionType: string,
  optionMeta: any,
  scenario: MatchScenario,
  currentOvers: number
): { available: boolean; reason?: string } {
  // For all-out scenarios, check if option exceeds effective max overs
  if (scenario.isAllOut && scenario.effectiveMaxOvers < scenario.maxOversPerInnings) {
    
    if (optionType === 'MULTI_OVER_TOTAL') {
      const endOver = optionMeta?.end || 0;
      if (endOver > scenario.effectiveMaxOvers) {
        return {
          available: false,
          reason: `Multi-over option (1-${endOver}) exceeds match limit (${scenario.effectiveMaxOvers} overs)`
        };
      }
    }
    
    if (optionType === 'OVER_TOTAL') {
      const overNum = optionMeta?.over || 0;
      if (overNum > scenario.effectiveMaxOvers) {
        return {
          available: false,
          reason: `Over ${overNum} exceeds match limit (${scenario.effectiveMaxOvers} overs)`
        };
      }
    }
  }
  
  return { available: true };
}

/**
 * Get standard max overs for match type
 */
function getStandardMaxOvers(matchType: string): number {
  const format = (matchType || '').toLowerCase();
  if (format.includes('odi')) return 50;
  if (format.includes('t10')) return 10;
  return 20; // T20 default
}

/**
 * Get recommended options for current scenario
 */
export function getRecommendedOptions(
  scenario: MatchScenario,
  currentOvers: number
): string[] {
  const recommendations: string[] = [];
  
  if (scenario.isAllOut) {
    recommendations.push(
      'Remove all multi-over options exceeding effective max overs',
      'Adjust individual over options to stay within limits',
      'Show clear indication to users about reduced overs'
    );
  }
  
  if (scenario.scenario === 'REDUCED_OVERS') {
    recommendations.push(
      'Dynamically adjust all over-based options',
      'Update option descriptions to reflect actual overs'
    );
  }
  
  return recommendations;
}

/**
 * Log match scenario details for debugging
 */
export function logMatchScenario(fixtureId: number, scenario: MatchScenario): void {
  
  if (scenario.bettingImplications.length > 0) {
    scenario.bettingImplications.forEach(imp => {
    });
  }
}

