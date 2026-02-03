export function oversToBalls(overs: number | string): number {
  const [oStr, bStr = '0'] = String(overs).split('.');
  const o = parseInt(oStr || '0', 10) || 0;
  const b = parseInt(bStr || '0', 10) || 0;
  return o * 6 + Math.min(b, 5);
}

export function ballsToOvers(balls: number): string {
  const o = Math.floor(balls / 6);
  const b = balls % 6;
  return `${o}.${b}`;
}

export function crossed(prev: number | null | undefined, curr: number | null | undefined, target: string): boolean {
  const p = oversToBalls(prev ?? 0);
  const c = oversToBalls(curr ?? 0);
  const t = oversToBalls(target);
  return p < t && c >= t;
}

export function maxOversForFormat(type: string): number {
  const t = (type || '').toLowerCase();
  if (t.includes('odi')) return 50;
  if (t.includes('t10')) return 10;
  return 20;
}

export function deriveCurrentOvers(match: any): number {
  const sbs = match?.scoreboards || [];
  if (!Array.isArray(sbs) || sbs.length === 0) {
    return Number(match?.totalOversPlayed || 0) || 0;
  }
  
  const battingScoreboard = sbs.find((sb: any) => sb.score !== undefined && sb.wickets !== undefined);
  if (battingScoreboard && battingScoreboard.overs !== undefined) {
    const overs = Number(battingScoreboard.overs);
    if (!Number.isNaN(overs) && overs > 0) {
      return overs - 0.5; // Approximate current position within the over
    }
  }
  
  const overs = sbs.map((sb: any) => Number(sb?.overs || 0)).filter((v: number) => !Number.isNaN(v));
  if (overs.length > 0) {
    const maxOvers = Math.max(...overs);
    return maxOvers > 0 ? maxOvers - 0.5 : 0;
  }
  
  return Number(match?.totalOversPlayed || 0) || 0;
}

export function getCurrentOver(totalOvers: number | string): number {
  return Math.floor(oversToBalls(totalOvers) / 6) + 1;
}

export function isOverCompleted(totalOvers: number | string): boolean {
  const balls = oversToBalls(totalOvers);
  return balls % 6 === 0 && balls > 0;
}

export function getNextOverNumber(totalOvers: number | string): number {
  const currentOver = getCurrentOver(totalOvers);
  return isOverCompleted(totalOvers) ? currentOver + 1 : currentOver;
}
