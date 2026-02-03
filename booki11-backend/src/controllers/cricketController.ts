import { Request, Response } from 'express';
import cricketDataService from '../services/cricketDataService';
import { toUserMessage } from '../utils/error';
import { getOptions } from '../services/bettingOptions/bettingOptionsManager';
import * as optionEngine from '../services/bettingOptions/optionEngine';

export const getFixtures = async (req: Request, res: Response): Promise<void> => {
  try {
    const { leagues, date, status, include } = req.query;
    
    const fixtures = await cricketDataService.getFixtures({
      leagues: leagues as string,
      date: date as string,
      status: status as string,
      include: include as string,
    });


    res.json({
      success: true,
      data: fixtures,
      count: fixtures.length,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to fetch fixtures at the moment. Please try again shortly.'),
    });
  }
};

export const getFixtureById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { include } = req.query;
    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Fixture ID is required',
      });
      return;
    }

    const fixtureId = parseInt(id!);
    
    const livescores = await cricketDataService.getLivescores({
      include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
    });
    
    let apiFixture: any = livescores.find(match => Number(match.id) === fixtureId);
    
    if (!apiFixture) {
      const fetchedFixture = await cricketDataService.getFixtureById(fixtureId, include as string);
      apiFixture = fetchedFixture || undefined;
    }
    
    if (!apiFixture) {
      res.status(404).json({
        success: false,
        message: 'Fixture not found',
      });
      return;
    }

    const f = apiFixture;
    res.json({
      success: true,
      data: {
        id: f.id,
        leagueId: f.leagueId,
        seasonId: f.seasonId,
        stageId: null,
        round: null,
        localteamId: f.localTeam?.id,
        visitorteamId: f.visitorTeam?.id,
        starting_at: f.startingAt ? f.startingAt.toISOString() : null,
        type: f.type,
        live: f.live,
        status: f.status,
        note: f.note,
        venueId: f.venueId,
        tossWonTeamId: f.tossWonTeamId,
        winnerTeamId: f.winnerTeamId,
        totalOversPlayed: f.totalOversPlayed,
        elected: f.elected,
        localteam: f.localTeam,
        visitorteam: f.visitorTeam,
        league: f.league,
        season: f.season,
        scoreboards: f.scoreboards,
        venue: f.venue,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to fetch fixture details at the moment. Please try again shortly.'),
    });
  }
};

export const getLivescores = async (req: Request, res: Response): Promise<void> => {
  try {
    const { include, status } = req.query;
    
    const livescores = await cricketDataService.getLivescores({
      include: include as string,
      status: status as string,
    });

    res.json({
      success: true,
      data: livescores,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to fetch live scores at the moment. Please try again shortly.'),
    });
  }
};

export const getLocalFixtures = async (req: Request, res: Response): Promise<void> => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const today = new Date();
    const end = new Date(today);
    // Get upcoming days from environment variable, default to 2 days
    const upcomingDays = parseInt(process.env.UPCOMING_MATCHES_DAYS || '2');
    end.setDate(today.getDate() + upcomingDays);

    const [livescores, liveFixturesFallback, upcomingFixtures] = await Promise.all([
      cricketDataService.getLivescores({
        include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
      }),
      cricketDataService.getFixtures({
        status: 'LIVE,1st Innings,2nd Innings,Innings Break',
        include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
      }),
      cricketDataService.getFixtures({
        status: 'NS',
        include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
      })
    ]);

    const allMatches = [...livescores, ...liveFixturesFallback, ...upcomingFixtures];
    const uniqueMatches = allMatches.filter((match, index, self) => 
      index === self.findIndex(m => m.id === match.id)
    );

    const filtered = uniqueMatches.filter((m) => {
      const isLive = m.live === true;
      if (isLive) return true;
      
      const t = m.startingAt ? new Date(m.startingAt) : null;
      const inWindow = !!(t && t >= today && t <= end);
      return inWindow;
    });

    filtered.sort((a, b) => {
      if (a.live && !b.live) return -1;
      if (!a.live && b.live) return 1;
      const ta = a.startingAt ? new Date(a.startingAt).getTime() : Infinity;
      const tb = b.startingAt ? new Date(b.startingAt).getTime() : Infinity;
      return ta - tb;
    });

    const start = parseInt(offset as string);
    const endIndex = start + parseInt(limit as string);
    const page = filtered.slice(start, endIndex);

    const serialized = page.map((f) => ({
      id: f.id,
      leagueId: f.leagueId,
      seasonId: f.seasonId,
      stageId: null,
      round: null,
      localteamId: f.localTeam?.id,
      visitorteamId: f.visitorTeam?.id,
      starting_at: f.startingAt ? f.startingAt.toISOString() : null,
      type: f.type,
      live: f.live,
      status: f.status,
      note: f.note,
      venueId: f.venueId,
      tossWonTeamId: f.tossWonTeamId,
      winnerTeamId: f.winnerTeamId,
      totalOversPlayed: f.totalOversPlayed,
      elected: f.elected,
      localteam: f.localTeam,
      visitorteam: f.visitorTeam,
      league: f.league,
      season: f.season,
      scoreboards: f.scoreboards,
      venue: f.venue,
    }));

    res.json({
      success: true,
      data: serialized,
      pagination: { total: filtered.length, limit: parseInt(limit as string), offset: parseInt(offset as string) },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to retrieve fixtures right now. Please try again shortly.'),
    });
  }
};

