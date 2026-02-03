export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Custom API Error class
 * Extends Error to include HTTP status, message, and additional data (like redirectTo)
 */
export class ApiError extends Error {
  public redirectTo?: string;
  public data?: any;
  public errors?: string[];
  
  constructor(public status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.data = data;
    this.redirectTo = data?.redirectTo;
    this.errors = data?.errors;
  }
}

/**
 * Get auth token from localStorage
 * Used for Authorization header in cross-origin requests
 */
function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('booki11_token');
}

/**
 * API request handler with dual authentication support
 * 1. Authorization header (for cross-origin requests in development/production)
 * 2. httpOnly cookies (for same-origin or properly configured CORS)
 * Both methods are supported by the backend
 */
export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  
  // Build headers with Authorization if token exists
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  
  // Add Authorization header if we have a token
  const token = getAuthToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    // Log warning in development if no token found for protected endpoints
    if (process.env.NODE_ENV === 'development') {
      const protectedEndpoints = ['/api/v1/offers/create', '/api/v1/auth/profile', '/api/v1/wallet/balance'];
      if (protectedEndpoints.some(ep => endpoint.includes(ep))) {
        console.warn(`[API Request] No auth token found for protected endpoint: ${endpoint}`);
      }
    }
  }
  
  const config: RequestInit = {
    cache: "no-store",
    credentials: 'include', // Also include cookies as fallback
    headers,
    ...options,
  };

  try {
    const response = await fetch(url, config);
    
    // Handle non-JSON responses
    const contentType = response.headers.get('content-type');
    let data: any;
    
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = { message: text || 'An error occurred' };
    }

    if (!response.ok) {
      // Special handling for 401 errors - token might be expired
      if (response.status === 401) {
        // Clear invalid token
        if (typeof window !== 'undefined') {
          localStorage.removeItem('booki11_token');
          localStorage.removeItem('booki11_user');
        }
      }
      
      // Preserve all response data including redirectTo
      throw new ApiError(response.status, data.message || 'An error occurred', data);
    }

    return data;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(500, 'Network error occurred');
  }
}
