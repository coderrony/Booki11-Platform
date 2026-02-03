/**
 * Generate human-readable labels for betting options
 * Handles multiple formats: with hyphens, underscores, and spaces
 */
export function generateOptionLabel(optionKey: string, matchType?: string): string {
  // Normalize optionKey - handle both "MULTI_OVER_TOTAL" and "MULTI OVER TOTAL"
  const normalizedKey = optionKey.replace(/\s+/g, '_').toUpperCase();
  
  // Match Winner
  if (normalizedKey === 'MATCH_WINNER' || optionKey === 'MATCH_WINNER') {
    return 'Match Winner';
  }

  // First Over Total (with optional innings info)
  if (normalizedKey.includes('FIRST_OVER_TOTAL') || normalizedKey.includes('FIRST OVER TOTAL')) {
    // Check if it includes innings info
    const inningsMatch = optionKey.match(/innings['":\s]*(\d+)/i);
    if (inningsMatch && inningsMatch[1] === '2') {
      return 'Over 1 – Runs (2nd Innings)';
    }
    return 'Over 1 – Runs';
  }

  // First Innings Total
  if (normalizedKey.includes('FIRST_INNINGS_TOTAL') || normalizedKey.includes('FIRST INNINGS TOTAL')) {
    return '1st Innings – Total Runs';
  }

  // Specific Over Total - Multiple format support
  // OVER_TOTAL-{"over":5} or OVER TOTAL {"over":"5"} or {"over":5}
  const overPatterns = [
    /OVER[_\s]TOTAL[_\s-]*\{[^}]*["']?over["']?\s*:\s*["']?(\d+)["']?[^}]*\}/i,
    /\{[^}]*["']?over["']?\s*:\s*["']?(\d+)["']?[^}]*\}/i
  ];
  
  for (const pattern of overPatterns) {
    const overMatch = optionKey.match(pattern);
    if (overMatch) {
      const overNum = overMatch[1];
      const inningsMatch = optionKey.match(/innings['":\s]*(\d+)/i);
      if (inningsMatch && inningsMatch[1] === '2') {
        return `Over ${overNum} – Runs (2nd Innings)`;
      }
      return `Over ${overNum} – Runs`;
    }
  }

  // Multi Over Total - Multiple format support (order-independent)
  // MULTI_OVER_TOTAL-{"start":1,"end":10} or {"end":"12","start":"1"} or MULTI OVER TOTAL {...}
  if (normalizedKey.includes('MULTI_OVER_TOTAL') || normalizedKey.includes('MULTI OVER TOTAL')) {
    // Extract start and end separately (order-independent)
    const startMatch = optionKey.match(/["']?start["']?\s*:\s*["']?(\d+)["']?/i);
    const endMatch = optionKey.match(/["']?end["']?\s*:\s*["']?(\d+)["']?/i);
    
    if (startMatch && endMatch) {
      const start = startMatch[1];
      const end = endMatch[1];
      
      // Check if it's powerplay
      const matchFormat = (matchType || '').toUpperCase();
      const isPowerplay = 
        (matchFormat.includes('ODI') && end === '10') ||
        (matchFormat.includes('T20') && end === '6') ||
        (matchFormat.includes('T10') && end === '3');
      
      // Check innings
      const inningsMatch = optionKey.match(/innings['":\s]*(\d+)/i);
      const inningsLabel = (inningsMatch && inningsMatch[1] === '2') ? ' (2nd Innings)' : '';
      
      if (isPowerplay) {
        return `Overs ${start}–${end} – Total Runs (Powerplay)${inningsLabel}`;
      }
      
      return `Overs ${start}–${end} – Total Runs${inningsLabel}`;
    }
  }

  // Fallback - clean up the key and make it readable
  let cleanKey = optionKey
    .replace(/[{}"']/g, '') // Remove JSON characters
    .replace(/_/g, ' ')
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  // Capitalize words
  cleanKey = cleanKey
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
  
  return cleanKey;
}


