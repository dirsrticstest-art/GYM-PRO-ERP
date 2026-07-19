# GymERP Pro

Enterprise Gym ERP + Supplement Store Management System

## Tech Stack

### Frontend
- **React 19** + **TypeScript** + **Vite**
- **TailwindCSS** + **Shadcn UI** for styling
- **Framer Motion** for animations
- **React Router** for routing
- **React Query** for server state
- **Axios** for HTTP
- **React Hook Form** + **Zod** for forms
- **Zustand** for client state
- **i18next** for internationalization (EN/AR)
- **PWA Ready**

### Backend
- **Node.js** + **Express.js** + **TypeScript**
- **Prisma ORM** with SQLite (dev) / MySQL (production)
- **JWT** + Refresh Tokens for authentication
- **RBAC** for authorization
- **Socket.IO** for real-time
- **Swagger** for API documentation
- **Winston** for logging
- **Helmet** + **CORS** + **Rate Limiting** for security

## Quick Start

### Prerequisites
- Node.js 20+
- npm

### Installation

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install

# Return to root
cd ..
```

### Database Setup

```bash
cd server

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev --name init

# Seed database
npx tsx prisma/seed.ts
```

### Run Development Servers

```bash
# Terminal 1: Start Backend (port 5000)
cd server
npm run dev

# Terminal 2: Start Frontend (port 5173)
cd client
npm run dev
```

### Access

| Service | URL |
|---------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:5000/api |
| Swagger Docs | http://localhost:5000/api/docs |
| Health Check | http://localhost:5000/api/health |

### Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@gym-erp.com | password123 |
| Manager | manager@gym-erp.com | password123 |
| Trainer | trainer@gym-erp.com | password123 |
| Staff | staff@gym-erp.com | password123 |

## Project Structure

```
GymERP Pro/
├── client/                    # React Frontend
│   ├── public/               # Static assets
│   └── src/
│       ├── assets/           # Images, fonts, etc.
│       ├── components/       # Reusable components
│       │   ├── ui/          # Shadcn UI components
│       │   ├── layout/      # Layout components
│       │   ├── forms/       # Form components
│       │   └── charts/      # Chart components
│       ├── pages/           # Route pages
│       ├── hooks/           # Custom hooks
│       ├── contexts/        # React contexts
│       ├── services/        # API services
│       ├── store/           # Zustand stores
│       ├── types/           # TypeScript types
│       ├── utils/           # Utility functions
│       ├── constants/       # Constants
│       ├── routes/          # Route definitions
│       ├── styles/          # Global styles
│       ├── locales/         # i18n translations
│       └── icons/           # Custom icons
├── server/                    # Express Backend
│   ├── prisma/              # Prisma schema & migrations
│   ├── uploads/             # File uploads
│   ├── logs/                # Application logs
│   └── src/
│       ├── controllers/     # Route controllers
│       ├── services/        # Business logic
│       ├── repositories/    # Data access
│       ├── routes/          # API routes
│       ├── middlewares/     # Express middlewares
│       ├── models/          # Data models
│       ├── validators/      # Request validators
│       ├── config/          # Configuration
│       ├── database/        # Database setup
│       ├── utils/           # Utilities
│       ├── types/           # TypeScript types
│       └── interfaces/      # TypeScript interfaces
├── database/                  # Database scripts
│   ├── migrations/          # Raw SQL migrations
│   └── seeds/               # Seed data scripts
├── docker/                    # Docker configs
│   ├── client/              # Client Dockerfile
│   └── server/              # Server Dockerfile
├── scripts/                   # Utility scripts
├── docs/                      # Documentation
└── .github/                   # GitHub workflows
```

## Available Commands

### Client
| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
| `npm run typecheck` | TypeScript check |

### Server
| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Build TypeScript |
| `npm run start` | Run production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
| `npm run typecheck` | TypeScript check |
| `npm run prisma:generate` | Generate Prisma client |
| `npm run prisma:migrate` | Run migrations |
| `npm run prisma:push` | Push schema to DB |
| `npm run prisma:seed` | Seed database |
| `npm run prisma:studio` | Open Prisma Studio |

## Features

### Gym Management
- Member registration & profiles (with personal info, address, ID, occupation)
- Multi-step member registration wizard
- Member search with advanced filters (status, gender, date range)
- Member profile pages with tabs (overview, payments, attendance, workout, diet)
- Body stats tracking (height, weight, BMI, body fat) with history
- Progress photos support
- Emergency contact & medical notes
- QR code / barcode generation
- Membership plans & renewals with auto-expiry
- Attendance tracking with check-in/check-out

### Supplement Store
- POS system
- Inventory management
- Product categories
- Sales history & invoices

### Workout Management
- Exercise library
- Workout plan builder
- Trainer assignments

### Administration
- Role-based access control
- Real-time notifications
- Analytics & reporting
- Multi-language support (EN/AR)
- Dark/Light theme

## API Endpoints

### Authentication (`/api/auth`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register` | Register new user |
| POST | `/auth/login` | Login (returns JWT + refresh token) |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Logout (requires auth) |
| GET | `/auth/me` | Get current user (requires auth) |
| PUT | `/auth/profile` | Update profile (requires auth) |
| PUT | `/auth/change-password` | Change password (requires auth) |
| POST | `/auth/forgot-password` | Request password reset |
| POST | `/auth/reset-password` | Reset password with token |

### Members (`/api/members`) — all require auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/members` | List with search, filters, pagination, sorting |
| GET | `/members/search?q=` | Quick autocomplete search |
| POST | `/members` | Create member (auto BMI + optional plan) |
| GET | `/members/:id` | Full detail (memberships, payments, attendance, body stats, workouts, diets) |
| PUT | `/members/:id` | Update member fields (auto BMI recalc) |
| DELETE | `/members/:id` | Soft delete (cancels memberships) |
| POST | `/members/:id/body-stats` | Add body stat entry (auto BMI, updates current stats) |
| GET | `/members/:id/body-stats` | List body stat history |
| DELETE | `/members/body-stats/:statId` | Delete body stat entry |

### Dashboard (`/api/dashboard`) — all require auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/dashboard/summary` | Overview stats (members, revenue, sales, products, attendance) |
| GET | `/dashboard/revenue-chart?months=12` | Revenue/expenses/profit chart data |
| GET | `/dashboard/attendance-chart` | Weekly attendance chart data |
| GET | `/dashboard/recent-activities` | Recent member/check-in/sale activities |
| GET | `/dashboard/top-products` | Top selling products |
| GET | `/dashboard/upcoming-renewals` | Memberships expiring soon |
| GET | `/dashboard/inventory-alerts` | Low stock product alerts |

## API Documentation

When running the server, visit http://localhost:5000/api/docs for interactive Swagger documentation.

## Docker Deployment

```bash
# Build and run with Docker Compose
docker-compose up -d

# Or build individually
docker build -t gym-erp-server -f docker/server/Dockerfile ./server
docker build -t gym-erp-client -f docker/client/Dockerfile ./client
```

## License

MIT
