import { BettingOption } from './types';
import { generateOptionLabel } from './optionLabels';
import {  shouldRemoveOption, getNextSlidingWindowOvers } from './optionRules';
import { crossed, maxOversForFormat, deriveCurrentOvers } from '../../utils/overs';
import { getOptions, setOptions, deactivateOptions, clearAllOptions } from './bettingOptionsManager';
import { getIO } from '../../realtime/io';
import { generateOptionsForMatch } from './bettingOptionsGenerator';
import { generateStableSecondInningsOptions } from './secondInningsLogic';
import { extractOptionKey } from '../../utils/optionKey';
import { analyzeMatchScenario, logMatchScenario } from './cricketScenarios';
import { cleanupOffersForOption } from '../offers/cleanupService';
import { clearActiveOption as rtClearActiveOption } from '../offers/redisOfferStore';

const breakStartAt = new Map<number, number>();

// Debouncing mechanism to prevent rapid updates
const lastUpdateTime = new Map<number, number>();
const UPDATE_DEBOUNCE_MS = 2000; // 2 seconds minimum between updates (faster for better UX)

// Track last processed innings overs to prevent unnecessary regeneration
const lastProcessedInningsOvers = new Map<number, number>();

function markBreakStart(fixtureId: number) { breakStartAt.set(fixtureId, Date.now()); }
function clearBreakStart(fixtureId: number) { breakStartAt.delete(fixtureId); }

function isSecondInningsStartingSoon(fixtureId: number, thresholdMin = 5): boolean {
  const t = breakStartAt.get(fixtureId);
  if (!t) return false;
  return (Date.now() - t) >= thresholdMin * 60 * 1000;
}

type MatchPhase = 'pre' | 'first' | 'break' | 'second';

function getPhase(status: string, currOvers: number, maxOvers: number): MatchPhase {
  if (status === 'Innings Break') return 'break';
  if (status === '1st Innings') return 'first';
  if (status === '2nd Innings') return 'second';
  if (status === 'NS') return 'pre';
  // status LIVE: infer by overs
  return currOvers >= maxOvers ? 'second' : (currOvers > 0 ? 'first' : 'pre');
}

function optionKey(o: any): string {
  return o?.meta ? `${o.type}-${JSON.stringify(o.meta)}` : o.type;
}

