import axios from 'axios';
import redis from '../../config/redis';
import prisma from '../../config/database';
import { 
  CricketDataProvider, 
  CricketMatch, 
  CricketTeam, 
  CricketLeague, 
  CricketSeason, 
  CricketDataProviderConfig 
} from '../../interfaces/cricketDataProvider';

interface SportmonksResponse<T> {
  data: T;
  meta?: any;
}

export default class SportmonksProvider implements CricketDataProvider {
  private apiUrl: string;
  private apiToken: string;
  private cacheTtl: number;

  constructor(config: CricketDataProviderConfig) {
    this.apiUrl = config.apiUrl;
    this.apiToken = config.apiToken;
    this.cacheTtl = config.cacheTtl;
  }

  private ttlFor(endpoint: string, params: Record<string, any>): number {
    const isLive = endpoint.includes('/livescores');
    const statuses = String(params['filter[status]'] || params.status || '');
    const isUpcoming = endpoint.includes('/fixtures') && statuses.includes('NS');
    const isLiveFixtures = endpoint.includes('/fixtures') && /(LIVE|1st Innings|2nd Innings|Innings Break)/i.test(statuses);
    if (isLive || isLiveFixtures) return parseInt(process.env.SPORTMONKS_CACHE_TTL_LIVE || '15');
    if (isUpcoming) return 1800; // 30 minutes cache for upcoming matches
    return parseInt(process.env.SPORTMONKS_CACHE_TTL || '300');
  }

  private buildCacheKey(endpoint: string, params: Record<string, any>): string {
    const entries = Object.entries(params || {}).filter(([,v]) => v !== undefined && v !== null);
    entries.sort(([a],[b]) => a.localeCompare(b));
    const query = new URLSearchParams(entries as any).toString();
    return `sportmonks:${endpoint}?${query}`;
  }

