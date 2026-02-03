/**
 * Standardized optionKey generation utility
 * Ensures consistent key format across backend and frontend
 */

export function generateOptionKey(type: string, meta?: Record<string, any>): string {
  if (!meta || Object.keys(meta).length === 0) {
    return type;
  }

  // Sort keys alphabetically for consistent JSON serialization
  const sortedMeta: Record<string, any> = {};
  Object.keys(meta)
    .sort()
    .forEach(key => {
      sortedMeta[key] = meta[key];
    });

  return `${type}-${JSON.stringify(sortedMeta)}`;
}

/**
 * Parse optionKey from a betting option title and type
 * This is used to convert display titles back to their standardized keys
 */
export function parseOptionKeyFromTitle(title: string, betType: string): string {
  // Match Winner - simple case
  if (betType === 'MATCH_WINNER') {
    return 'MATCH_WINNER';
  }

  // Over X - Runs format
  const overMatch = title.match(/Over (\d+)/);
  if (overMatch) {
    const overNumber = parseInt(overMatch[1], 10);
    return generateOptionKey('OVER_TOTAL', { over: overNumber });
  }

  // Powerplay format
  if (title.includes('Powerplay')) {
    return 'POWERPLAY_TOTAL';
  }

  // First Innings Total
  if (title.includes('1st Innings') && title.includes('Total')) {
    return 'FIRST_INNINGS_TOTAL';
  }

  // Multi-over format: "Overs X–Y – Total Runs"
  const multiOverMatch = title.match(/Overs (\d+)–(\d+)/);
  if (multiOverMatch) {
    const start = parseInt(multiOverMatch[1], 10);
    const end = parseInt(multiOverMatch[2], 10);
    return generateOptionKey('MULTI_OVER_TOTAL', { end, start }); // Alphabetical order: end, start
  }

  // Fallback
  return betType || 'UNKNOWN';
}

/**
 * Extract optionKey from a betting option object
 */
export function extractOptionKey(option: {
  type: string;
  description?: string;
  meta?: Record<string, any>;
}): string {
  let type = option.type;
  let meta = option.meta;

  // Map FIRST_OVER_TOTAL to OVER_TOTAL with over: 1 for consistency
  if (type === 'FIRST_OVER_TOTAL') {
    type = 'OVER_TOTAL';
    meta = { over: 1 };
  }

  // Remove innings from meta as it's tracked separately
  if (meta) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { innings, ...coreMeta } = meta as any;
    meta = coreMeta;
  }

  return generateOptionKey(type, meta);
}

