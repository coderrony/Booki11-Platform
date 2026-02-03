export interface CricketFixture {
  id: number;
  league_id: number;
  season_id: number;
  stage_id?: number;
  round?: string;
  localteam_id: number;
  visitorteam_id: number;
  starting_at: string;
  type: string;
  live: boolean;
  status: string;
  note?: string;
  venue_id?: number;
  toss_won_team_id?: number;
  winner_team_id?: number;
  total_overs_played?: number;
  elected?: string;
  localteam?: CricketTeam;
  visitorteam?: CricketTeam;
  league?: CricketLeague;
  season?: CricketSeason;
  scoreboards?: CricketScoreboard[];
  venue?: CricketVenue;
}

export interface CricketTeam {
  id: number;
  name: string;
  code?: string;
  image_path?: string;
  country_id?: number;
}

export interface CricketLeague {
  id: number;
  name: string;
  code?: string;
  image_path?: string;
  country_id?: number;
}

export interface CricketSeason {
  id: number;
  name: string;
  code?: string;
}

export interface CricketScoreboard {
  team_id: number;
  type: string;
  score?: number;
  wickets?: number;
  overs?: number;
}

export interface CricketVenue {
  id: number;
  name: string;
  city?: string;
  image_path?: string;
  capacity?: number;
}

export interface BettingOption {
  id: string;
  title: string;
  description: string;
  betType: 'MATCH_WINNER' | 'OVER_UNDER' | 'TOSS';
  selection?: string;
  targetValue?: number;
  isOver?: boolean;
  category: 'pre-match' | 'live' | 'powerplay' | 'over-specific';
  expiresAt?: string;
  odds?: number;
  minStake?: number;
  maxStake?: number;
}

export interface BettingCategory {
  name: string;
  options: BettingOption[];
  isExpired?: boolean;
}
