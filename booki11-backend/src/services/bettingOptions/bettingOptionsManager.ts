import redis from '../../config/redis';
import { getIO } from '../../realtime/io';
import { BettingOption } from './types';
import { cleanupOffersForOption } from '../offers/cleanupService';
import { setActiveOption as rtSetActive, clearActiveOption as rtClearActive } from '../offers/redisOfferStore';
import { extractOptionKey } from '../../utils/optionKey';

const key = (fixtureId: number) => `betting:options:${fixtureId}`;

export async function setOptions(fixtureId: number, options: BettingOption[]) {
  await redis.set(key(fixtureId), JSON.stringify(options), 'EX', 60 * 60);
  for (const o of options) {
    if (!o.active) continue;
    const innings = o.meta?.innings ? Number(o.meta.innings) : 1;
    const optionKey = extractOptionKey(o);
    try { await rtSetActive(fixtureId, innings, optionKey); } catch {}
    
    if (o.type === 'FIRST_OVER_TOTAL' && o.meta?.innings === 2) {
      const baseKey = 'FIRST_OVER_TOTAL';
      try { await rtSetActive(fixtureId, innings, baseKey); } catch {}
    }
  }
  try {
    const io = getIO();
    io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options });
  } catch (error) {
  }
}

export async function getOptions(fixtureId: number): Promise<BettingOption[]> {
  const raw = await redis.get(key(fixtureId));
  return raw ? JSON.parse(raw) : [];
}

export async function deactivateOptions(fixtureId: number, optionKeys: string[]) {
  const options = await getOptions(fixtureId);
  const now = new Date().toISOString();

  const updated = options.map(o => optionKeys.includes(extractOptionKey(o)) ? { ...o, active: false, expiresAt: now } : o);
  await setOptions(fixtureId, updated);

  try {
    const io = getIO();
    io.to(`match_${fixtureId}`).emit('betting_options_deactivated', {
      fixtureId,
      deactivatedOptions: optionKeys,
      message: `${optionKeys.join(', ')} betting is now closed`
    });
  } catch (error) {
  }

  for (const key of optionKeys) {
    const matched = options.find(o => extractOptionKey(o) === key);
    const innings = matched?.meta?.innings ? Number(matched.meta.innings) : 1;
    const optionKey = key;
    try { await rtClearActive(fixtureId, innings, optionKey); } catch {}
    
    if (matched?.type === 'FIRST_OVER_TOTAL' && matched?.meta?.innings === 2) {
      const baseKey = 'FIRST_OVER_TOTAL';
      try { await rtClearActive(fixtureId, innings, baseKey); } catch {}
    }
    
    try {
      await cleanupOffersForOption(fixtureId, innings, optionKey);
    } catch (e) {
    }
  }
}

/**
 * ✅ CRITICAL: Clear all options and Redis cache for a fixture
 * Used when match is finished/abandoned to ensure no stale cache
 */
export async function clearAllOptions(fixtureId: number) {
  
  // Get existing options to clear their Redis active state
  const options = await getOptions(fixtureId);
  
  // Clear all active option keys from Redis offer store
  for (const option of options) {
    const innings = option.meta?.innings ? Number(option.meta.innings) : 1;
    const optionKey = extractOptionKey(option);
    
    try {
      await rtClearActive(fixtureId, innings, optionKey);
    } catch (e) {
    }
    
    // Special handling for FIRST_OVER_TOTAL with innings 2
    if (option.type === 'FIRST_OVER_TOTAL' && option.meta?.innings === 2) {
      const baseKey = 'FIRST_OVER_TOTAL';
      try {
        await rtClearActive(fixtureId, innings, baseKey);
      } catch {}
    }
  }
  
  // Delete Redis key completely (more efficient than setting empty array)
  await redis.del(key(fixtureId));
  
  // Broadcast empty options to all connected clients
  try {
    const io = getIO();
    io.to(`match_${fixtureId}`).emit('betting_options_updated', { 
      fixtureId, 
      options: [] 
    });
    io.to(`match_${fixtureId}`).emit('betting_options_cleared', { 
      fixtureId,
      reason: 'MATCH_ENDED'
    });
  } catch (error) {
  }
  
}


