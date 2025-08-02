import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../services/db';
import { UserRole } from '@prisma/client';

export const getCompany = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const companyId = req.params.id || req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Company ID required' });
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Check if user has access to this company
    if (req.user.companyId !== companyId && req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json(company);
  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllCompanies = async (_req: AuthRequest, res: Response) => {
  try {
    // This endpoint might be restricted to super admins in production
    const companies = await prisma.company.findMany();
    res.json(companies);
  } catch (error) {
    console.error('Get all companies error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateCompany = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can update companies' });
    }

    const companyId = req.params.id || req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Company ID required' });
    }

    const company = await prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Check if admin belongs to this company
    if (req.user.companyId !== companyId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Update allowed fields
    const { name } = req.body;
    
    const updatedCompany = await prisma.company.update({
      where: { id: companyId },
      data: {
        ...(name && { name }),
      }
    });

    res.json(updatedCompany);
  } catch (error) {
    console.error('Update company error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};