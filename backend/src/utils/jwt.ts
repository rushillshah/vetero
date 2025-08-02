const jwt = require('jsonwebtoken');
import { authConfig } from '../config/auth';
import { JwtPayload, TokenPair } from '../types';

export const generateTokens = (payload: JwtPayload): TokenPair => {
  const tokenPayload = {
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    companyId: payload.companyId
  };

  const accessToken = jwt.sign(
    tokenPayload,
    authConfig.jwtSecret,
    { expiresIn: authConfig.jwtExpiresIn }
  );

  const refreshToken = jwt.sign(
    tokenPayload,
    authConfig.jwtRefreshSecret,
    { expiresIn: authConfig.jwtRefreshExpiresIn }
  );

  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, authConfig.jwtSecret) as any;
  return {
    userId: decoded.userId,
    email: decoded.email,
    role: decoded.role,
    companyId: decoded.companyId
  };
};

export const verifyRefreshToken = (token: string): JwtPayload => {
  const decoded = jwt.verify(token, authConfig.jwtRefreshSecret) as any;
  return {
    userId: decoded.userId,
    email: decoded.email,
    role: decoded.role,
    companyId: decoded.companyId
  };
};