  private async makeRequest<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    const cacheKey = this.buildCacheKey(endpoint, params);
    const cached = await redis.get(cacheKey);
    if (cached) {
      await redis.incr('sportmonks:cache_hits');
      return JSON.parse(cached);
    }
    try {
      await redis.incr('sportmonks:api_calls');
      
      const response = await axios.get<SportmonksResponse<T>>(`${this.apiUrl}${endpoint}`, {
        params: { api_token: this.apiToken, ...params },
        timeout: 10000,
      });
      const data = response.data.data;
      const ttl = this.ttlFor(endpoint, params);
      await redis.set(cacheKey, JSON.stringify(data), 'EX', ttl);
      return data;
    } catch (error) {
      await redis.incr('sportmonks:api_errors');
      throw new Error('Unable to fetch data from the cricket provider at the moment. Please try again shortly.');
    }
  }


  private transformSportmonksMatch(fixture: any): CricketMatch {
    
    let startingAt: Date;
    if (fixture.starting_at) {
      startingAt = new Date(fixture.starting_at);
      if (isNaN(startingAt.getTime())) {
        startingAt = new Date();
      }
    } else {
      startingAt = new Date();
    }
    
    const isLive = fixture.status === 'LIVE' || 
                   fixture.status === '1st Innings' || 
                   fixture.status === '2nd Innings' || 
                   fixture.status === 'Innings Break' || 
                   fixture.status === 'Lunch' || 
                   fixture.status === 'Tea' || 
                   fixture.status === 'Drinks' ||
                   fixture.status === 'Stumps' ||
                   fixture.status === 'Rain' ||
                   (fixture.live && fixture.status !== 'NS' && fixture.status !== 'FT' && fixture.status !== 'Postp');
    
    return {
      id: fixture.id,
      leagueId: fixture.league_id,
      seasonId: fixture.season_id,
      localTeam: {
        id: fixture.localteam?.id || fixture.localteam_id,
        name: fixture.localteam?.name || 'Unknown Team',
        code: fixture.localteam?.code || 'UNK',
        imagePath: fixture.localteam?.image_path,
        countryId: fixture.localteam?.country_id,
      },
      visitorTeam: {
        id: fixture.visitorteam?.id || fixture.visitorteam_id,
        name: fixture.visitorteam?.name || 'Unknown Team',
        code: fixture.visitorteam?.code || 'UNK',
        imagePath: fixture.visitorteam?.image_path,
        countryId: fixture.visitorteam?.country_id,
      },
      startingAt,
      type: fixture.type,
      live: isLive,
      status: fixture.status,
      note: fixture.note,
      league: {
        id: fixture.league?.id || fixture.league_id,
        name: fixture.league?.name || 'Unknown League',
        code: fixture.league?.code || 'UNK',
        imagePath: fixture.league?.image_path,
        countryId: fixture.league?.country_id,
      },
      season: {
        id: fixture.season?.id || fixture.season_id,
        name: fixture.season?.name || 'Unknown Season',
        code: fixture.season?.code || 'UNK',
        leagueId: fixture.league_id,
      },
      scoreboards: (() => {
        const homeId = fixture.localteam?.id || fixture.localteam_id;
        const awayId = fixture.visitorteam?.id || fixture.visitorteam_id;

        const totals: Record<number, { score?: number; wickets?: number; overs?: number }> = {};
        if (Array.isArray(fixture.scoreboards)) {
          for (const sb of fixture.scoreboards) {
            if (sb.type === 'total') {
              totals[sb.team_id] = {
                score: sb.total,
                wickets: sb.wickets,
                overs: sb.overs,
              };
            }
          }
        }

        if (Array.isArray(fixture.runs)) {
          for (const r of fixture.runs) {
            const prev = totals[r.team_id] || {};
            totals[r.team_id] = {
              score: prev.score ?? r.score,
              wickets: prev.wickets ?? r.wickets,
              overs: prev.overs ?? r.overs,
            };
          }
        }

        const homeTotals = totals[homeId] || {};
        const awayTotals = totals[awayId] || {};

        return [
          {
            id: `${fixture.id}-${homeId}-home`,
            fixtureId: fixture.id,
            teamId: homeId,
            type: 'home',
            score: homeTotals.score,
            wickets: homeTotals.wickets,
            overs: homeTotals.overs,
          },
          {
            id: `${fixture.id}-${awayId}-away`,
            fixtureId: fixture.id,
            teamId: awayId,
            type: 'away',
            score: awayTotals.score,
            wickets: awayTotals.wickets,
            overs: awayTotals.overs,
          },
        ];
      })(),
      tossWonTeamId: fixture.toss_won_team_id,
      winnerTeamId: fixture.winner_team_id,
      totalOversPlayed: fixture.total_overs_played,
      elected: fixture.elected,
      venueId: fixture.venue_id || fixture.venue?.id || null,
      venue: fixture.venue ? {
        id: fixture.venue.id,
        name: fixture.venue.name,
        city: fixture.venue.city,
        capacity: fixture.venue.capacity,
        image_path: fixture.venue.image_path
      } : undefined,
      // CRITICAL: Include runs data for settlement
      runs: (() => {
        // SportMonks returns runs in nested 'data' array
        const runsData = fixture.runs?.data || fixture.runs || [];
        if (!Array.isArray(runsData) || runsData.length === 0) {
          return undefined;
        }
        return runsData.map((r: any) => ({
          inning: r.inning || r.innings,
          innings: r.innings || r.inning,
          over: r.over,
          runs: r.runs || r.score || 0,
          wickets: r.wickets,
          team_id: r.team_id
        }));
      })(),
    };
  }

  async getFixtures(params: { leagues?: string; date?: string; status?: string; include?: string } = {}): Promise<CricketMatch[]> {
    const include = params.include || 'localteam,visitorteam,league,season,scoreboards,venue';
    const today = new Date();
    const end = new Date(today);
    // Get upcoming days from environment variable, default to 2 days
    const upcomingDays = parseInt(process.env.UPCOMING_MATCHES_DAYS || '2');
    end.setDate(today.getDate() + upcomingDays);
    const startStr = today.toISOString().split('T')[0];
    const endStr = end.toISOString().split('T')[0];

    const apiParams: Record<string, any> = {
      include,
      'filter[starts_between]': `${startStr},${endStr}`,
      'filter[status]': params.status || 'NS,LIVE',
    };

    const fixtures = await this.makeRequest<any[]>('/fixtures', apiParams);
    return fixtures.map(f => this.transformSportmonksMatch(f));
  }

  async getFixtureById(id: string | number, include?: string): Promise<CricketMatch | null> {
    const params = {
      include: include || 'localteam,visitorteam,league,season,scoreboards,batting,bowling,venue',
    };
    
    try {
      const fixture = await this.makeRequest<any>(`/fixtures/${id}`, params);
      return fixture ? this.transformSportmonksMatch(fixture) : null;
    } catch (error) {
      return null;
    }
  }

  async getLivescores(params: {
    include?: string;
    status?: string;
  } = {}): Promise<CricketMatch[]> {
    const defaultParams = {
      include: 'localteam,visitorteam,league,season,scoreboards,runs,venue',
      ...params,
    };
    
    const livescores = await this.makeRequest<any[]>('/livescores', defaultParams);
    return livescores.map(fixture => this.transformSportmonksMatch(fixture));
  }

  async syncMatchesToDatabase(matches: CricketMatch[]): Promise<void> {
    for (const match of matches) {
      try {
        await this.syncTeam(match.localTeam);
        await this.syncTeam(match.visitorTeam);
        
        await this.syncLeague(match.league);
        await this.syncSeason(match.season);
        
        
        await this.syncFixture(match);
      } catch (error) {
      }
    }
  }

  private async syncTeam(team: CricketTeam): Promise<void> {
    if (!team || !team.id) return;
    
    await prisma.team.upsert({
      where: { id: Number(team.id) },
      update: {
        name: team.name,
        code: team.code,
        imagePath: team.imagePath || null,
        countryId: team.countryId ? Number(team.countryId) : null,
        updatedAt: new Date(),
      },
      create: {
        id: Number(team.id),
        name: team.name,
        code: team.code,
        imagePath: team.imagePath || null,
        countryId: team.countryId ? Number(team.countryId) : null,
      },
    });
  }

  private async syncLeague(league: CricketLeague): Promise<void> {
    if (!league || !league.id) return;
    
    await prisma.league.upsert({
      where: { id: Number(league.id) },
      update: {
        name: league.name,
        code: league.code,
        imagePath: league.imagePath || null,
        countryId: league.countryId ? Number(league.countryId) : null,
        updatedAt: new Date(),
      },
      create: {
        id: Number(league.id),
        name: league.name,
        code: league.code,
        imagePath: league.imagePath || null,
        countryId: league.countryId ? Number(league.countryId) : null,
      },
    });
  }

  private async syncSeason(season: CricketSeason): Promise<void> {
    if (!season || !season.id) return;
    
    await prisma.season.upsert({
      where: { id: Number(season.id) },
      update: {
        name: season.name,
        code: season.code,
        updatedAt: new Date(),
      },
      create: {
        id: Number(season.id),
        leagueId: Number(season.leagueId),
        name: season.name,
        code: season.code,
      },
    });
  }


  private async syncFixture(match: CricketMatch): Promise<void> {
    await prisma.fixture.upsert({
      where: { id: Number(match.id) },
      update: {
        type: match.type,
        startingAt: match.startingAt,
        status: match.status,
        live: match.live,
        note: match.note || null,
        tossWonTeamId: match.tossWonTeamId ? Number(match.tossWonTeamId) : null,
        winnerTeamId: match.winnerTeamId ? Number(match.winnerTeamId) : null,
        totalOversPlayed: match.totalOversPlayed || null,
        elected: match.elected || null,
        lastUpdated: new Date(),
        updatedAt: new Date(),
      },
      create: {
        id: Number(match.id),
        leagueId: Number(match.leagueId),
        seasonId: Number(match.seasonId),
        stageId: null,
        round: null,
        localteamId: Number(match.localTeam.id),
        visitorteamId: Number(match.visitorTeam.id),
        startingAt: match.startingAt,
        type: match.type,
        live: match.live,
        status: match.status,
        note: match.note || null,
        tossWonTeamId: match.tossWonTeamId ? Number(match.tossWonTeamId) : null,
        winnerTeamId: match.winnerTeamId ? Number(match.winnerTeamId) : null,
        totalOversPlayed: match.totalOversPlayed || null,
        elected: match.elected || null,
        lastUpdated: new Date(),
      },
    });

    if (match.scoreboards && match.scoreboards.length > 0) {
      for (const scoreboard of match.scoreboards) {
        await prisma.scoreboard.upsert({
          where: { id: scoreboard.id },
          update: {
            score: scoreboard.score || null,
            wickets: scoreboard.wickets || null,
            overs: scoreboard.overs || null,
            updatedAt: new Date(),
          },
          create: {
            id: scoreboard.id,
            fixtureId: Number(scoreboard.fixtureId),
            teamId: Number(scoreboard.teamId),
            type: scoreboard.type,
            score: scoreboard.score || null,
            wickets: scoreboard.wickets || null,
            overs: scoreboard.overs || null,
          },
        });
      }
    }
  }
}
