# Vetero - AI Training Platform

A full-stack application for AI-powered training simulations with role-based access control.

## Project Structure

```
vetero/
├── backend/          # Express.js API server
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── types/
│   │   └── utils/
│   └── package.json
└── frontend/         # React frontend
    ├── src/
    │   ├── components/
    │   ├── hooks/
    │   ├── pages/
    │   ├── services/
    │   └── types/
    └── package.json
```

## Setup Instructions

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Run the backend server:
```bash
npm run dev
```

The backend will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Run the frontend:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## Features

- **Authentication**: JWT-based auth with access/refresh tokens
- **RBAC**: Role-based access control (Admin/Member)
- **Admin Features**:
  - Create and manage companies
  - Upload training materials
  - Create training modules
  - Invite and manage members
  - Assign trainings to members
- **Member Features**:
  - View assigned trainings
  - Complete training sessions
  - View training history and scores

## API Documentation

See [backend/README.md](backend/README.md) for detailed API documentation.

## Technologies

- **Backend**: Node.js, Express, TypeScript, JWT
- **Frontend**: React, TypeScript, Tailwind CSS, Vite
- **Current Storage**: In-memory (ready for database integration)

## Next Steps

1. Integrate PostgreSQL or MongoDB for persistent storage
2. Add file upload to cloud storage (S3, etc.)
3. Implement real-time features with WebSockets
4. Add comprehensive testing suite