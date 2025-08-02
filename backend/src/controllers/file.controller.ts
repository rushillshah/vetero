import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../services/db';
import { UserRole } from '@prisma/client';

export const uploadFile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can upload files' });
    }

    const { name, content, mimeType } = req.body;

    const newFile = await prisma.uploadedFile.create({
      data: {
        name,
        content, // In production, store in cloud storage and save URL
        mimeType,
        adminId: req.user.userId,
      }
    });

    res.status(201).json(newFile);
  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getFile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }

    const fileId = req.params.id;
    const file = await prisma.uploadedFile.findUnique({
      where: { id: fileId },
      include: { admin: true }
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Check access: admin who uploaded it or member in same company
    if (req.user.role === UserRole.ADMIN && file.adminId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    res.json(file);
  } catch (error) {
    console.error('Get file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getFilesByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can access this endpoint' });
    }

    const adminId = req.params.adminId || req.user.userId;
    
    const files = await prisma.uploadedFile.findMany({
      where: { adminId },
      orderBy: { uploadedAt: 'desc' }
    });

    res.json(files);
  } catch (error) {
    console.error('Get files by admin error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const deleteFile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== UserRole.ADMIN) {
      return res.status(403).json({ error: 'Only admins can delete files' });
    }

    const fileId = req.params.id;
    const file = await prisma.uploadedFile.findUnique({
      where: { id: fileId }
    });

    if (!file) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (file.adminId !== req.user.userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // Check if file is used by any training modules
    const modulesUsingFile = await prisma.trainingModule.findFirst({
      where: { fileId }
    });

    if (modulesUsingFile) {
      return res.status(400).json({ 
        error: 'Cannot delete file that is being used by training modules' 
      });
    }

    await prisma.uploadedFile.delete({
      where: { id: fileId }
    });

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};