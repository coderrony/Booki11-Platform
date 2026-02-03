/**
 * User Management Routes
 * Admin/Support routes for managing users
 */

import { Router } from 'express';
import {
  searchUsers,
  getUserDetails,
  updateUser,
  adjustUserBalance,
} from '../controllers/userManagementController';

const router = Router();

// Search users
router.get('/search', searchUsers);

// Get user details
router.get('/:userId', getUserDetails);

// Update user
router.patch('/:userId', updateUser);

// Adjust user balance
router.post('/:userId/adjust-balance', adjustUserBalance);

export default router;

