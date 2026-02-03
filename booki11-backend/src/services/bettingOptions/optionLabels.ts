import { BettingOptionType } from './types';

export function generateOptionLabel(type: BettingOptionType, meta?: Record<string, any>, matchType?: string): string {

  const format = (matchType || '').toLowerCase();

  
  switch (type) {
    case 'MATCH_WINNER':
      return 'Match Winner';
    case 'FIRST_OVER_TOTAL':
      return 'Over 1 – Runs';
    case 'OVER_TOTAL': {
      const over = meta?.over || 1;
      return `Over ${over} – Runs`;
    }
    case 'FIRST_INNINGS_TOTAL':
      if (format.includes('odi')) return "1st Innings – 50 Overs Total Runs";
      if (format.includes('t10')) return "1st Innings – 10 Overs Total Runs";
      return "1st Innings – 20 Overs Total Runs";
    case 'MULTI_OVER_TOTAL': {
      const start = meta?.start || 1;
      const end = meta?.end || 12;
      return `Overs ${start}–${end} – Total Runs`;
    }
    default:
      return 'Unknown Option';
  }
}
