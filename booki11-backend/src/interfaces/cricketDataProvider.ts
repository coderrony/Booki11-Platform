export interface CricketMatch {
  id: string | number;
  leagueId: string | number;
  seasonId: string | number;
  localTeam: CricketTeam;
  visitorTeam: CricketTeam;
  startingAt: Date;
  type: string;
  live: boolean;
  status: string;
  note?: string;
  league: CricketLeague;
  season: CricketSeason;
  scoreboards?: CricketScoreboard[];
  tossWonTeamId?: string | number;
  winnerTeamId?: string | number;
  totalOversPlayed?: number;
  elected?: string;
  venueId?: string | number;
  venue?: { id: number|string; name: string; city?: string; capacity?: number; image_path?: string };
  runs?: Array<{ inning?: number; innings?: number; over: number; runs: number; wickets?: number; team_id?: number }>;
}

export interface CricketTeam {
  id: string | number;
  name: string;
  code: string;
  imagePath?: string;
  countryId?: string | number;
}

export interface CricketLeague {
  id: string | number;
  name: string;
  code: string;
  imagePath?: string;
  countryId?: string | number;
}

export interface CricketSeason {
  id: string | number;
  name: string;
  code: string;
  leagueId: string | number;
}

export interface CricketScoreboard {
  id: string;
  fixtureId: string | number;
  teamId: string | number;
  type: string;
  score?: number;
  wickets?: number;
  overs?: number;
}

export interface CricketDataProvider {
  getFixtures(params?: {
    leagues?: string;
    date?: string;
    status?: string;
    include?: string;
  }): Promise<CricketMatch[]>;

  getFixtureById(id: string | number, include?: string): Promise<CricketMatch | null>;

  getLivescores(params?: {
    include?: string;
    status?: string;
  }): Promise<CricketMatch[]>;

  syncMatchesToDatabase(matches: CricketMatch[]): Promise<void>;
}

export interface CricketDataProviderConfig {
  apiUrl: string;
  apiToken: string;
  cacheTtl: number;
  provider: 'sportmonks';
}
