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
 * Extract optionKey from a betting option object
 * Handles special cases like FIRST_OVER_TOTAL mapping to OVER_TOTAL
 */
export function extractOptionKey(option: {
  type: string;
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
    const { innings, ...coreMeta } = meta as any;
    meta = coreMeta;
  }

  return generateOptionKey(type, meta);
}

