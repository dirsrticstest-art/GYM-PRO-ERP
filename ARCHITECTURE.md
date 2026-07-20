# Architecture Overview

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Client (React)                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │  Pages   │ │Services  │ │Contexts  │ │Components  │  │
│  │(44 pages)│ │(14 APIs) │ │(Auth,    │ │(shadcn/ui) │  │
│  │          │ │          │ │ Theme,   │ │            │  │
│  │          │ │          │ │ Locale)  │ │            │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                     Axios HTTP Client                     │
└────────────────────────┬────────────────────────────────┘
                         │ HTTP/JSON
                         ▼
┌─────────────────────────────────────────────────────────┐
│                    Server (Express)                       │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │  Routes  │ │ Middle-  │ │Controllers│ │ Services   │  │
│  │(19 files)│ │ wares   │ │(22 files) │ │(auth, etc) │  │
│  │          │ │(auth,   │ │           │ │            │  │
│  │          │ │ error)  │ │           │ │            │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌────────────┐  │
│  │Validators│ │  Utils   │ │  Config  │ │  Socket.IO  │  │
│  │(Zod)     │ │(AppError)│ │(.env)    │ │(real-time) │  │
│  └──────────┘ └──────────┘ └──────────┘ └────────────┘  │
│                     Prisma ORM                            │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │    Database (SQLite) │
              │  / PostgreSQL-ready  │
              │  22 models, 15 mig  │
              └─────────────────────┘
```

## Data Flow

```
User → Browser → React Router → Lazy Loaded Page → 
→ Service (Axios) → Express Route → Middleware (Auth) → 
→ Controller → Prisma Query → Database → 
→ Response → Component Render
```

## API Layer

```
/api/*              → Internal web app (authenticated)
/api/v1/*           → Mobile API platform (authenticated)
/api/shop/*         → Public e-commerce (partial auth)
```

## Directory Structure

```
GYM PRO ERP/
├── server/                    # Express.js Backend (TypeScript)
│   ├── src/
│   │   ├── config/           # 4 files (env, swagger, logger, db)
│   │   ├── controllers/      # 22 controllers
│   │   ├── middlewares/      # 2 files (auth, error)
│   │   ├── routes/           # 19 route files
│   │   ├── services/         # 1 service (auth)
│   │   ├── types/            # 1 file
│   │   ├── utils/            # 4 files
│   │   └── validators/       # 12 Zod validator files
│   ├── prisma/
│   │   ├── schema.prisma     # 22 models
│   │   ├── migrations/       # 15 migrations
│   │   └── seed.ts           # Demo data
│   └── docker/               # Dockerfile
├── client/                    # React Frontend (TypeScript)
│   ├── src/
│   │   ├── components/       # UI + layout components
│   │   ├── pages/            # 44 page components
│   │   ├── services/         # 14 API service files
│   │   ├── contexts/         # 3 contexts
│   │   ├── hooks/            # Custom hooks
│   │   ├── routes/           # Route definitions
│   │   ├── store/            # Zustand store
│   │   ├── styles/           # Global CSS
│   │   └── types/            # Shared types
│   └── docker/               # Dockerfile + nginx.conf
├── docker/                    # Server Dockerfiles
├── .github/workflows/        # GitHub Actions CI/CD
└── docker-compose*.yml       # Docker Compose configs
```
