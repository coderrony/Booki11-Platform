import { CricketDataProvider, CricketMatch, CricketDataProviderConfig } from '../interfaces/cricketDataProvider';
import SportmonksProvider from './providers/sportmonksProvider';

class CricketDataService {
  private provider: CricketDataProvider;

  constructor(config: CricketDataProviderConfig) {
    this.provider = this.createProvider(config);
  }

  private createProvider(config: CricketDataProviderConfig): CricketDataProvider {
    return new SportmonksProvider(config);
  }

  async getFixtures(params?: {
    leagues?: string;
    date?: string;
    status?: string;
    include?: string;
  }): Promise<CricketMatch[]> {
    return this.provider.getFixtures(params);
  }

  async getFixtureById(id: string | number, include?: string): Promise<CricketMatch | null> {
    return this.provider.getFixtureById(id, include);
  }

  async getLivescores(params?: {
    include?: string;
    status?: string;
  }): Promise<CricketMatch[]> {
    return this.provider.getLivescores(params);
  }

  async syncMatchesToDatabase(matches: CricketMatch[]): Promise<void> {
    return this.provider.syncMatchesToDatabase(matches);
  }

}

const config: CricketDataProviderConfig = {
  apiUrl: process.env.SPORTMONKS_API_URL || 'https://cricket.sportmonks.com/api/v2.0',
  apiToken: process.env.SPORTMONKS_API_TOKEN || '',
  cacheTtl: parseInt(process.env.SPORTMONKS_CACHE_TTL || '300'),
  provider: 'sportmonks',
};

export default new CricketDataService(config);
