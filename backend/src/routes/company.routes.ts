import { Router } from 'express';
import { getCompany, getAllCompanies, updateCompany } from '../controllers/company.controller';
import { requireAuth, requireRole } from '../middleware/auth';
import { UserRole } from '@prisma/client';

const router = Router();

// All routes require authentication
router.use(requireAuth);

router.get('/', getAllCompanies);
router.get('/:id', getCompany);
router.patch('/:id', requireRole(UserRole.ADMIN), updateCompany);

export default router;