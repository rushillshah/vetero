# Vetero Backend API

## Overview
This is the backend API for the Vetero training platform, providing authentication, user management, and training module functionality with role-based access control (RBAC).

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

3. Run development server:
```bash
npm run dev
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login with credentials
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout and invalidate refresh token

### Users
- `GET /api/users/me` - Get current user
- `GET /api/users` - Get all users (admin only)
- `GET /api/users/company/:companyId` - Get users by company (admin only)
- `POST /api/users/members` - Create member account (admin only)
- `PATCH /api/users/:id` - Update user

### Companies
- `GET /api/companies` - Get all companies
- `GET /api/companies/:id` - Get company by ID
- `PATCH /api/companies/:id` - Update company (admin only)

### Files
- `POST /api/files` - Upload file (admin only)
- `GET /api/files/:id` - Get file by ID
- `GET /api/files/admin/:adminId` - Get files by admin (admin only)
- `DELETE /api/files/:id` - Delete file (admin only)

### Training
- `POST /api/training/modules` - Create training module (admin only)
- `GET /api/training/modules/assigned` - Get assigned modules
- `GET /api/training/modules/admin/:adminId` - Get modules by admin (admin only)
- `GET /api/training/modules/:id` - Get module by ID
- `PATCH /api/training/modules/:id` - Update module (admin only)
- `DELETE /api/training/modules/:id` - Delete module (admin only)
- `POST /api/training/attempts` - Create training attempt
- `GET /api/training/attempts` - Get training attempts

## Authentication Flow

1. User signs up or logs in via `/api/auth/signup` or `/api/auth/login`
2. Server returns access token (15 min) and refresh token (7 days)
3. Include access token in Authorization header: `Bearer <token>`
4. When access token expires, use refresh token to get new tokens
5. Logout invalidates refresh token

## RBAC Rules

- **Admin**: Can create companies, upload files, create training modules, invite members
- **Member**: Can view assigned training modules and submit attempts

## Notes

- Currently using in-memory storage for development
- Production version should use PostgreSQL or MongoDB
- All endpoints require authentication except health check
- Passwords are hashed using bcrypt
- JWT tokens are used for stateless authentication