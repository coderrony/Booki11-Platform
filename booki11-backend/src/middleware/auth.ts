import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import prisma from '../config/database';

export interface AuthRequest extends Request {
  user?: any;
}

export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Try to get token from Authorization header first (for cross-origin requests)
    const authHeader = req.headers.authorization;
    let token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

    // If no Authorization header, try to get token from cookie (for same-origin requests)
    if (!token && req.cookies) {
      token = req.cookies.booki11_token;
    }

    if (!token) {
      res.status(401).json({ 
        success: false, 
        message: 'Access token required',
        code: 'NO_TOKEN'
      });
      return;
    }

    const decoded = verifyToken(token);
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        emailVerified: true,
        phone: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        country: true,
        isActive: true,
        referralCode: true,
        referredBy: true,
        specialCommissionRate: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      res.status(401).json({ 
        success: false, 
        message: 'User not found',
        code: 'USER_NOT_FOUND'
      });
      return;
    }

    if (!user.isActive) {
      res.status(401).json({ 
        success: false, 
        message: 'Account not activated. Please verify your email.',
        code: 'ACCOUNT_INACTIVE'
      });
      return;
    }

    req.user = user;
    next();
  } catch (error: any) {
    // More specific error messages
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      res.status(403).json({ 
        success: false, 
        message: 'Invalid or expired token. Please login again.',
        code: 'INVALID_TOKEN'
      });
    } else {
      res.status(403).json({ 
        success: false, 
        message: 'Authentication failed',
        code: 'AUTH_FAILED'
      });
    }
  }
};