async function cleanupRemovedActiveOptions(
  fixtureId: number,
  previousOptions?: BettingOption[] | null,
  nextOptions?: BettingOption[],
  context?: { effectiveStatus?: string; inningsOvers?: number; previousStatus?: string }
) {
  if (!previousOptions || previousOptions.length === 0) {
    return;
  }

  // ✅ CRITICAL FIX: During Innings Break → 2nd Innings transition, SKIP ALL CLEANUP
  // for 2nd innings options EXCEPT FIRST_OVER_TOTAL
  // This prevents offers created during innings break from being wrongly cancelled
  const isInningsTransition = context?.previousStatus === 'Innings Break' && context?.effectiveStatus === '2nd Innings';
  
  if (isInningsTransition) {
    
    // Only cleanup FIRST_OVER_TOTAL for innings=2
    for (const option of previousOptions) {
      if (!option || option.active === false) continue;
      const innings = option.meta?.innings ? Number(option.meta.innings) : 1;
      const optKey = extractOptionKey(option);
      
      // Only cleanup FIRST_OVER_TOTAL for 2nd innings
      if (option.type === 'FIRST_OVER_TOTAL' && innings === 2) {
        try {
          await rtClearActiveOption(fixtureId, innings, optKey);
          await rtClearActiveOption(fixtureId, innings, 'FIRST_OVER_TOTAL');
          await cleanupOffersForOption(fixtureId, innings, optKey);
        } catch (err) {
        }
      } else if (innings === 2) {
      }
    }
    return; // Skip all other cleanup during innings transition
  }

  const prevActiveMap = new Map<string, { option: BettingOption; innings: number }>();
  for (const option of previousOptions) {
    if (!option || option.active === false) continue;
    const innings = option.meta?.innings ? Number(option.meta.innings) : 1;
    const key = `${extractOptionKey(option)}::${innings}`;
    prevActiveMap.set(key, { option, innings });
  }

  if (prevActiveMap.size === 0) {
    return;
  }

  const nextActiveKeys = new Set<string>();
  if (nextOptions && nextOptions.length > 0) {
    for (const option of nextOptions) {
      if (!option || option.active === false) continue;
      const innings = option.meta?.innings ? Number(option.meta.innings) : 1;
      const key = `${extractOptionKey(option)}::${innings}`;
      nextActiveKeys.add(key);
    }
  }

  const removedEntries = Array.from(prevActiveMap.values()).filter(({ option, innings }) => {
    const compositeKey = `${extractOptionKey(option)}::${innings}`;
    return !nextActiveKeys.has(compositeKey);
  });

  if (removedEntries.length === 0) {
    return;
  }

  // 🔍 DEBUG: Track cleanup operation
  const protectedOptions: any[] = [];
  const cleanedOptions: any[] = [];

  for (const { option, innings } of removedEntries) {
    const optKey = extractOptionKey(option);
    
    // ✅ CRITICAL FIX: During Innings Break, ONLY cleanup 1st innings options
    // This prevents 2nd innings bet offers from being cancelled during the transition
    if (context?.effectiveStatus === 'Innings Break') {
      // Only cleanup innings=1 options, skip ALL innings=2 options
      if (option.meta?.innings === 2) {
        protectedOptions.push({ ...option, optionKey: optKey, protectionReason: 'Innings Break - innings=2 protected' });
        continue;
      }
    }
    
    // ✅ FIX: During early 2nd innings (< 1.0 overs), protect ALL 2nd innings options except FIRST_OVER_TOTAL
    if (context?.effectiveStatus === '2nd Innings' && (context?.inningsOvers ?? 0) < 1.0) {
      // Only allow cleanup of FIRST_OVER_TOTAL
      if (option.type === 'FIRST_OVER_TOTAL' && option.meta?.innings === 2) {
        // Allow cleanup - this is expected
      } else if (option.meta?.innings === 2) {
        // Protect ALL other 2nd innings options
        protectedOptions.push({ ...option, optionKey: optKey, protectionReason: `Early 2nd innings - protected at ${context?.inningsOvers} overs` });
        continue;
      }
    }
    
    // This option will be cleaned up
    cleanedOptions.push({ ...option, optionKey: optKey });
    
    try {
      await rtClearActiveOption(fixtureId, innings, optKey);
      if (option.type === 'FIRST_OVER_TOTAL' && option.meta?.innings === 2) {
        await rtClearActiveOption(fixtureId, innings, 'FIRST_OVER_TOTAL');
      }
    } catch (err) {
    }

    try {
      await cleanupOffersForOption(fixtureId, innings, optKey);
    } catch (err) {
    }
  }
}

export async function initializeOptionsForFixture(fixtureId: number, match: any): Promise<void> {
  try {
    const matchType = match?.type || 'T20';
    const status = match?.status || 'NS';
    const currOvers = deriveCurrentOvers(match);
    const maxOvers = maxOversForFormat(matchType);
    
    // ✅ FIX #1: Check if match is finished - no options should be shown
    const finishedStatuses = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS', 'RESULT', 'Fin.'];
    if (finishedStatuses.includes(status)) {
      await clearAllOptions(fixtureId); // ✅ Clear Redis cache completely
      return;
    }
    
    // Normalize status for providers that keep 'LIVE' across innings
    const effectiveStatus = (status === 'LIVE' && currOvers >= maxOvers) ? '2nd Innings' : status;
    
    // ✅ FIX #1: For 2nd innings or Innings Break - use stable logic to prevent wrong options on refresh
    if (effectiveStatus === '2nd Innings' || effectiveStatus === 'Innings Break') {
      // Analyze match scenario for all-out detection
      const matchScenario = analyzeMatchScenario(
        matchType,
        status,
        currOvers,
        match?.scoreboards || []
      );
      
      // Calculate 2nd innings overs properly
      let secondInningsOvers = 0;
      if (effectiveStatus === '2nd Innings') {
        const sbs = match?.scoreboards || [];
        const validScoreboards = sbs.filter((sb: any) => sb?.overs !== undefined && sb.overs >= 0 && sb.overs < maxOvers);
        if (validScoreboards.length > 0) {
          const battingScoreboard = validScoreboards.reduce((min: any, curr: any) => 
            curr.overs < min.overs ? curr : min
          );
          secondInningsOvers = Number(battingScoreboard.overs);
        } else if (currOvers >= maxOvers) {
          secondInningsOvers = currOvers - maxOvers;
        } else {
          secondInningsOvers = currOvers;
        }
      }
      
      const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
      const options = generateStableSecondInningsOptions(fixtureId, secondInningsOvers, matchType, effectiveMaxOvers);
      
      // ✅ Enhanced logging for 14+ overs debugging
      
      await setOptions(fixtureId, options);
      const io = getIO();
      io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options });
      return;
    }
    
    // For other statuses (NS, 1st Innings, LIVE), use regular generation
    const options = await generateOptionsForMatch(fixtureId, matchType, effectiveStatus);
    await setOptions(fixtureId, options);
    const io = getIO();
    io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options });
  } catch (error) {
    // Silent error handling
  }
}

