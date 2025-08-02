import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../services/db';
import { UserRole } from '@prisma/client';
import bcrypt from 'bcrypt';
import { authConfig } from '../config/auth';

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: { company: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Get me error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAllUsers = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const users = await prisma.user.findMany({
      include: { company: true }
    });

    const usersWithoutPasswords = users.map(({ passwordHash, ...user }) => user);
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getUsersByCompany = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const companyId = req.params.companyId || req.user.companyId;
    if (!companyId) {
      return res.status(400).json({ error: 'Company ID required' });
    }

    const users = await prisma.user.findMany({
      where: { companyId },
      include: { company: true }
    });

    const usersWithoutPasswords = users.map(({ passwordHash, ...user }) => user);
    res.json(usersWithoutPasswords);
  } catch (error) {
    console.error('Get users by company error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createMember = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can create members' });
    }

    const { email } = req.body;
    const adminCompanyId = req.user.companyId;

    if (!adminCompanyId) {
      return res.status(400).json({ error: 'Admin must be associated with a company' });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Create member with default password
    const passwordHash = await bcrypt.hash('password', authConfig.bcryptRounds);

    const newMember = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        role: UserRole.MEMBER,
        companyId: adminCompanyId,
        assignedTrainingIds: []
      },
      include: { company: true }
    });

    const { passwordHash: _, ...memberWithoutPassword } = newMember;
    res.status(201).json(memberWithoutPassword);
  } catch (error) {
    console.error('Create member error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateUser = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const userId = req.params.id || req.user.userId;
    
    // Check if user exists
    const user = await prisma.user.findUnique({
      where: { id: userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Check permissions
    if (req.user.userId !== userId && req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Update allowed fields
    const { assignedTrainingIds } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(assignedTrainingIds !== undefined && { assignedTrainingIds }),
      },
      include: { company: true }
    });

    const { passwordHash, ...userWithoutPassword } = updatedUser;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};