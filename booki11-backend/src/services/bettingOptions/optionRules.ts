import { maxOversForFormat } from '../../utils/overs';

export interface PowerplayConfig {
  start: number;
  end: number;
  removalAt: string;
}

export interface SlidingWindowConfig {
  activeAhead: number;
}

export function powerplayRange(type: string): PowerplayConfig {
  const t = (type || '').toLowerCase();
  if (t.includes('odi')) {
    return { start: 1, end: 10, removalAt: '8.5' };
  } else if (t.includes('t10')) {
    return { start: 1, end: 3, removalAt: '0.5' };
  } else {
    return { start: 1, end: 6, removalAt: '4.5' };
  }
}

export function firstInningsTotalRemovalAt(type: string): string {
  const t = (type || '').toLowerCase();
  if (t.includes('odi')) return '46.5';
  if (t.includes('t10')) return '8.5';
  return '18.5';
}

export function slidingWindowConfig(): SlidingWindowConfig {
  return { activeAhead: 2 };
}

export function getMultiOverPresets(type: string): Array<{ start: number; end: number }> {
  const t = (type || '').toLowerCase();
  if (t.includes('odi')) {
    return [
      { start: 1, end: 10 },  // Powerplay equivalent for ODI
      { start: 1, end: 15 },
      { start: 1, end: 20 },
      { start: 1, end: 25 },
      { start: 1, end: 30 },
      { start: 1, end: 35 },
      { start: 1, end: 40 },
      { start: 1, end: 45 }
    ];
  } else if (t.includes('t20')) {
    return [
      { start: 1, end: 6 },   // Powerplay equivalent for T20
      { start: 1, end: 12 },
      { start: 1, end: 15 }
    ];
  } else if (t.includes('t10')) {
    return [
      { start: 1, end: 3 }    // Powerplay equivalent for T10
    ];
  }
  return [];
}

export function getOverRemovalTrigger(overNumber: number): string {
  if (overNumber <= 1) return 'TOSS_OR_15MIN_BEFORE';
  return `${overNumber - 1}.3`;
}

export function shouldRemoveOption(
  optionType: string,
  meta: any,
  matchType: string,
  status: string,
  inningsOvers: number,
  tossCompleted: boolean,
  matchStartingSoon: boolean,
  matchStartingIn3Minutes?: boolean
): boolean {
  switch (optionType) {
    case 'FIRST_OVER_TOTAL': {
      if (!meta?.innings || meta?.innings === 1) {
        // For 1st innings FIRST_OVER_TOTAL, remove immediately when match goes live or any innings activity starts
        if (status === 'LIVE' || status === '1st Innings') {
          return true;
        }
        // FIXED: Remove 3 minutes before match starts or when any innings activity starts (not on toss)
        return (matchStartingIn3Minutes || false) || inningsOvers >= 0.1;
      }
      // For 2nd innings FIRST_OVER_TOTAL (Over 1 - Runs for 2nd innings)
      if (meta?.innings === 2) {
        // During Innings Break: Keep active until 2nd innings is about to start (3-5 minutes)
        if (status === 'Innings Break') {
          return matchStartingSoon === true;
        }
        // During 2nd Innings: Remove immediately when 2nd innings starts (at 0.0 overs)
        // ✅ REQUIREMENT: Over 1 - Runs should be removed when 2nd innings starts
        // This is correct - we want to remove FIRST_OVER_TOTAL but NOT other options
        if (status === '2nd Innings' || (status === 'LIVE' && inningsOvers > 0)) {
          return true;
        }
      }
      return false;
    }
    case 'FIRST_INNINGS_TOTAL': {
      const removalPoint = firstInningsTotalRemovalAt(matchType);
      return inningsOvers >= parseFloat(removalPoint);
    }
    case 'OVER_TOTAL': {
      const overNum = meta?.over || 1;
      if (overNum === 1) {
        // For Over 1 - Runs, remove immediately when match goes live or any innings activity starts
        if (status === 'LIVE' || status === '1st Innings' || status === '2nd Innings') {
          return true;
        }
        // FIXED: Remove 3 minutes before match starts (not on toss)
        return (matchStartingIn3Minutes || false);
      }
      // UPDATED: Apply 2nd innings logic to 1st innings - Remove at 0.5 overs (3rd ball)
      if (status === '1st Innings') {
        // Use same logic as 2nd innings: Remove when (overNum - 2).5 reached
        const triggerPoint = (overNum - 2) + 0.5; // 3rd ball (0.5 overs = 3/6 balls)
        return inningsOvers >= triggerPoint;
      } else {
        const previousStart = overNum - 2;
        const triggerPoint = previousStart + 0.5;
        return inningsOvers >= triggerPoint;
      }
    }
    case 'MULTI_OVER_TOTAL': {
      const endOver = meta?.end || 12;
      const multiTriggerPoint = parseFloat(`${endOver - 2}.5`);
      const shouldRemove = inningsOvers >= multiTriggerPoint;
      return shouldRemove;
    }
    default:
      return false;
  }
}

export function getNextSlidingWindowOvers(
  currentOvers: number,
  matchType: string,
  activeOptions: Array<{ type: string; meta?: any; active?: boolean }>
): Array<{ over: number }> {
  const maxOvers = maxOversForFormat(matchType);
  const config = slidingWindowConfig();

  const currentOverNumber = Math.floor(Math.max(0, currentOvers));
  const hasFirstOverTotalActive = Array.isArray(activeOptions)
    ? activeOptions.some(opt => opt.type === 'FIRST_OVER_TOTAL' && opt.active !== false)
    : false;

  let startingOver: number;
  if (currentOvers === 0) {
    startingOver = 2;
  } else {
    const runningOverNumber = currentOverNumber + 1;
    startingOver = runningOverNumber + 1;
  }

  const activeExistingOvers = activeOptions
    .filter(opt => opt.type === 'OVER_TOTAL' && opt.active !== false)
    .map(opt => opt.meta?.over || 0);

  // Calculate running over to exclude it
  const runningOverNumber = currentOvers > 0 ? Math.floor(currentOvers) + 1 : 0;
  const ballsInRunningOver = currentOvers > 0 ? Math.round((currentOvers - Math.floor(currentOvers)) * 6) : 0;
  const isOverRunning = ballsInRunningOver > 0 && ballsInRunningOver < 6;
  
  const newOvers: Array<{ over: number }> = [];
  for (let i = 0; i < config.activeAhead; i++) {
    const targetOver = startingOver + i;
    // SAFEGUARD: Never add Over 1 in sliding window for live matches
    if (targetOver === 1) {
      continue;
    }
    // SAFEGUARD: Never add running over in sliding window
    if (isOverRunning && targetOver === runningOverNumber) {
      continue;
    }
    if (targetOver <= maxOvers && !activeExistingOvers.includes(targetOver)) {
      newOvers.push({ over: targetOver });
    }
  }
  return newOvers;
}


