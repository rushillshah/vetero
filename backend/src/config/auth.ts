import dotenv from 'dotenv';

dotenv.config();

export const authConfig = {
  jwtSecret: process.env.JWT_SECRET || 'default-secret-change-this',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret-change-this',
  jwtExpiresIn: '15m', // Access token expires in 15 minutes
  jwtRefreshExpiresIn: '7d', // Refresh token expires in 7 days
  bcryptRounds: 10,
};