export const getFixtureOptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const fixtureId = parseInt(id!);

    if (isNaN(fixtureId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid fixture ID provided.',
        code: 'INVALID_FIXTURE_ID'
      });
      return;
    }

    // ✅ CRITICAL: Get current fixture state FIRST before fetching options
    // This ensures we validate options against current match status
    const fixture = await cricketDataService.getFixtureById(fixtureId);

    let options = await getOptions(fixtureId);
    
    if (!options || options.length === 0) {
      
      if (fixture) {
        await optionEngine.initializeOptionsForFixture(fixtureId, fixture);
        options = await getOptions(fixtureId);
      }
    }
    
    // ✅ IMMEDIATE VALIDATION: Force sync with current match state before returning
    // This prevents showing stale options from Redis cache
    if (fixture && options && options.length > 0) {
      try {
        // Get livescores for most up-to-date data
        const livescores = await cricketDataService.getLivescores({
          include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
        });
        const liveFixture = livescores.find((m: any) => m.id === fixtureId) || fixture;
        
        // Force update options based on current match state
        await optionEngine.updateOptionsOnEvents(fixtureId, liveFixture, fixture, []);
        
        // Re-fetch updated options
        options = await getOptions(fixtureId);
      } catch (syncError) {
      }
    }

    // EMERGENCY FIX: Check for 2nd innings with insufficient options
    if (options && fixture) {
      try {
        if (fixture && (fixture.status === '2nd Innings' || (fixture.status === 'LIVE' && fixture.live)) && fixture.live) {
          const activeOptions = options.filter(opt => opt.active);
          
          // ✅ PRODUCTION FIX: Smart threshold based on match progress
          const { deriveCurrentOvers, maxOversForFormat } = require('../utils/overs');
          const maxOvers = maxOversForFormat(fixture.type || 'T20');
          const currOvers = deriveCurrentOvers(fixture);
          
          // Calculate current overs for 2nd innings
          let currentOvers = 0;
          if (fixture.status === '2nd Innings' || (fixture.status === 'LIVE' && currOvers >= maxOvers)) {
            const sbs = fixture.scoreboards || [];
            const validScoreboards = sbs.filter((sb: any) => sb?.overs !== undefined && sb.overs >= 0 && sb.overs < maxOvers);
            
            if (validScoreboards.length > 0) {
              const battingScoreboard = validScoreboards.reduce((min: any, curr: any) => 
                curr.overs < min.overs ? curr : min
              );
              currentOvers = Number(battingScoreboard.overs);
            } else if (currOvers >= maxOvers) {
              currentOvers = currOvers - maxOvers;
            } else {
              currentOvers = currOvers;
            }
          }
          
          const currentOverFloor = Math.floor(currentOvers);
          const nearEndOfInnings = currentOverFloor >= maxOvers - 2;
          
          // ✅ PRODUCTION-READY: Smart threshold based on match progress
          // Near end of innings (18+ overs): 1-3 options is normal (Match Winner + maybe 1-2 overs)
          // Early innings (0-17 overs): Should have 4+ options (Match Winner + MULTI_OVER + over options)
          const minExpectedOptions = nearEndOfInnings ? 1 : 4;
          const needsRegeneration = activeOptions.length < minExpectedOptions;
          
          if (needsRegeneration) {
            
            const { generateStableSecondInningsOptions } = require('../services/bettingOptions/secondInningsLogic');
            const { setOptions } = require('../services/bettingOptions/bettingOptionsManager');
            const { analyzeMatchScenario } = require('../services/bettingOptions/cricketScenarios');
            
            // Analyze match scenario for all-out detection
            const matchScenario = analyzeMatchScenario(
              fixture.type || 'T20',
              fixture.status,
              currOvers,
              fixture.scoreboards || []
            );
            const effectiveMaxOvers = matchScenario?.effectiveMaxOvers || maxOvers;
            
            // Generate stable options with proper overs
            const stableOptions = generateStableSecondInningsOptions(fixtureId, currentOvers, fixture.type || 'T20', effectiveMaxOvers);
            await setOptions(fixtureId, stableOptions);
            
            
            // Get updated options
            options = await getOptions(fixtureId);
          } else {
            // ✅ Normal behavior - no regeneration needed
          }
        }
      } catch (cleanupError) {
      }
    }

    res.json({
      success: true,
      options: options || []
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to fetch betting options at the moment. Please try again shortly.'),
    });
  }
};

export const refreshBettingOptions = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const fixtureId = parseInt(id!);
    
    if (isNaN(fixtureId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid fixture ID provided.',
        code: 'INVALID_FIXTURE_ID'
      });
      return;
    }

    // Get current match data
    const livescores = await cricketDataService.getLivescores({
      include: 'localteam,visitorteam,league,season,scoreboards,venue,runs',
    });
    
    const currentMatch = livescores.find((match: any) => match.id === fixtureId);
    
    if (!currentMatch) {
      res.status(404).json({
        success: false,
        message: 'Match not found',
      });
      return;
    }

    // Trigger options update
    await optionEngine.updateOptionsOnEvents(fixtureId, currentMatch, currentMatch, []);
    
    const options = await getOptions(fixtureId);
    
    res.json({
      success: true,
      message: 'Options refreshed successfully',
      options: options || [],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: toUserMessage(error, 'Unable to refresh betting options at the moment. Please try again shortly.'),
    });
  }
};
