# Changelog

## [1.0.0] — 2026-07-20 — Official Release

### Added
- Complete Gym ERP system with 19 development phases
- 44 frontend pages covering all business modules
- 180+ REST API endpoints
- 22 Prisma database models with 15 migrations
- Multi-tenant architecture (unlimited companies & branches)
- Role-based access control with granular permissions

### Modules
- **Core Gym ERP:** Member management, membership plans, attendance tracking
- **Trainers & Classes:** Trainer profiles, PT sessions, group classes
- **POS & Store:** Point of Sale, product management, sales history
- **Inventory & Warehouse:** Multi-warehouse, stock movements, transfers
- **Procurement & Suppliers:** Purchase orders, receiving, supplier payments
- **Accounting & Financial:** Income/expense, payroll, cash/bank management
- **CRM:** Lead management, follow-ups, support tickets, campaigns
- **E-Commerce:** Online store, customer accounts, orders, reviews
- **Mobile API Platform:** Versioned v1 API, notifications, file uploads
- **AI & Smart Automation:** Business health score, forecasts, churn analysis
- **Enterprise Security:** Login tracking, account lockout, backup system
- **Production Optimization:** Code splitting, Docker, CI/CD, lazy loading

### Technical
- Frontend: React 19, TypeScript, Vite, TailwindCSS, Shadcn UI
- Backend: Node.js, Express, TypeScript, Prisma ORM
- Database: SQLite (dev) / PostgreSQL-ready (production)
- Authentication: JWT with refresh tokens
- Real-time: Socket.IO
- API Documentation: Swagger/OpenAPI
- Deployment: Docker, Docker Compose, Nginx
- CI/CD: GitHub Actions

### Security
- JWT authentication with refresh token rotation
- Login attempt tracking with account lockout (5 fails/15min)
- Rate limiting, Helmet headers, CORS configuration
- Input validation with Zod schemas
- File upload validation (type, size)
- Audit logging for all actions
- Database backup & restore

### Performance
- Route-based code splitting (React.lazy)
- Gzip compression (Nginx level 6)
- Asset caching (1 year immutable)
- Multi-stage Docker builds
- Health checks on all services
