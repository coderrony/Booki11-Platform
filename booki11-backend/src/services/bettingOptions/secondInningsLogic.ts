import { BettingOption } from './types';
import { generateOptionLabel } from './optionLabels';
import { getMultiOverPresets } from './optionRules';

/**
 * Dedicated 2nd innings logic for better user experience
 * This ensures stable, predictable options without UI jumping
 */

export interface SecondInningsState {
  currentOvers: number;
  status: string;
  matchType: string;
}

/**
 * Get stable options for 2nd innings based on current state
 */
export function getSecondInningsOptions(
  fixtureId: number,
  state: SecondInningsState
): BettingOption[] {
  const { currentOvers, status, matchType } = state;
  const options: BettingOption[] = [];
  
  // Always available options
  options.push(createOption('MATCH_WINNER', matchType));
  
  // Multi-over totals for 2nd innings (including powerplay as MULTI_OVER_TOTAL)
  const presets = getMultiOverPresets(matchType);
  for (const preset of presets) {
    options.push(createOption('MULTI_OVER_TOTAL', matchType, { start: preset.start, end: preset.end }));
  }
  
  // Over-specific options based on current progress
  const overOptions = calculateOverOptions(currentOvers, matchType);
  options.push(...overOptions);
  
  return options;
}

/**
 * Calculate which over options should be available
 * This prevents UI jumping by being predictable
 */
function calculateOverOptions(currentOvers: number, matchType: string, maxOvers?: number): BettingOption[] {
  const options: BettingOption[] = [];
  const effectiveMaxOvers = maxOvers || getMaxOvers(matchType);
  
  // Calculate current over number (0-based to 1-based)
  const currentOverNumber = Math.floor(currentOvers);
  const ballsInCurrentOver = Math.round((currentOvers - currentOverNumber) * 6);
  
  // Determine which overs should be available
  const availableOvers = getAvailableOvers(currentOverNumber, ballsInCurrentOver, effectiveMaxOvers);
  
  
  for (const overNum of availableOvers) {
    options.push(createOption('OVER_TOTAL', matchType, { over: overNum, innings: 2 }));
  }
  
  return options;
}

/**
 * Determine which over numbers should be available for betting
 * IMPROVED: Generate more overs to ensure 2 consecutive options always show
 * Removal logic will filter to keep exactly 2 overs
 */
function getAvailableOvers(currentOverNumber: number, ballsInCurrentOver: number, maxOvers: number): number[] {
  const availableOvers: number[] = [];
  
  // If match just started (0 overs) - 2nd innings beginning
  if (currentOverNumber === 0) {
    // Don't show Over 1 (already removed by main logic)
    // Generate next 4 overs (Over 2, 3, 4, 5) - removal logic will filter to 2
    for (let i = 2; i <= Math.min(5, maxOvers); i++) {
      availableOvers.push(i);
    }
    return availableOvers;
  }
  
  // ✅ CRITICAL FIX: Special handling for last few overs (18+)
  // This prevents empty options when approaching maxOvers
  if (currentOverNumber >= maxOvers - 2) {
    
    // If currently in an over
    if (ballsInCurrentOver > 0 && ballsInCurrentOver < 6) {
      const runningOver = currentOverNumber + 1;
      // Don't show running over, but show remaining overs
      for (let i = runningOver + 1; i <= maxOvers; i++) {
        availableOvers.push(i);
      }
    } else {
      // Over just completed, show remaining overs including next one
      const nextOver = currentOverNumber + 1;
      for (let i = nextOver; i <= maxOvers; i++) {
        availableOvers.push(i);
      }
    }
    return availableOvers;
  }
  
  // If currently in an over
  if (ballsInCurrentOver > 0 && ballsInCurrentOver < 6) {
    const runningOver = currentOverNumber + 1;
    
    // Don't show the currently running over
    // Generate next 4 upcoming overs - removal logic will filter to 2
    for (let i = 1; i <= 4; i++) {
      const nextOver = runningOver + i;
      if (nextOver <= maxOvers) {
        availableOvers.push(nextOver);
      }
    }
  } else {
    // Over completed, generate next 4 overs
    // This ensures at least 2 will remain after removal logic
    const nextOver = currentOverNumber + 1;
    for (let i = 0; i < 4; i++) {
      const targetOver = nextOver + i;
      if (targetOver <= maxOvers) {
        availableOvers.push(targetOver);
      }
    }
  }
  
  return availableOvers;
}

/**
 * Check if options need to be updated based on over progress
 */
export function shouldUpdateSecondInningsOptions(
  currentOvers: number,
  previousOvers: number
): boolean {
  const currentOverNumber = Math.floor(currentOvers);
  const previousOverNumber = Math.floor(previousOvers);
  
  if (currentOverNumber === 0 && currentOvers > 0) {
    return true;
  }
  
  return currentOverNumber !== previousOverNumber;
}

/**
 * Get stable option key for consistent UI
 */
export function getStableOptionKey(option: BettingOption): string {
  if (option.meta) {
    return `${option.type}-${JSON.stringify(option.meta)}`;
  }
  return option.type;
}

function createOption(
  type: BettingOption['type'],
  matchType: string,
  meta?: BettingOption['meta']
): BettingOption {
  // CRITICAL FIX: Add innings: 2 to innings-specific options ONLY
  // MATCH_WINNER is match-wide, not innings-specific - don't add innings meta
  const metaWithInnings = type === 'MATCH_WINNER' 
    ? (meta || undefined) // Keep MATCH_WINNER without innings meta
    : (meta ? { ...meta, innings: 2 as const } : { innings: 2 as const });
  
  return {
    type,
    description: generateOptionLabel(type, metaWithInnings, matchType),
    active: true,
    expiresAt: null,
    meta: metaWithInnings
  };
}

