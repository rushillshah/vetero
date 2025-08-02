import { Router } from 'express';
import {
  createTrainingModule,
  getTrainingModule,
  getTrainingModulesByAdmin,
  getAssignedTrainingModules,
  updateTrainingModule,
  deleteTrainingModule,
  createTrainingAttempt,
  getTrainingAttempts,
} from '../controllers/training.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '@prisma/client';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validation';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// Training modules
router.post(
  '/modules',
  requireRole(UserRole.ADMIN),
  [
    body('name').notEmpty().trim(),
    body('fileId').notEmpty(),
    body('adminPrompt').notEmpty(),
    handleValidationErrors,
  ],
  createTrainingModule
);

router.get('/modules/assigned', getAssignedTrainingModules);
router.get('/modules/admin/:adminId', requireRole(UserRole.ADMIN), getTrainingModulesByAdmin);
router.get('/modules/admin', requireRole(UserRole.ADMIN), getTrainingModulesByAdmin);
router.get('/modules/:id', getTrainingModule);
router.patch('/modules/:id', requireRole(UserRole.ADMIN), updateTrainingModule);
router.delete('/modules/:id', requireRole(UserRole.ADMIN), deleteTrainingModule);

// Training attempts
router.post(
  '/attempts',
  [
    body('moduleId').notEmpty(),
    body('messages').isArray(),
    body('evaluationMetrics').isObject(),
    body('feedbackScores').isObject(),
    handleValidationErrors,
  ],
  createTrainingAttempt
);

router.get('/attempts', getTrainingAttempts);

export default router;