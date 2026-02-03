import { Router, Request, Response } from 'express';
import {  setOptions } from '../services/bettingOptions/bettingOptionsManager';
import { generateStableSecondInningsOptions } from '../services/bettingOptions/secondInningsLogic';
import cricketDataService from '../services/cricketDataService';
import { getIO } from '../realtime/io';

const router = Router();

/**
 * Debug endpoint to regenerate betting options for a fixture
 * Useful for fixing options when they get miscalculated
 */
router.post('/regenerate-options/:fixtureId', async (req: Request, res: Response): Promise<void> => {
  try {
    const fixtureId = parseInt(req.params.fixtureId || '0');
    
    if (isNaN(fixtureId)) {
      res.status(400).json({ success: false, message: 'Invalid fixture ID' });
      return;
    }
    
    // Get fixture details
    const fixture = await cricketDataService.getFixtureById(fixtureId);
    
    if (!fixture) {
      res.status(404).json({ success: false, message: 'Fixture not found' });
      return;
    }
    
    
    let newOptions: any[] = [];
    
    if (fixture.status === '2nd Innings' || (fixture.status === 'LIVE' && fixture.totalOversPlayed && fixture.totalOversPlayed >= 20)) {
      // For 2nd innings, calculate current overs properly
      const maxOvers = fixture.type === 'ODI' ? 50 : (fixture.type === 'T10' ? 10 : 20);
      
      // Find the currently batting scoreboard (should have lower overs)
      const battingScoreboard = fixture.scoreboards?.find((sb: any) => 
        sb?.overs !== undefined && sb.overs >= 0 && sb.overs < maxOvers
      );
      
      let currentOvers = 0;
      if (battingScoreboard) {
        currentOvers = Number(battingScoreboard.overs);
      } else if (fixture.totalOversPlayed && fixture.totalOversPlayed >= maxOvers) {
        currentOvers = fixture.totalOversPlayed - maxOvers;
      }
      
      newOptions = generateStableSecondInningsOptions(fixtureId, currentOvers, fixture.type || 'T20');
    } else {
      // For other statuses, use the current options generation logic
      const { generateOptionsForMatch } = require('../services/bettingOptions/bettingOptionsGenerator');
      newOptions = await generateOptionsForMatch(fixtureId, fixture.type || 'T20', fixture.status);
    }
    
    // Set the new options
    await setOptions(fixtureId, newOptions);
    
    // Broadcast the update
    try {
      const io = getIO();
      io.to(`match_${fixtureId}`).emit('betting_options_updated', { fixtureId, options: newOptions });
    } catch (e) {
    }
    
    res.json({
      success: true,
      message: 'Options regenerated successfully',
      data: {
        fixtureId,
        status: fixture.status,
        type: fixture.type,
        totalOversPlayed: fixture.totalOversPlayed,
        optionsCount: newOptions.length,
        activeOptions: newOptions.filter(o => o.active).length,
        options: newOptions.map(o => ({
          type: o.type,
          description: o.description,
          active: o.active,
          meta: o.meta
        }))
      }
    });
    
  } catch (error: any) {
    res.status(500).json({ 
      success: false, 
      message: 'Failed to regenerate options',
      error: error.message 
    });
  }
});

export default router;