export async function updateOptionsOnEvents(
  fixtureId: number,
  prevSnapshot: any,
  currentMatch: any,
  events: any[]
): Promise<void> {
  try {
    // Debouncing: Skip if updated too recently (unless significant events)
    const now = Date.now();
    const lastUpdate = lastUpdateTime.get(fixtureId) || 0;
    const hasSignificantEvents = events.some(e => 
      e.type === 'status_changed' || 
      e.type === 'overs_changed' ||
      e.type === 'live_flag_changed' ||
      e.type === 'scoreboard_updated'  // CRITICAL FIX: scoreboard updates (overs) should trigger option removal
    );
    
    if (!hasSignificantEvents && (now - lastUpdate) < UPDATE_DEBOUNCE_MS) {
      return;
    }
    
    const matchType = currentMatch?.type || 'T20';
    const status = currentMatch?.status || 'NS';
    const rawPrevStatus = prevSnapshot?.status || 'NS';
    // ✅ CRITICAL FIX (Bug #3): Normalize previousStatus to handle 'Int.' and 'Interrupted'
    // This ensures innings transition detection works correctly when SportMonks uses 'Int.' for Innings Break
    const prevStatus = (rawPrevStatus === 'Int.' || rawPrevStatus === 'Interrupted') ? 'Innings Break' : rawPrevStatus;
    
    // ✅ FIX #2: Skip updates for finished matches - no options should be shown
    const finishedStatuses = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS', 'RESULT', 'Fin.'];
    if (finishedStatuses.includes(status)) {
      
      // Ensure options and Redis cache are cleared if they still exist
      const currentOptions = await getOptions(fixtureId);
      if (currentOptions && currentOptions.length > 0) {
        await clearAllOptions(fixtureId); // ✅ Clear Redis cache completely
      }
      return;
    }
    
    const prevOvers = typeof prevSnapshot?.totalOversPlayed === 'number' ? prevSnapshot.totalOversPlayed : deriveCurrentOvers(prevSnapshot);
    const rawCurrOvers = deriveCurrentOvers(currentMatch);
    const currOvers = Number(rawCurrOvers || 0);
    const maxOvers = maxOversForFormat(matchType);
    const tossCompleted = events.some(e => (typeof e === 'object' && e.type === 'toss_set') || (typeof e === 'string' && e === 'TOSS_COMPLETED'));
    const matchStartingSoon = isMatchStartingSoon(currentMatch);
    const matchStartingIn3Minutes = isMatchStartingIn3Minutes(currentMatch);

    // CRITICAL: Analyze match scenario for all-out, reduced overs, etc.
    const matchScenario = analyzeMatchScenario(
      matchType,
      status,
      currOvers,
      currentMatch?.scoreboards || []
    );
    logMatchScenario(fixtureId, matchScenario);

    // Normalize status for providers that keep 'LIVE' across innings
    // ✅ FIX: Treat 'Int.' and 'Interrupted' as 'Innings Break'
    let effectiveStatus = status;
    if (status === 'LIVE' && currOvers >= maxOvers) {
      effectiveStatus = '2nd Innings';
    } else if (status === 'Int.' || status === 'Interrupted') {
      effectiveStatus = 'Innings Break';
    }

    const preStartRemoval = (effectiveStatus === 'NS') ? matchStartingSoon : (effectiveStatus === 'Innings Break') ? isSecondInningsStartingSoon(fixtureId) : false;

    let currentOptions = await getOptions(fixtureId);

    // If provider keeps status as LIVE across innings, detect 2nd innings start by overs crossing maxOvers
    const secondInningsJustStarted = (status === 'LIVE' && typeof prevOvers === 'number' && prevOvers < maxOvers && currOvers >= maxOvers);

    if (secondInningsJustStarted) {
      // Use dedicated 2nd innings logic for stability
      try {
        const secondInningsOvers = currOvers - maxOvers;
        const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
        const stableOptions = generateStableSecondInningsOptions(fixtureId, secondInningsOvers, matchType, effectiveMaxOvers);
        await setOptions(fixtureId, stableOptions);
        
        // Initialize tracking for 2nd innings
        lastProcessedInningsOvers.set(fixtureId, secondInningsOvers);
        
        const io = getIO();
        io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options: stableOptions });
      } catch (e) {
      }
      return;
    }

    if (prevStatus !== effectiveStatus && (effectiveStatus === '2nd Innings' || effectiveStatus === 'Innings Break')) {
      
      if (effectiveStatus === 'Innings Break') {
        markBreakStart(fixtureId);
      }
      if (effectiveStatus === '2nd Innings') {
        clearBreakStart(fixtureId);
      }

      let stableOptions: BettingOption[];
      
      // ✅ FIX: Calculate secondInningsOvers at the start for use in cleanup context
      let secondInningsOvers = 0;
      
      if (effectiveStatus === '2nd Innings') {
        // ✅ FIX: Calculate 2nd innings overs correctly from scoreboard
        const sbs = currentMatch?.scoreboards || [];
        
        // Use match scenario's effectiveMaxOvers for all-out scenarios
        const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
        
        // ✅ CRITICAL FIX: Check if 2nd innings just started (undefined or 0 overs)
        const justStartedScoreboard = sbs.find((sb: any) => sb?.overs === undefined || sb?.overs === 0);
        
        if (justStartedScoreboard) {
          // 2nd innings just started
          secondInningsOvers = 0;
        } else {
          // Find batting scoreboard (minimum overs in 2nd innings, must be < maxOvers)
          const validScoreboards = sbs.filter((sb: any) => sb?.overs !== undefined && sb.overs >= 0 && sb.overs < effectiveMaxOvers);
        if (validScoreboards.length > 0) {
          const battingScoreboard = validScoreboards.reduce((min: any, curr: any) => 
            curr.overs < min.overs ? curr : min
          );
          secondInningsOvers = Number(battingScoreboard.overs);
        } else {
            // ✅ FIX: Default to 0 when no valid 2nd innings scoreboard found
            secondInningsOvers = 0;
          }
        }
        
        stableOptions = generateStableSecondInningsOptions(fixtureId, secondInningsOvers, matchType, effectiveMaxOvers);
        
        // Initialize tracking for 2nd innings
        lastProcessedInningsOvers.set(fixtureId, secondInningsOvers);
        
      } else if (effectiveStatus === 'Innings Break') {
        // ✅ Use stable 2nd innings logic for Innings Break
        // This shows Over 1 - Runs during innings break (currentOvers=0)
        const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
        stableOptions = generateStableSecondInningsOptions(fixtureId, 0, matchType, effectiveMaxOvers);
        
        // Initialize tracking for innings break (0 overs)
        lastProcessedInningsOvers.set(fixtureId, 0);
        
      } else {
        // Fallback for any other status change
        stableOptions = await generateOptionsForMatch(fixtureId, matchType, effectiveStatus);
      }

      // ✅ FIX: Pass context including previousStatus to cleanupRemovedActiveOptions
      // This allows detecting Innings Break → 2nd Innings transition and protecting offers
      const cleanupContext = { 
        effectiveStatus, 
        inningsOvers: effectiveStatus === '2nd Innings' ? secondInningsOvers : 0,
        previousStatus: prevStatus  // ← CRITICAL: Pass previous status to detect innings transition
      };
      await cleanupRemovedActiveOptions(fixtureId, currentOptions, stableOptions, cleanupContext);
      await setOptions(fixtureId, stableOptions);
      currentOptions = stableOptions;
      try {
        const io = getIO();
        io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options: stableOptions });
      } catch (ioError) {
      }
      return;
    }

    let inningsOvers = currOvers;
    if (effectiveStatus === '1st Innings' || (effectiveStatus === 'LIVE' && currOvers < maxOvers)) {
      // For 1st innings (or LIVE status during 1st innings), find the batting team scoreboard (the one with overs data)
      const sbs = currentMatch?.scoreboards || [];
      const battingScoreboard = sbs.find((sb: any) => sb.overs !== undefined && sb.overs > 0);
      if (battingScoreboard && battingScoreboard.overs !== undefined) {
        inningsOvers = Number(battingScoreboard.overs);
      } else {
        inningsOvers = currOvers;
      }
    } else if (effectiveStatus === '2nd Innings' || (effectiveStatus === 'LIVE' && currOvers >= maxOvers)) {
      // For 2nd innings, detect the batting team by overs-in-progress (home or away)
      const sbs = currentMatch?.scoreboards || [];
      
      // ✅ CRITICAL FIX: Find the 2nd innings batting team's scoreboard
      // Case 1: Scoreboard with overs < maxOvers (2nd innings in progress)
      // Case 2: Scoreboard with overs = undefined/0 (2nd innings JUST started)
      // Case 3: Scoreboard where overs !== maxOvers (didn't complete full innings)
      
      // First, check if there's a scoreboard with undefined or 0 overs (2nd innings just started)
      const justStartedScoreboard = sbs.find((sb: any) => sb?.overs === undefined || sb?.overs === 0);
      
      if (justStartedScoreboard) {
        // 2nd innings just started - use 0 overs
        inningsOvers = 0;
      } else {
        // Find scoreboard with minimum overs < maxOvers (2nd innings in progress)
      const validScoreboards = sbs.filter((sb: any) => sb?.overs !== undefined && sb.overs >= 0 && sb.overs < maxOvers);
      const battingScoreboard = validScoreboards.length > 0 
        ? validScoreboards.reduce((min: any, curr: any) => curr.overs < min.overs ? curr : min)
        : null;
      
      if (battingScoreboard && battingScoreboard.overs !== undefined) {
        inningsOvers = Number(battingScoreboard.overs);
      } else {
          // ✅ FIX: When 2nd innings just started and no valid scoreboard found, use 0
          // Don't use currOvers which might be 1st innings total
          inningsOvers = 0;
        }
      }
    } else if (effectiveStatus === 'Innings Break') {
      inningsOvers = 0;
    }


    if (!currentOptions || currentOptions.length === 0) {
      await initializeOptionsForFixture(fixtureId, currentMatch);
      return;
    }

    // Ensure required options exist/active for Innings Break and 2nd Innings even without status transition
    if (effectiveStatus === 'Innings Break') {
      // ✅ Use stable 2nd innings logic during Innings Break
      // This shows Over 1 - Runs during innings break (currentOvers=0)
      try {
        const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
        const stableOptions = generateStableSecondInningsOptions(fixtureId, 0, matchType, effectiveMaxOvers);
        
        // Initialize/update tracking for innings break
        lastProcessedInningsOvers.set(fixtureId, 0);
        
        // ✅ FIX: Pass context to protect 2nd innings options during Innings Break
        await cleanupRemovedActiveOptions(fixtureId, currentOptions, stableOptions, { effectiveStatus, inningsOvers: 0 });
        await setOptions(fixtureId, stableOptions);
        currentOptions = stableOptions;
        
      } catch (mergeErr) {
      }
    } else if (effectiveStatus === '2nd Innings') {
      try {
        const requiredBase = await generateOptionsForMatch(fixtureId, matchType, effectiveStatus);
        const byKey = new Map<string, any>();
        const getKey = (o: any) => (o?.meta ? `${o.type}-${JSON.stringify(o.meta)}` : o.type);
        
        // First, add all existing options to preserve their state
        for (const o of currentOptions) {
          byKey.set(getKey(o), o);
        }
        
        // Then, merge with required options
        for (const o of requiredBase) {
          const k = getKey(o);
          const existing = byKey.get(k);
          if (!existing) {
            // Add new option that doesn't exist
            byKey.set(k, o);
          } else if (existing.active === false || existing.expiresAt) {
            // CRITICAL FIX: Do NOT reactivate expired/deactivated options
            // Keep the existing deactivated state in the map
            byKey.set(k, existing); // Keep the deactivated version
          } else {
            // Only force active if it was previously active and not expired
            byKey.set(k, { ...existing, active: true, expiresAt: null });
          }
        }
        
        // If already in 2nd innings, ensure no lingering FIRST_OVER_TOTAL remains
        for (const [k, v] of Array.from(byKey.entries())) {
          if (v?.type === 'FIRST_OVER_TOTAL') {
            byKey.delete(k);
          }
        }
        
        const merged = Array.from(byKey.values());
        await setOptions(fixtureId, merged);
        currentOptions = merged;
      } catch (mergeErr) {
      }
    }

    // Additional safeguard: Remove Over 1 options during live match activity
    // ✅ REQUIREMENT: For 2nd innings, remove FIRST_OVER_TOTAL immediately at 0.0 overs
    if ((effectiveStatus === 'LIVE' || effectiveStatus === '1st Innings' || effectiveStatus === '2nd Innings') && currentOptions.length > 0) {
      const over1Options = currentOptions.filter(opt => 
        (opt.type === 'FIRST_OVER_TOTAL' && opt.active) ||
        (opt.type === 'OVER_TOTAL' && opt.active && opt.meta?.over === 1)
      );
      if (over1Options.length > 0) {
        const keysToRemove = over1Options.map(opt => extractOptionKey(opt));
        await deactivateOptions(fixtureId, keysToRemove);
        // CRITICAL FIX: Refresh currentOptions after deactivation
        currentOptions = await getOptions(fixtureId);
      }
    }

    // Remove running over options (over currently being played)
    const runningOverNumber = inningsOvers > 0 ? Math.floor(inningsOvers) + 1 : 0;
    const ballsInRunningOver = inningsOvers > 0 ? Math.round((inningsOvers - Math.floor(inningsOvers)) * 6) : 0;
    const isOverRunning = ballsInRunningOver > 0 && ballsInRunningOver < 6;
    
    
    if (isOverRunning) {
      const runningOverOptions = currentOptions.filter(opt => 
        opt.type === 'OVER_TOTAL' && 
        opt.active && 
        opt.meta?.over === runningOverNumber
      );
      
      if (runningOverOptions.length > 0) {
        const runningKeysToRemove = runningOverOptions.map(opt => extractOptionKey(opt));
        await deactivateOptions(fixtureId, runningKeysToRemove);
        // CRITICAL FIX: Refresh currentOptions after deactivation
        currentOptions = await getOptions(fixtureId);
      }
    }

    const optionsToDeactivate: string[] = [];
    const newOptions: BettingOption[] = [];
    for (const option of currentOptions) {
      if (option.active) {
        // ✅ CRITICAL FIX: During Innings Break, NEVER remove FIRST_OVER_TOTAL with innings=2
        // This prevents the flickering add/remove loop
        if (effectiveStatus === 'Innings Break' && option.type === 'FIRST_OVER_TOTAL' && option.meta?.innings === 2) {
          continue; // Skip removal check for this option
        }
        
        // ✅ FIX: During Innings Break, protect ALL 2nd innings OVER_TOTAL options from premature removal
        // This prevents the "options flickering" bug where offers are cancelled then options reappear
        if (effectiveStatus === 'Innings Break' && 
            option.meta?.innings === 2 && 
            (option.type === 'OVER_TOTAL' || option.type === 'MULTI_OVER_TOTAL')) {
          continue;
        }
        
        // ✅ CRITICAL FIX: During early 2nd innings (< 1.0 overs), protect Over 2+ and Multi-over options
        // REQUIREMENT: Only Over 1 - Runs should be removed at 2nd innings start (0.0 overs)
        // All other options should remain active with their bet offers
        if (effectiveStatus === '2nd Innings' && inningsOvers < 1.0) {
          // DO NOT protect FIRST_OVER_TOTAL - it should be removed at 2nd innings start
          // This is the correct behavior per requirements
          
          // Protect all OVER_TOTAL options for Over 2 and above
          if (option.type === 'OVER_TOTAL' && option.meta?.innings === 2) {
            const overNum = option.meta?.over || 1;
            if (overNum >= 2) {
              continue;
            }
          }
          // Also protect ALL MULTI_OVER_TOTAL options (like Overs 1-10, 1-12, etc.)
          if (option.type === 'MULTI_OVER_TOTAL' && option.meta?.innings === 2) {
            continue;
          }
        }
        
        let shouldRemove = shouldRemoveOption(option.type, option.meta, matchType, effectiveStatus, inningsOvers, tossCompleted, preStartRemoval, matchStartingIn3Minutes);
        if (shouldRemove) {
          optionsToDeactivate.push(extractOptionKey(option));
        }
      }
    }
    if (optionsToDeactivate.length > 0) {
      await deactivateOptions(fixtureId, optionsToDeactivate);
      // CRITICAL FIX: Refresh currentOptions after deactivation to prevent re-adding deactivated options
      currentOptions = await getOptions(fixtureId);
      try {
        const io = getIO();
        io.to(`match_${fixtureId}`).emit('betting_options_deactivated', { fixtureId, deactivatedOptions: optionsToDeactivate });
      } catch (ioError) {
      }
    }

    // Handle sliding window updates
    if (effectiveStatus === 'LIVE' || effectiveStatus === '1st Innings' || effectiveStatus === '2nd Innings' || effectiveStatus === 'Innings Break') {
      
      // ✅ CRITICAL FIX: Skip sliding window for Innings Break - we use stable 2nd innings logic instead
      if (effectiveStatus === 'Innings Break') {
        lastUpdateTime.set(fixtureId, Date.now());
        return;
      }
      
      if (effectiveStatus === '2nd Innings') {
        // ✅ FIX: Always use stable 2nd innings logic - NEVER use deactivated state
        const lastProcessedOvers = lastProcessedInningsOvers.get(fixtureId) || 0;
        const currentOverFloor = Math.floor(inningsOvers);
        const lastOverFloor = Math.floor(lastProcessedOvers);
        const oversChanged = currentOverFloor !== lastOverFloor;
        
        // Check if current options are valid
        const hasMatchWinner = currentOptions.some(opt => opt.type === 'MATCH_WINNER');
        const overOptions = currentOptions.filter(opt => opt.type === 'OVER_TOTAL' && opt.meta?.over);
        
        // ✅ CRITICAL FIX: Near end of innings (18+ overs), Match Winner alone is valid
        // This prevents unnecessary regeneration when no more over options are available
        const nearEndOfInnings = currentOverFloor >= maxOvers - 2;
        
        // Check if over options are appropriate for current overs
        const hasAppropriateOvers = overOptions.length > 0 && 
                                     overOptions.every(opt => {
                                       const overNum = opt.meta?.over;
                                       return overNum && overNum > currentOverFloor && overNum <= maxOvers;
                                     });
        
        // ✅ FIX: Near end, Match Winner alone is valid; otherwise need over options too
        const hasValidOptions = nearEndOfInnings 
          ? hasMatchWinner  // Near end: Match Winner is enough
          : (hasMatchWinner && hasAppropriateOvers && currentOptions.length >= 2);  // Normal: need over options
        
        // Update if: over changed OR options are stale/invalid
        if (oversChanged || !hasValidOptions) {
          const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
        const stableOptions = generateStableSecondInningsOptions(fixtureId, inningsOvers, matchType, effectiveMaxOvers);
        // ✅ FIX: Pass context to protect Over 2 during early 2nd innings
        await cleanupRemovedActiveOptions(fixtureId, currentOptions, stableOptions, { effectiveStatus: '2nd Innings', inningsOvers });
        await setOptions(fixtureId, stableOptions);
        currentOptions = stableOptions;
          
          // Store the processed overs
          lastProcessedInningsOvers.set(fixtureId, inningsOvers);
          
          try {
            const io = getIO();
            io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options: stableOptions });
          } catch (ioError) {
          }
        }
      } else {
        // Use regular sliding window for other statuses
        const slidingWindowOvers = getNextSlidingWindowOvers(inningsOvers, matchType, currentOptions.filter(opt => opt.active !== false));
        const swFiltered = slidingWindowOvers.filter(({ over }) => {
          const shouldRemove = shouldRemoveOption('OVER_TOTAL', { over }, matchType, effectiveStatus, inningsOvers, tossCompleted, preStartRemoval, matchStartingIn3Minutes);
          return !shouldRemove;
        });
        
        // ✅ CRITICAL FIX: Determine if we're in 2nd innings for sliding window options
        const is2ndInningsContext = effectiveStatus === '2nd Innings' || 
                                     effectiveStatus === 'Innings Break' ||
                                     effectiveStatus === 'Int.' ||
                                     effectiveStatus === 'Interrupted' ||
                                     currOvers >= maxOvers;
        
        for (const { over } of swFiltered) {
          // ✅ Add innings: 2 meta if we're in 2nd innings context
          const meta = is2ndInningsContext ? { over, innings: 2 as const } : { over };
          
          const newOption: BettingOption = { 
            type: 'OVER_TOTAL', 
            description: generateOptionLabel('OVER_TOTAL', meta, matchType), 
            active: true, 
            expiresAt: null, 
            meta 
          };
          
          newOptions.push(newOption);
          
          if (is2ndInningsContext) {
          }
        }
        if (newOptions.length > 0) {
          const updatedOptions = [...currentOptions, ...newOptions];
          await setOptions(fixtureId, updatedOptions);
          try {
            const io = getIO();
            io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options: updatedOptions });
          } catch (ioError) {
            // Silent error handling
          }
        }
      }
    }
    
    // Update the last update time
    lastUpdateTime.set(fixtureId, Date.now());
    
  } catch (error) {
    // Silent error handling
  }
}