function getMaxOvers(matchType: string): number {
  const format = (matchType || '').toLowerCase();
  if (format.includes('odi')) return 50;
  if (format.includes('t10')) return 10;
  return 20; // T20 default
}

/**
 * Generate consistent options list to prevent UI jumping
 * IMPORTANT: This applies removal logic like 1st innings
 */
export function generateStableSecondInningsOptions(
  fixtureId: number,
  currentOvers: number,
  matchType: string,
  effectiveMaxOvers?: number
): BettingOption[] {
  // Always return options in the same order for UI stability
  const allOptions: BettingOption[] = [];
  
  // Use effectiveMaxOvers if provided (for all-out scenarios), otherwise use standard max
  const maxOvers = effectiveMaxOvers || getMaxOvers(matchType);
  
  
  // 1. Match Winner (always first - never removed)
  allOptions.push(createOption('MATCH_WINNER', matchType));
  
  // 2. First Over Total for 2nd innings (check if should be removed)
  // ✅ FIX: Show during innings break (currentOvers=0), remove when 2nd innings starts
  const firstOverOption = createOption('FIRST_OVER_TOTAL', matchType, { innings: 2 });
  if (!shouldRemoveFirstOver(currentOvers, matchType)) {
    allOptions.push(firstOverOption);
  } else {
  }
  
  // 3. Multi-over totals (including powerplay, check removal for each)
  const presets = getMultiOverPresets(matchType);
  presets.sort((a, b) => a.end - b.end); // Consistent sorting
  for (const preset of presets) {
    // ✅ FIX: Skip multi-over options that exceed effectiveMaxOvers
    if (preset.end > maxOvers) {
      continue;
    }
    const multiOverOption = createOption('MULTI_OVER_TOTAL', matchType, { start: preset.start, end: preset.end, innings: 2 });
    if (!shouldRemoveMultiOver(preset.end, currentOvers, matchType)) {
      allOptions.push(multiOverOption);
    }
  }
  
  // 4. Individual over options (apply removal logic)
  const overOptions = calculateOverOptions(currentOvers, matchType, maxOvers);
  // Filter out overs that should be removed
  let activeOverOptions = overOptions.filter(opt => {
    const overNum = opt.meta?.over || 1;
    return !shouldRemoveIndividualOver(overNum, currentOvers);
  });
  
  activeOverOptions.sort((a, b) => (a.meta?.over || 0) - (b.meta?.over || 0));

  // Enforce cap: show only 2 over options for better UX (all formats)
  const maxOverOptions = 2;
  if (activeOverOptions.length > maxOverOptions) {
    activeOverOptions = activeOverOptions.slice(0, maxOverOptions);
  }
  allOptions.push(...activeOverOptions);
  
  
  return allOptions;
}

/**
 * Check if first over should be removed for 2nd innings
 * ✅ FIXED: Show FIRST_OVER_TOTAL during innings break, remove when 2nd innings starts
 * This allows users to bet on Over 1 during innings break
 */
function shouldRemoveFirstOver(currentOvers: number, matchType: string): boolean {
  // ✅ FIX: Keep FIRST_OVER_TOTAL during innings break (0 overs)
  // Remove ONLY when 2nd innings actually starts (0.1+ overs)
  // This gives users time to bet during innings break
  if (currentOvers === 0) {
    return false; // Keep during innings break
  }
  // Remove when 2nd innings starts (any ball bowled)
  return currentOvers >= 0.1;
}

/**
 * Check if multi-over total should be removed
 * Following user requirements for ODI specific timing
 * FIXED: Don't remove multi-over options too early in 2nd innings
 */
function shouldRemoveMultiOver(endOver: number, currentOvers: number, matchType: string): boolean {
  if (currentOvers < 1.0) {
    return false;
  }
  
  const triggerPoint = (endOver - 2) + 0.5;
  return currentOvers >= triggerPoint;
}

/**
 * Get additional stable over options for 2nd innings
 * This ensures similar options to 1st innings for better user experience
 */
function getAdditionalStableOvers(currentOvers: number, matchType: string): number[] {
  const maxOvers = getMaxOvers(matchType);
  const additionalOvers: number[] = [];
  
  // Add more over options for 2nd innings to match 1st innings experience
  const currentOverNumber = Math.floor(currentOvers);
  
  // Always show next 5-6 overs for better betting options
  for (let i = 1; i <= 6; i++) {
    const overNum = currentOverNumber + i + 1; // +1 because we start from next over
    if (overNum <= maxOvers && overNum <= currentOverNumber + 6) {
      additionalOvers.push(overNum);
    }
  }
  
  return additionalOvers;
}

/**
 * Check if individual over should be removed
 * Modified for 2nd innings: Remove at 0.5-0.6 overs instead of 0.3
 * FIXED: Don't remove individual over options too early in 2nd innings
 */
function shouldRemoveIndividualOver(overNum: number, currentOvers: number): boolean {
  if (overNum === 1) {
    // Over 1 always removed in 2nd innings (already handled by main logic)
    return true;
  }
  
  // For 2nd innings: Be more conservative, don't remove until at least 1 full over is completed
  if (currentOvers < 1.0) {
    return false; // Keep all individual over options during first over
  }
  
  // For 2nd innings: Remove when (overNum - 2).5 reached (0.5-0.6 overs = 3-4 balls)
  const triggerPoint = (overNum - 2) + 0.5;
  return currentOvers >= triggerPoint;
}
