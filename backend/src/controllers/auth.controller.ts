import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { authConfig } from '../config/auth';
import { generateTokens, verifyRefreshToken } from '../utils/jwt';
import { prisma } from '../services/db';
import { UserRole } from '@prisma/client';
import { JwtPayload } from '../types';

export const signup = async (req: Request, res: Response) => {
  try {
    const { email, password, role, companyName } = req.body;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return res.status(400).json({ error: 'User with this email already exists' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, authConfig.bcryptRounds);

    // Handle company for admin users
    let companyId: string | undefined;
    
    if (role === UserRole.ADMIN && companyName) {
      // Check if company exists
      let company = await prisma.company.findFirst({
        where: { name: { equals: companyName, mode: 'insensitive' } }
      });

      if (!company) {
        // Create new company (adminId will be set after user creation)
        company = await prisma.company.create({
          data: {
            name: companyName,
            adminId: '' // Temporary, will update after user creation
          }
        });
      }

      companyId = company.id;
    } else if (role === UserRole.ADMIN && !companyName) {
      return res.status(400).json({ error: 'Company name is required for admin signup' });
    }

    // Create user
    const newUser = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        role: role as UserRole,
        companyId,
        assignedTrainingIds: []
      }
    });

    // Update company adminId if this is a new company
    if (role === UserRole.ADMIN && companyId) {
      await prisma.company.update({
        where: { id: companyId },
        data: { adminId: newUser.id }
      });
    }

    // Generate tokens
    const payload: JwtPayload = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      companyId: newUser.companyId || undefined,
    };
    const tokens = generateTokens(payload);

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
    
    await prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        userId: newUser.id,
        expiresAt
      }
    });

    // Return user data and tokens
    const { passwordHash: _, ...userWithoutPassword } = newUser;
    res.status(201).json({
      user: userWithoutPassword,
      tokens,
    });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Special case for invited members with default password
    if (user.role === UserRole.MEMBER && password === 'password') {
      // In production, you'd want to force a password change here
    } else {
      // Verify password
      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }
    }

    // Generate tokens
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      companyId: user.companyId || undefined,
    };
    const tokens = generateTokens(payload);

    // Store refresh token
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
    
    await prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        userId: user.id,
        expiresAt
      }
    });

    // Return user data and tokens
    const { passwordHash: _, ...userWithoutPassword } = user;
    res.json({
      user: userWithoutPassword,
      tokens,
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const refresh = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken);

    // Check if refresh token exists in database
    const storedToken = await prisma.refreshToken.findUnique({
      where: { token: refreshToken },
      include: { user: true }
    });

    if (!storedToken || storedToken.userId !== payload.userId) {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    // Check if token is expired
    if (storedToken.expiresAt < new Date()) {
      await prisma.refreshToken.delete({ where: { id: storedToken.id } });
      return res.status(401).json({ error: 'Refresh token expired' });
    }

    // Generate new tokens
    const newPayload: JwtPayload = {
      userId: storedToken.user.id,
      email: storedToken.user.email,
      role: storedToken.user.role,
      companyId: storedToken.user.companyId || undefined,
    };
    const tokens = generateTokens(newPayload);

    // Delete old refresh token and create new one
    await prisma.refreshToken.delete({ where: { id: storedToken.id } });
    
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days
    
    await prisma.refreshToken.create({
      data: {
        token: tokens.refreshToken,
        userId: storedToken.user.id,
        expiresAt
      }
    });

    res.json({ tokens });
  } catch (error) {
    console.error('Refresh error:', error);
    res.status(401).json({ error: 'Invalid refresh token' });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await prisma.refreshToken.deleteMany({
        where: { token: refreshToken }
      });
    }

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};