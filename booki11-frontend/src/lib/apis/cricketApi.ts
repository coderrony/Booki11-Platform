import { apiRequest } from "./index";

export const cricketApi = {
  getFixtures: (params?: {
    leagues?: string;
    date?: string;
    status?: string;
    include?: string;
  }): Promise<{ success: boolean; data: any }> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]: [string, any]) => {
        if (value) queryParams.append(key, value);
      });
    }
    const queryString = queryParams.toString();
    return apiRequest(`/api/v1/cricket/fixtures${queryString ? `?${queryString}` : ''}`);
  },

  getFixtureById: (id: number, include?: string): Promise<{ success: boolean; data: any }> => {
    const params = include ? `?include=${include}` : '';
    return apiRequest(`/api/v1/cricket/fixtures/${id}${params}`);
  },

  getLivescores: (params?: { include?: string; status?: string }): Promise<{ success: boolean; data: any }> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]: [string, any]) => {
        if (value) queryParams.append(key, value);
      });
    }
    const queryString = queryParams.toString();
    return apiRequest(`/api/v1/cricket/livescores${queryString ? `?${queryString}` : ''}`);
  },

  getLocalFixtures: (params?: { status?: string; limit?: number; offset?: number }): Promise<{ success: boolean; data: any }> => {
    const queryParams = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([key, value]: [string, any]) => {
        if (value !== undefined) queryParams.append(key, value.toString());
      });
    }
    const queryString = queryParams.toString();
    return apiRequest(`/api/v1/cricket/fixtures/local${queryString ? `?${queryString}` : ''}`);
  },

  getFixtureOptions: (id: number): Promise<{ success: boolean; options: any[] }> => {
    return apiRequest(`/api/v1/cricket/fixtures/${id}/options`);
  },
};
