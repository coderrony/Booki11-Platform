import { CronJob } from 'cron';
import cricketDataService from './cricketDataService';
import redis from '../config/redis';
import { getIO } from '../realtime/io';
import { generateOptionsForMatch } from './bettingOptions/bettingOptionsGenerator';
import { setOptions as setBettingOptions } from './bettingOptions/bettingOptionsManager';

interface ScheduledMatch {
  fixtureId: number;
  startTime: Date;
  status: 'scheduled' | 'monitoring' | 'live' | 'completed';
  lastChecked?: Date;
}

class MatchScheduler {
  private scheduledMatches: Map<number, ScheduledMatch> = new Map();
  private monitoringJobs: Map<number, CronJob> = new Map();
  private redis = redis;

  async scheduleMatchTracking(fixtureId: number, startTime: Date): Promise<void> {
    const match: ScheduledMatch = {
      fixtureId,
      startTime,
      status: 'scheduled'
    };

    this.scheduledMatches.set(fixtureId, match);
    
    const monitorStartTime = new Date(startTime.getTime() - 5 * 60 * 1000);
    
    if (monitorStartTime > new Date()) {
      const cronTime = this.dateToCron(monitorStartTime);
      const job = new CronJob(cronTime, () => {
        this.startMatchMonitoring(fixtureId);
      });
      
      this.monitoringJobs.set(fixtureId, job);
      job.start();
      
    } else {
      this.startMatchMonitoring(fixtureId);
    }

    await this.redis.setex(
      `scheduled_match:${fixtureId}`,
      24 * 60 * 60, // 24 hours
      JSON.stringify(match)
    );
  }

  async initializeDailySchedule(): Promise<void> {
    try {
      
      const today = new Date();
      const endDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000);
      
      const upcomingMatches = await cricketDataService.getFixtures({
        status: 'NS',
        include: 'localteam,visitorteam,league'
      });

      let scheduledCount = 0;
      
      for (const match of upcomingMatches) {
        if (match.startingAt) {
          const startTime = new Date(match.startingAt);
          
          if (startTime >= today && startTime <= endDate) {
            await this.scheduleMatchTracking(Number(match.id), startTime);
            
            const options = await generateOptionsForMatch(
              Number(match.id), 
              match.type || '', 
              match.status
            );
            if (options.length > 0) {
              await setBettingOptions(Number(match.id), options);
            }
            
            scheduledCount++;
          }
        }
      }

      
      await this.redis.setex(
        'daily_schedule_initialized',
        24 * 60 * 60,
        JSON.stringify({
          date: today.toISOString(),
          matchesScheduled: scheduledCount,
          lastUpdate: new Date().toISOString()
        })
      );

    } catch (error) {
    }
  }

  private async startMatchMonitoring(fixtureId: number): Promise<void> {
    const match = this.scheduledMatches.get(fixtureId);
    if (!match) return;

    match.status = 'monitoring';
    match.lastChecked = new Date();
    
    const monitorJob = new CronJob('*/10 * * * * *', async () => {
      await this.checkMatchStatus(fixtureId);
    });

    this.monitoringJobs.set(fixtureId, monitorJob);
    monitorJob.start();

    const io = getIO();
    io.emit('match_monitoring_started', { fixtureId });
  }

  private async checkMatchStatus(fixtureId: number): Promise<void> {
    try {
      const match = this.scheduledMatches.get(fixtureId);
      if (!match) return;

      const latestData = await cricketDataService.getFixtureById(fixtureId);
      if (!latestData) return;

      const wasLive = match.status === 'live';
      const isNowLive = latestData.live;

      if (isNowLive && !wasLive) {
        match.status = 'live';
        
        const io = getIO();
        io.emit('match_went_live', {
          fixtureId,
          matchData: latestData
        });
      }

      if (latestData.status === 'FT' || latestData.status === 'Finished') {
        match.status = 'completed';
        this.stopMatchMonitoring(fixtureId);
      }

      match.lastChecked = new Date();

      await this.redis.setex(
        `scheduled_match:${fixtureId}`,
        24 * 60 * 60,
        JSON.stringify(match)
      );

    } catch (error) {
    }
  }

  private stopMatchMonitoring(fixtureId: number): void {
    const job = this.monitoringJobs.get(fixtureId);
    if (job) {
      job.stop();
      this.monitoringJobs.delete(fixtureId);
    }

    const match = this.scheduledMatches.get(fixtureId);
    if (match) {
      match.status = 'completed';
    }

  }

  private dateToCron(date: Date): string {
    return `${date.getSeconds()} ${date.getMinutes()} ${date.getHours()} ${date.getDate()} ${date.getMonth() + 1} *`;
  }

  getScheduledMatches(): ScheduledMatch[] {
    return Array.from(this.scheduledMatches.values());
  }

  async getMatchStatus(fixtureId: number): Promise<ScheduledMatch | null> {
    const memoryMatch = this.scheduledMatches.get(fixtureId);
    if (memoryMatch) return memoryMatch;

    try {
      const cached = await this.redis.get(`scheduled_match:${fixtureId}`);
      if (cached) {
        const match = JSON.parse(cached) as ScheduledMatch;
        this.scheduledMatches.set(fixtureId, match);
        return match;
      }
    } catch (error) {
    }

    return null;
  }
}

export const matchScheduler = new MatchScheduler();
export default matchScheduler;
