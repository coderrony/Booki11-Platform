import { BettingOption } from './types';
import { generateOptionLabel } from './optionLabels';
import { getMultiOverPresets } from './optionRules';

function createOption(
  type: BettingOption['type'],
  matchType: string,
  meta?: BettingOption['meta'],
  overrides?: Partial<BettingOption>
): BettingOption {
  return {
    type,
    description: generateOptionLabel(type, meta || {}, matchType),
    active: true,
    expiresAt: null,
    ...(meta ? { meta } : {}),
    ...(overrides || {})
  };
}

export async function generateOptionsForMatch(
  fixtureId: number,
  matchType: string,
  status: string
): Promise<BettingOption[]> {
  const opts: BettingOption[] = [];
  const format = (matchType || '').toLowerCase();

 

  if (status === 'NS') {
    opts.push(
      createOption('FIRST_OVER_TOTAL', matchType),
      createOption('MATCH_WINNER', matchType),
      createOption('FIRST_INNINGS_TOTAL', matchType)
    );
    // Add 2nd Over option for upcoming matches
    opts.push(createOption('OVER_TOTAL', matchType, { over: 2 }));
    const presets = getMultiOverPresets(matchType);
    for (const p of presets) {
      opts.push(createOption('MULTI_OVER_TOTAL', matchType, { start: p.start, end: p.end }));
    }
  }

  if (status === 'LIVE' || status === '1st Innings' || status === '2nd Innings' || status === 'Innings Break' || status === 'Int.' || status === 'Interrupted') {
    const now = new Date().toISOString();

    opts.push(createOption('MATCH_WINNER', matchType));

    if (status === 'Innings Break' || status === 'Int.' || status === 'Interrupted') {
      // Show 2nd-innings 1st Over during Innings Break or Interrupted matches
      // CRITICAL: Add innings: 2 to meta
      opts.push(createOption('FIRST_OVER_TOTAL', matchType, { innings: 2 }));
    }

    if (status === '1st Innings') {
      opts.push(createOption('FIRST_INNINGS_TOTAL', matchType));
      
      // Add multi-over options (including powerplay) in live 1st innings
      const presets = getMultiOverPresets(matchType);
      for (const p of presets) {
        opts.push(createOption('MULTI_OVER_TOTAL', matchType, { start: p.start, end: p.end }));
      }
    } else if (status === '2nd Innings') {
      // CRITICAL FIX: Add innings: 2 to all 2nd innings options
      const presets = getMultiOverPresets(matchType);
      for (const p of presets) {
        opts.push(createOption('MULTI_OVER_TOTAL', matchType, { start: p.start, end: p.end, innings: 2 }));
      }
    } else if (status === 'Innings Break') {
      // CRITICAL FIX: Add innings: 2 for all Innings Break options (preparing for 2nd innings)
      const presets = getMultiOverPresets(matchType);
      for (const p of presets) {
        opts.push(createOption('MULTI_OVER_TOTAL', matchType, { start: p.start, end: p.end, innings: 2 }));
      }
      // ✅ CRITICAL: Add initial over options for 2nd innings
      opts.push(createOption('OVER_TOTAL', matchType, { over: 2, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 3, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 4, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 5, innings: 2 }));
      
    } else if (status === 'Int.' || status === 'Interrupted') {
      // For interrupted matches, treat similar to Innings Break
      // CRITICAL FIX: Add innings: 2 if likely in 2nd innings
      const presets = getMultiOverPresets(matchType);
      for (const p of presets) {
        opts.push(createOption('MULTI_OVER_TOTAL', matchType, { start: p.start, end: p.end, innings: 2 }));
      }
      // Add individual over options for interrupted matches
      opts.push(createOption('OVER_TOTAL', matchType, { over: 2, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 3, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 4, innings: 2 }));
      opts.push(createOption('OVER_TOTAL', matchType, { over: 5, innings: 2 }));
    }
  }

  return opts;
}


