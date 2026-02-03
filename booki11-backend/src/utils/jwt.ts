import jwt, { SignOptions } from 'jsonwebtoken';
import { User } from '../types';

// SECURITY: Never use fallback secret in production!
// In development, uses fallback. In production, MUST be set!
const JWT_SECRET = process.env.JWT_SECRET || 
  (process.env.NODE_ENV === 'development' 
    ? 'dev-secret-bara11-cricket-betting-platform-change-in-production-2024' 
    : '');

if (!JWT_SECRET) {
  throw new Error('FATAL: JWT_SECRET environment variable is not set! Application cannot start without it.');
}

// Warn if using development secret
if (JWT_SECRET === 'dev-secret-bara11-cricket-betting-platform-change-in-production-2024') {
}

export const generateToken = (user: User): string => {
  const payload = {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    isActive: user.isActive,
    iat: Math.floor(Date.now() / 1000), // Issued at timestamp
  };
  
  const options: SignOptions = { 
    expiresIn: '7d',
    algorithm: 'HS256'
  };
  
  return jwt.sign(payload, JWT_SECRET, options);
};

export const verifyToken = (token: string): any => {
  try {
    // Verify with algorithm check to prevent algorithm confusion attacks
    return jwt.verify(token, JWT_SECRET, { 
      algorithms: ['HS256'] 
    });
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    } else if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    }
    throw new Error('Token verification failed');
  }
};