// REMOVED: Using extractOptionKey from utils/optionKey.ts instead for consistency
// This ensures keys are generated the same way everywhere (with sorted meta keys)

function isMatchStartingSoon(match: any): boolean {
  if (!match?.starting_at && !match?.startingAt) return false;
  const startRaw = match.starting_at || match.startingAt;
  const startTime = new Date(startRaw);
  const now = new Date();
  const timeDiff = startTime.getTime() - now.getTime();
  const fiveMinutes = 5 * 60 * 1000;
  return timeDiff <= fiveMinutes && timeDiff > 0;
}

function isMatchStartingIn3Minutes(match: any): boolean {
  if (!match?.starting_at && !match?.startingAt) return false;
  const startRaw = match.starting_at || match.startingAt;
  const startTime = new Date(startRaw);
  const now = new Date();
  const timeDiff = startTime.getTime() - now.getTime();
  const threeMinutes = 3 * 60 * 1000;
  return timeDiff <= threeMinutes && timeDiff > 0;
}

export async function handleMatchStatusChange(
  fixtureId: number,
  oldStatus: string,
  newStatus: string,
  match: any
): Promise<void> {
  try {
    if (oldStatus === 'NS' && (newStatus === 'LIVE' || newStatus === '1st Innings')) {
      await initializeOptionsForFixture(fixtureId, match);
    }
    
    // ✅ FIX #2: Handle match end - deactivate all options immediately
    const finishedStatuses = ['FT', 'FINISHED', 'COMPLETED', 'ENDED', 'STUMPS', 'RESULT', 'Fin.'];
    if (finishedStatuses.includes(newStatus)) {
      const currentOptions = await getOptions(fixtureId);
      if (currentOptions && currentOptions.length > 0) {
        const allOptionKeys = currentOptions.map(opt => extractOptionKey(opt));
        
        // First deactivate to trigger cleanup
        await deactivateOptions(fixtureId, allOptionKeys);
        
        // Then clear Redis cache completely
        await clearAllOptions(fixtureId); // ✅ Clear Redis cache completely
        
        const io = getIO();
        io.to(`match_${fixtureId}`).emit('betting_options_deactivated', { 
          fixtureId, 
          deactivatedOptions: allOptionKeys, 
          reason: 'MATCH_FINISHED' 
        });
        
      }
      return;
    }
    
    if (newStatus === 'ABANDONED' || newStatus === 'CANCELLED') {
      const currentOptions = await getOptions(fixtureId);
      const allOptionKeys = currentOptions.map(opt => extractOptionKey(opt));
      
      // First deactivate to trigger cleanup
      await deactivateOptions(fixtureId, allOptionKeys);
      
      // Then clear Redis cache completely
      await clearAllOptions(fixtureId); // ✅ Clear Redis cache completely
      
      const io = getIO();
      io.to(`match_${fixtureId}`).emit('betting_options_deactivated', { 
        fixtureId, 
        deactivatedOptions: allOptionKeys, 
        reason: 'MATCH_ABANDONED' 
      });
      
    }
  } catch (error) {
  }
}


