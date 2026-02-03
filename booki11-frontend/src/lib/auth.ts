import { jwtVerify } from 'jose';

/**
 * SECURITY: JWT Secret Configuration
 * 
 * IMPORTANT: This file should ONLY be used in server-side contexts:
 * - middleware.ts (Edge Runtime)
 * - Server Components (pages without use client directive)
 * - API Routes
 * 
 * NEVER import this file in client components as it would expose the JWT secret!
 * 
 * The JWT_SECRET must match the backend secret for token verification.
 * In production, JWT_SECRET environment variable MUST be set.
 */
const JWT_SECRET_STRING = 
  process.env.JWT_SECRET || 
  (process.env.NODE_ENV === 'development' 
    ? 'dev-secret-booki11-cricket-betting-platform-change-in-production-2024' 
    : '');

if (!JWT_SECRET_STRING && process.env.NODE_ENV === 'production') {
  console.error('FATAL: JWT_SECRET is not set in environment variables!');
  throw new Error('JWT_SECRET environment variable is required for production');
}

if (!JWT_SECRET_STRING) {
  console.error('FATAL: JWT_SECRET is not set!');
  throw new Error('JWT_SECRET environment variable is required');
}

const JWT_SECRET = new TextEncoder().encode(JWT_SECRET_STRING);

export async function verifyJwtToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return {
      valid: true,
      payload: payload as {
        id: string;
        email: string;
        emailVerified: boolean;
        isActive: boolean;
        iat: number;
        exp: number;
      }
    };
    } catch {
    return {
      valid: false,
      payload: null
    };
  }
}
