# GymERP Pro

Enterprise Gym ERP + Supplement Store Management System

> **Complete ERP System** — 18 Phases covering Gym Management, POS, Inventory, Procurement, Accounting, CRM, E-Commerce, AI, Multi-Tenant, and Security.

## Tech Stack

### Frontend
- **React 19** + **TypeScript** + **Vite**
- **TailwindCSS** + **Shadcn UI** for styling
- **Framer Motion** for animations
- **React Router** (code-splitting + lazy loading)
- **React Query** for server state
- **Axios** for HTTP
- **React Hook Form** + **Zod** for forms
- **Zustand** for client state
- **i18next** for internationalization (EN/AR)
- **Recharts** for data visualization
- **PWA Ready** with service worker

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **Prisma ORM** with SQLite (dev/single-server) / PostgreSQL (production)
- **JWT** + Refresh Tokens for authentication
- **RBAC** for role-based authorization
- **Socket.IO** for real-time updates
- **Swagger/OpenAPI** for API documentation
- **Winston** for logging
- **Helmet** + **CORS** + **Rate Limiting** for security
- **multer** for file uploads

## Quick Start

### Prerequisites
- Node.js 20+
- npm

### Development

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Setup environment
cp .env.example .env
# Edit .env with your settings

# 3. Setup database
cd server
npx prisma generate
npx prisma migrate dev
npx tsx prisma/seed.ts

# 4. Start development servers
cd server && npm run dev    # Backend on :5000
cd client && npm run dev    # Frontend on :5173
```

### Default Login
- **Email:** `admin@gym-erp.com`
- **Password:** `password123`

## Production Deployment

### Docker (Recommended)

```bash
# Build and start all services
docker compose -f docker-compose.production.yml build
docker compose -f docker-compose.production.yml up -d

# Server: http://localhost:5000
# Client: http://localhost:80
# API Docs: http://localhost/api/docs
```

### Manual Deployment

```bash
# Backend
cd server
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
NODE_ENV=production node dist/index.js

# Frontend
cd client
npm ci
npm run build
# Serve dist/ with nginx (see docker/client/nginx.conf)
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `NODE_ENV` | `development` | Environment mode |
| `PORT` | `5000` | Server port |
| `API_PREFIX` | `/api` | API base path |
| `DATABASE_URL` | `file:./dev.db` | Database connection |
| `JWT_SECRET` | (required) | JWT signing secret |
| `JWT_REFRESH_SECRET` | (required) | Refresh token secret |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed origins |
| `LOG_LEVEL` | `debug` | Logging level |
| `SWAGGER_ENABLED` | `true` | Enable API docs |

### Docker Compose

```bash
# Development
docker compose up -d

# Production
docker compose -f docker-compose.production.yml up -d
```

## Project Structure

```
├── server/                      # Express.js Backend
│   ├── src/
│   │   ├── config/              # Configuration (env, swagger, logger, db)
│   │   ├── controllers/         # Route handlers (22 controllers)
│   │   ├── middlewares/         # Auth, error handling
│   │   ├── routes/              # API routes (19 route files)
│   │   ├── services/            # Business logic (auth service)
│   │   ├── utils/               # AppError, asyncHandler, validate
│   │   └── validators/          # Zod validation schemas
│   ├── prisma/                  # Prisma schema + migrations + seed
│   └── docker/                  # Dockerfile
├── client/                      # React Frontend
│   ├── src/
│   │   ├── components/          # UI components (shadcn + custom)
│   │   ├── pages/               # Page components (44 pages)
│   │   ├── services/            # API services (14 services)
│   │   ├── contexts/            # Auth, Theme, Locale
│   │   ├── hooks/               # Custom hooks
│   │   └── routes/              # Route definitions with lazy loading
│   └── docker/                  # Dockerfile + nginx config
├── docker/                      # Docker configurations
│   ├── server/
│   │   └── Dockerfile
│   └── client/
│       ├── Dockerfile
│       └── nginx.conf
├── .github/workflows/           # CI/CD pipelines
├── docker-compose.yml           # Development compose
├── docker-compose.production.yml # Production compose
└── .env.example                 # Environment template
```

## API Documentation

Once the server is running, visit:
- **Swagger UI:** `http://localhost:5000/api/docs`
- **v1 Mobile API:** `http://localhost:5000/api/v1`

## Modules

| Phase | Module | Description |
|-------|--------|-------------|
| 1-7 | Core Gym ERP | Members, Memberships, Attendance, Auth |
| 8 | Trainers & Classes | Trainer management, PT sessions, group classes |
| 9 | POS & Store | Point of Sale, product management, sales |
| 10 | Inventory & Warehouse | Multi-warehouse, stock movements, transfers |
| 11 | Procurement & Suppliers | Purchase orders, receiving, supplier payments |
| 12 | Accounting & Financial | Income/expense, payroll, cash/bank management |
| 13 | CRM | Leads, follow-ups, support tickets, campaigns |
| 14 | E-Commerce | Online store, customer accounts, orders, reviews |
| 15 | Mobile API Platform | Versioned v1 API, notifications, file uploads |
| 16 | AI & Smart Automation | Business health score, forecasts, churn analysis |
| 17 | Multi-Tenant ERP | Unlimited companies & branches, data isolation |
| 18 | Security & Audit | Login tracking, account lockout, backup system |
| 19 | Production Optimization | Docker, CI/CD, code splitting, performance |

## Features

- **Multi-Tenant:** Unlimited companies, each with unlimited branches
- **RBAC:** Role-based access control with granular permissions
- **Real-time:** Socket.IO for live notifications
- **i18n:** Arabic (RTL) and English support
- **Dark Mode:** System preference with manual toggle
- **PWA:** Progressive Web App with offline support
- **AI Analytics:** Business health score, revenue forecasts, churn prediction
- **Audit Trail:** Complete action logging with login attempt tracking
- **Backup & Restore:** Manual database backup with restore capability

## License

Private Enterprise License
