import axios from 'axios';
import prisma from '../config/database';

const SPORTMONKS_API_URL = process.env.SPORTMONKS_API_URL || 'https://cricket.sportmonks.com/api/v2.0';
const SPORTMONKS_API_TOKEN = process.env.SPORTMONKS_API_TOKEN;
const CACHE_TTL = parseInt(process.env.SPORTMONKS_CACHE_TTL || '300');

interface SportmonksResponse<T> {
  data: T;
  meta?: any;
}

class SportmonksService {
  private async makeRequest<T>(endpoint: string, params: Record<string, any> = {}): Promise<T> {
    const cacheKey = `${endpoint}?${new URLSearchParams(params).toString()}`;
    
    const cached = await this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    try {
      const response = await axios.get<SportmonksResponse<T>>(`${SPORTMONKS_API_URL}${endpoint}`, {
        params: {
          api_token: SPORTMONKS_API_TOKEN,
          ...params,
        },
        timeout: 10000,
      });

      const data = response.data.data;
      
      await this.saveToCache(cacheKey, data);
      
      return data;
    } catch (error) {
      throw new Error('Failed to fetch data from Sportmonks API');
    }
  }

  private async getFromCache(key: string): Promise<any | null> {
    try {
      const cached = await prisma.apiCache.findUnique({
        where: { endpoint: key },
      });

      if (cached && cached.expiresAt > new Date()) {
        return JSON.parse(cached.data);
      }

      if (cached) {
        await prisma.apiCache.delete({
          where: { id: cached.id },
        });
      }

      return null;
    } catch (error) {
      return null;
    }
  }

  private async saveToCache(key: string, data: any): Promise<void> {
    try {
      const expiresAt = new Date();
      expiresAt.setSeconds(expiresAt.getSeconds() + CACHE_TTL);

      await prisma.apiCache.upsert({
        where: { endpoint: key },
        update: {
          data: JSON.stringify(data),
          expiresAt,
          updatedAt: new Date(),
        },
        create: {
          endpoint: key,
          data: JSON.stringify(data),
          expiresAt,
        },
      });
    } catch (error) {
    }
  }

  async getFixtures(params: {
    leagues?: string;
    date?: string;
    status?: string;
    include?: string;
  } = {}): Promise<any[]> {
    const defaultParams = {
      include: 'localteam,visitorteam,league,season,scoreboards',
      ...params,
    };
    
    return this.makeRequest('/fixtures', defaultParams);
  }

  async getFixtureById(id: number, include?: string): Promise<any> {
    const params = {
      include: include || 'localteam,visitorteam,league,season,scoreboards,batting,bowling',
    };
    
    return this.makeRequest(`/fixtures/${id}`, params);
  }

  async getLivescores(params: {
    include?: string;
    status?: string;
  } = {}): Promise<any[]> {
    const defaultParams = {
      include: 'localteam,visitorteam,league,season,scoreboards,runs',
      ...params,
    };
    
    return this.makeRequest('/livescores', defaultParams);
  }

  async syncFixturesToDatabase(fixtures: any[]): Promise<void> {
    for (const fixture of fixtures) {
      try {
        await this.syncTeam(fixture.localteam);
        await this.syncTeam(fixture.visitorteam);
        
        await this.syncLeague(fixture.league);
        if (fixture.season) {
          await this.syncSeason(fixture.season, fixture.league.id);
        }
        
        await this.syncFixture(fixture);
      } catch (error) {
      }
    }
  }

  private async syncTeam(team: any): Promise<void> {
    if (!team) return;
    
    await prisma.team.upsert({
      where: { id: team.id },
      update: {
        name: team.name,
        code: team.code,
        imagePath: team.image_path,
        countryId: team.country_id,
        updatedAt: new Date(),
      },
      create: {
        id: team.id,
        name: team.name,
        code: team.code,
        imagePath: team.image_path,
        countryId: team.country_id,
      },
    });
  }

  private async syncLeague(league: any): Promise<void> {
    if (!league) return;
    
    await prisma.league.upsert({
      where: { id: league.id },
      update: {
        name: league.name,
        code: league.code,
        imagePath: league.image_path,
        countryId: league.country_id,
        updatedAt: new Date(),
      },
      create: {
        id: league.id,
        name: league.name,
        code: league.code,
        imagePath: league.image_path,
        countryId: league.country_id,
      },
    });
  }

  private async syncSeason(season: any, leagueId: number): Promise<void> {
    if (!season) return;
    
    await prisma.season.upsert({
      where: { id: season.id },
      update: {
        name: season.name,
        code: season.code,
        updatedAt: new Date(),
      },
      create: {
        id: season.id,
        leagueId: leagueId,
        name: season.name,
        code: season.code,
      },
    });
  }

  private async syncFixture(fixture: any): Promise<void> {
    await prisma.fixture.upsert({
      where: { id: fixture.id },
      update: {
        type: fixture.type,
        status: fixture.status,
        live: fixture.live,
        note: fixture.note,
        tossWonTeamId: fixture.toss_won_team_id,
        winnerTeamId: fixture.winner_team_id,
        totalOversPlayed: fixture.total_overs_played,
        elected: fixture.elected,
        lastUpdated: new Date(),
        updatedAt: new Date(),
      },
      create: {
        id: fixture.id,
        leagueId: fixture.league_id,
        seasonId: fixture.season_id,
        stageId: fixture.stage_id,
        round: fixture.round,
        localteamId: fixture.localteam_id,
        visitorteamId: fixture.visitorteam_id,
        startingAt: new Date(fixture.starting_at),
        type: fixture.type,
        live: fixture.live,
        status: fixture.status,
        note: fixture.note,
        venueId: fixture.venue_id,
        tossWonTeamId: fixture.toss_won_team_id,
        winnerTeamId: fixture.winner_team_id,
        totalOversPlayed: fixture.total_overs_played,
        elected: fixture.elected,
        lastUpdated: new Date(),
      },
    });

    if (fixture.scoreboards && fixture.scoreboards.length > 0) {
      for (const scoreboard of fixture.scoreboards) {
        await prisma.scoreboard.upsert({
          where: { 
            id: `${fixture.id}-${scoreboard.team_id}-${scoreboard.type}` 
          },
          update: {
            score: scoreboard.score,
            wickets: scoreboard.wickets,
            overs: scoreboard.overs,
            updatedAt: new Date(),
          },
          create: {
            id: `${fixture.id}-${scoreboard.team_id}-${scoreboard.type}`,
            fixtureId: fixture.id,
            teamId: scoreboard.team_id,
            type: scoreboard.type,
            score: scoreboard.score,
            wickets: scoreboard.wickets,
            overs: scoreboard.overs,
          },
        });
      }
    }
  }
}

export default new SportmonksService();
