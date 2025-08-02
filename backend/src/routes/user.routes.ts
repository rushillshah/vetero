import { Router } from 'express';
import { getMe, getAllUsers, getUsersByCompany, createMember, updateUser } from '../controllers/user.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Get current user
router.get('/me', getMe);

// Admin only routes
router.get('/', requireRole(UserRole.ADMIN), getAllUsers);
router.get('/company/:companyId', requireRole(UserRole.ADMIN), getUsersByCompany);
router.get('/company', requireRole(UserRole.ADMIN), getUsersByCompany);
router.post(
  '/members',
  requireRole(UserRole.ADMIN),
  [
    body('email').isEmail().normalizeEmail(),
    handleValidationErrors,
  ],
  createMember
);

// Update user (self or admin)
router.patch('/:id', updateUser);
router.patch('/', updateUser);

export default router;