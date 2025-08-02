import { Router } from 'express';
import { uploadFile, getFile, getFilesByAdmin, deleteFile } from '../controllers/file.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(requireAuth);

router.post(
  '/',
  requireRole(UserRole.ADMIN),
  [
    body('name').notEmpty().trim(),
    body('content').notEmpty(),
    body('mimeType').notEmpty(),
    handleValidationErrors,
  ],
  uploadFile
);

router.get('/:id', getFile);
router.get('/admin/:adminId', requireRole(UserRole.ADMIN), getFilesByAdmin);
router.get('/admin', requireRole(UserRole.ADMIN), getFilesByAdmin);
router.delete('/:id', requireRole(UserRole.ADMIN), deleteFile);

export default router;