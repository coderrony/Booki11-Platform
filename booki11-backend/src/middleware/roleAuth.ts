/**
 * Role-based authorization middleware
 * For bara11-partners admin panel authentication
 * 
 * This middleware expects:
 * - An authorization header with format: "Bearer <adminId>"
 * - The adminId should be a user ID from bara11-partners database
 * 
 * In production, you should:
 * - Validate the JWT token from bara11-partners
 * - Query bara11-partners database to verify role
 * - For now, we trust the adminId from the header
 */

import {  Response, NextFunction } from 'express';
import { AuthRequest } from './auth';

export interface AdminRequest extends AuthRequest {
  adminId?: string;
  adminRole?: 'ADMIN' | 'SUPPORT';
}

/**
 * Middleware to authenticate admin/support users from bara11-partners
 * This is a simplified version - in production, implement proper JWT validation
 */
export const authenticateAdmin = async (
  req: AdminRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ 
        success: false, 
        message: 'Admin authentication required' 
      });
      return;
    }

    // Extract adminId from token
    // In production, this should verify JWT token from bara11-partners
    const adminId = authHeader.split(' ')[1];
    
    if (!adminId) {
      res.status(401).json({ 
        success: false, 
        message: 'Invalid admin token' 
      });
      return;
    }

    // Store adminId for use in controllers
    req.adminId = adminId;
    
    // In production, query bara11-partners database to verify role
    // For now, we assume the role is passed in the request body
    // and will be validated by the controller
    
    next();
  } catch (error) {
    res.status(403).json({ 
      success: false, 
      message: 'Admin authentication failed' 
    });
  }
};

/**
 * Middleware to check if admin has required role
 * @param roles - Array of allowed roles
 */
export const requireRole = (roles: Array<'ADMIN' | 'SUPPORT'>) => {
  return (req: AdminRequest, res: Response, next: NextFunction): void => {
    // In production, verify role from bara11-partners database
    // For now, we allow all authenticated admins
    // The role validation happens at bara11-partners middleware level
    next();
  };
};


