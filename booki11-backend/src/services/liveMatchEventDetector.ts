export function detectMatchEvents(prev: any, curr: any): string[] {
  const events: string[] = [];
  
  if (!prev?.tossWonTeamId && curr?.tossWonTeamId) {
    events.push('TOSS_COMPLETED');
  }
  
  const prevOvers = prev?.totalOversPlayed ?? 0;
  const currOvers = curr?.totalOversPlayed ?? 0;
  
  if (prevOvers === 0 && currOvers > 0) {
    events.push('FIRST_BALL_BOWLED');
  }
  
  if (Math.floor(currOvers) > Math.floor(prevOvers)) {
    events.push('OVER_COMPLETED');
  }
  
  return events;
}
