import cricketDataService from './cricketDataService';
import redis from '../config/redis';
import { getIO } from '../realtime/io';
import { detectDeltaAndStore } from '../realtime/matchDelta';
import { detectMatchEvents } from './liveMatchEventDetector';
import { deactivateOptions } from './bettingOptions/bettingOptionsManager';

interface MatchMonitorState {
  fixtureId: number;
  currentStatus: string;
  isLive: boolean;
  lastUpdate: Date;
  checkInterval: number; // seconds
}

class MatchStatusMonitor {
  private monitoredMatches: Map<number, MatchMonitorState> = new Map();
  private redis = redis;

  async monitorPreMatch(fixtureId: number): Promise<void> {
    const state: MatchMonitorState = {
      fixtureId,
      currentStatus: 'NS',
      isLive: false,
      lastUpdate: new Date(),
      checkInterval: 30 // Check every 30 seconds before match starts
    };

    this.monitoredMatches.set(fixtureId, state);
    
    
    this.startMonitoringLoop(fixtureId);
  }

  async monitorLiveMatch(fixtureId: number): Promise<void> {
    const existingState = this.monitoredMatches.get(fixtureId);
    
    const state: MatchMonitorState = {
      fixtureId,
      currentStatus: existingState?.currentStatus || 'LIVE',
      isLive: true,
      lastUpdate: new Date(),
      checkInterval: 10 // Check every 10 seconds during live match
    };

    this.monitoredMatches.set(fixtureId, state);
    
    
    this.startMonitoringLoop(fixtureId);
  }

  private async startMonitoringLoop(fixtureId: number): Promise<void> {
    const checkStatus = async () => {
      const state = this.monitoredMatches.get(fixtureId);
      if (!state) return;

      try {
        const latestData = await cricketDataService.getFixtureById(fixtureId);
        if (!latestData) {
          return;
        }

        const statusChanged = latestData.status !== state.currentStatus;
        const liveStatusChanged = latestData.live !== state.isLive;

        if (statusChanged || liveStatusChanged) {
          await this.handleStatusChange(fixtureId, latestData.status, latestData);
          
          state.currentStatus = latestData.status;
          state.isLive = latestData.live;
        }

        state.lastUpdate = new Date();

        await this.redis.setex(
          `monitor_state:${fixtureId}`,
          60 * 60, // 1 hour
          JSON.stringify(state)
        );

        const events = await detectDeltaAndStore(fixtureId, latestData);
        if (events.length > 0) {
          const io = getIO();
          io.to(`match_${fixtureId}`).emit('match_update', {
            fixtureId,
            events,
            matchData: latestData
          });
        }

        const previousData = await this.redis.get(`match_data:${fixtureId}`);
        const prev = previousData ? JSON.parse(previousData) : null;
        const matchEvents = detectMatchEvents(prev, latestData);
        
        if (matchEvents.length > 0) {
          
          const optionsToDeactivate: string[] = [];
          if (matchEvents.includes('FIRST_BALL_BOWLED')) {
            optionsToDeactivate.push('FIRST_OVER_TOTAL');
          }
          
          if (optionsToDeactivate.length > 0) {
            await deactivateOptions(fixtureId, optionsToDeactivate);
          }
        }

        await this.redis.setex(
          `match_data:${fixtureId}`,
          60 * 60,
          JSON.stringify(latestData)
        );

        if (this.monitoredMatches.has(fixtureId)) {
          setTimeout(checkStatus, state.checkInterval * 1000);
        }

      } catch (error) {
        
        const retryDelay = Math.min(state.checkInterval * 2, 60) * 1000;
        setTimeout(checkStatus, retryDelay);
      }
    };

    checkStatus();
  }

  async handleStatusChange(fixtureId: number, newStatus: string, matchData: any): Promise<void> {
    const io = getIO();
    
    io.emit('match_status_changed', {
      fixtureId,
      newStatus,
      isLive: matchData.live,
      timestamp: new Date().toISOString()
    });

    switch (newStatus) {
      case 'LIVE':
      case '1st Innings':
      case '2nd Innings':
        if (!this.monitoredMatches.get(fixtureId)?.isLive) {
          await this.monitorLiveMatch(fixtureId);
          
          io.emit('match_went_live', {
            fixtureId,
            matchData
          });
        }
        break;

      case 'FT':
      case 'Finished':
        this.stopMonitoring(fixtureId);
        
        io.emit('match_finished', {
          fixtureId,
          finalData: matchData
        });
        break;

      case 'Cancelled':
      case 'Postponed':
        this.stopMonitoring(fixtureId);
        
        io.emit('match_cancelled', {
          fixtureId,
          reason: newStatus,
          matchData
        });
        break;
    }

    await this.redis.lpush(
      `status_history:${fixtureId}`,
      JSON.stringify({
        status: newStatus,
        timestamp: new Date().toISOString(),
        isLive: matchData.live
      })
    );

    await this.redis.ltrim(`status_history:${fixtureId}`, 0, 49);
  }

  stopMonitoring(fixtureId: number): void {
    this.monitoredMatches.delete(fixtureId);
  }

  getMonitoredMatches(): MatchMonitorState[] {
    return Array.from(this.monitoredMatches.values());
  }

  async getMonitoringState(fixtureId: number): Promise<MatchMonitorState | null> {
    const memoryState = this.monitoredMatches.get(fixtureId);
    if (memoryState) return memoryState;

    try {
      const cached = await this.redis.get(`monitor_state:${fixtureId}`);
      if (cached) {
        const state = JSON.parse(cached) as MatchMonitorState;
        return state;
      }
    } catch (error) {
    }

    return null;
  }
}

export const matchStatusMonitor = new MatchStatusMonitor();
export default matchStatusMonitor;
