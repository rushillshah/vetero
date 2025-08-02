import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../services/db';
import { UserRole } from '@prisma/client';

export const createTrainingModule = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can create training modules' });
    }

    const {
      name,
      fileId,
      adminPrompt,
      evaluationCriteria,
      agentInitiatesConversation,
      initialSentimentLevel,
      showSentimentBar,
    } = req.body;

    // Verify file exists and belongs to admin
    const file = await prisma.uploadedFile.findUnique({
      where: { id: fileId }
    });

    if (!file || file.adminId !== req.user.userId) {
      return res.status(400).json({ error: 'Invalid file ID' });
    }

    const newModule = await prisma.trainingModule.create({
      data: {
        name,
        fileId,
        adminPrompt,
        evaluationCriteria,
        agentInitiatesConversation: agentInitiatesConversation || false,
        initialSentimentLevel: initialSentimentLevel || 0,
        showSentimentBar: showSentimentBar || false,
        adminId: req.user.userId,
      },
      include: {
        file: true,
        admin: true
      }
    });

    res.status(201).json(newModule);
  } catch (error) {
    console.error('Create training module error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTrainingModule = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const moduleId = req.params.id;
    const module = await prisma.trainingModule.findUnique({
      where: { id: moduleId },
      include: {
        file: true,
        admin: true
      }
    });

    if (!module) {
      return res.status(404).json({ error: 'Training module not found' });
    }

    // Check access
    if (req.user.role === UserRole.ADMIN && module.adminId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    if (req.user.role === UserRole.MEMBER) {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId }
      });
      
      if (!user || !user.assignedTrainingIds.includes(moduleId)) {
        return res.status(403).json({ error: 'Not assigned to this training module' });
      }
    }

    res.json(module);
  } catch (error) {
    console.error('Get training module error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTrainingModulesByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can access this endpoint' });
    }

    const adminId = req.params.adminId || req.user.userId;
    
    const modules = await prisma.trainingModule.findMany({
      where: { adminId },
      include: {
        file: true,
        _count: {
          select: { trainingAttempts: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json(modules);
  } catch (error) {
    console.error('Get training modules by admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getAssignedTrainingModules = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const modules = await prisma.trainingModule.findMany({
      where: {
        id: { in: user.assignedTrainingIds }
      },
      include: {
        file: true,
        admin: true
      }
    });

    res.json(modules);
  } catch (error) {
    console.error('Get assigned training modules error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const updateTrainingModule = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can update training modules' });
    }

    const moduleId = req.params.id;
    const module = await prisma.trainingModule.findUnique({
      where: { id: moduleId }
    });

    if (!module) {
      return res.status(404).json({ error: 'Training module not found' });
    }

    if (module.adminId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Update allowed fields
    const updates = req.body;
    const updatedModule = await prisma.trainingModule.update({
      where: { id: moduleId },
      data: updates,
      include: {
        file: true,
        admin: true
      }
    });

    res.json(updatedModule);
  } catch (error) {
    console.error('Update training module error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteTrainingModule = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can delete training modules' });
    }

    const moduleId = req.params.id;
    const module = await prisma.trainingModule.findUnique({
      where: { id: moduleId }
    });

    if (!module) {
      return res.status(404).json({ error: 'Training module not found' });
    }

    if (module.adminId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    await prisma.trainingModule.delete({
      where: { id: moduleId }
    });

    res.json({ message: 'Training module deleted successfully' });
  } catch (error) {
    console.error('Delete training module error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const createTrainingAttempt = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { moduleId, messages, evaluationMetrics, feedbackScores } = req.body;

    // Verify module exists and user has access
    const module = await prisma.trainingModule.findUnique({
      where: { id: moduleId }
    });

    if (!module) {
      return res.status(404).json({ error: 'Training module not found' });
    }

    if (req.user.role === UserRole.MEMBER) {
      const user = await prisma.user.findUnique({
        where: { id: req.user.userId }
      });
      
      if (!user || !user.assignedTrainingIds.includes(moduleId)) {
        return res.status(403).json({ error: 'Not assigned to this training module' });
      }
    }

    const newAttempt = await prisma.trainingAttempt.create({
      data: {
        userId: req.user.userId,
        moduleId,
        messages,
        evaluationMetrics,
        feedbackScores,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        module: {
          include: {
            file: true
          }
        }
      }
    });

    res.status(201).json(newAttempt);
  } catch (error) {
    console.error('Create training attempt error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTrainingAttempts = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const { moduleId, userId } = req.query;

    const where: any = {};

    // Filter by moduleId if provided
    if (moduleId) {
      where.moduleId = moduleId;
    }

    // Filter by userId if provided (admins can see all, members only their own)
    if (userId) {
      if (req.user.role === UserRole.MEMBER && userId !== req.user.userId) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      where.userId = userId;
    } else if (req.user.role === UserRole.MEMBER) {
      where.userId = req.user.userId;
    }

    const attempts = await prisma.trainingAttempt.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            role: true
          }
        },
        module: {
          include: {
            file: true
          }
        }
      },
      orderBy: { timestamp: 'desc' }
    });

    res.json(attempts);
  } catch (error) {
    console.error('Get training attempts error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};