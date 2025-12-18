# SupportHub

A multi-tenant customer support helpdesk and public knowledge base web application.

## Features

- **Multi-tenant Architecture**: Strict tenant isolation with organizations
- **Role-Based Access Control**: OWNER, ADMIN, AGENT, REQUESTER roles
- **Ticket Management**: Create, track, and resolve support tickets
- **Knowledge Base**: Public help center with categories and articles
- **SLA Rules**: Define response time targets by priority
- **API Keys**: Programmatic access with secure key management
- **Audit Logging**: Track important actions and changes
- **Email Outbox**: Local email implementation with viewer

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Auth.js (NextAuth v5) with Credentials provider
- **Styling**: Tailwind CSS
- **Testing**: Playwright E2E, Lighthouse CI

## Quick Start

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- npm

### Setup Commands

```bash
# 1. Start PostgreSQL
docker compose up -d

# 2. Install dependencies
npm install

# 3. Setup database (migrate + seed)
npm run db:setup

# 4. Start development server
npm run dev
```

The application will be available at http://localhost:3000

## Demo Credentials

All accounts use password: `password123`

### Acme Corporation (slug: acme)

| Role | Email |
|------|-------|
| Owner | owner@acme.test |
| Admin | admin@acme.test |
| Agent | agent@acme.test |
| Requester | requester@acme.test |

### Globex Industries (slug: globex)

| Role | Email |
|------|-------|
| Owner | owner@globex.test |
| Admin | admin@globex.test |
| Agent | agent@globex.test |
| Requester | requester@globex.test |

## Application Routes

### Public

- `/` - Landing page
- `/help` - Knowledge base home
- `/help/categories/[slug]` - KB category
- `/help/articles/[slug]` - KB article
- `/help/search` - Search KB
- `/login` - Authentication

### Customer Portal (Requester)

- `/portal` - Dashboard
- `/portal/tickets` - Ticket list
- `/portal/tickets/new` - Create ticket
- `/portal/tickets/[id]` - View ticket

### Agent Workspace (Agent+)

- `/app/inbox` - Ticket inbox
- `/app/tickets/[id]` - Manage ticket
- `/app/customers/[id]` - Customer profile

### Admin Console (Admin+)

- `/app/admin/settings` - Organization settings
- `/app/admin/users` - User management
- `/app/admin/roles` - Roles explanation
- `/app/admin/slas` - SLA rules
- `/app/admin/api-keys` - API key management
- `/app/admin/outbox` - Email outbox viewer

## Running Tests

### E2E Tests

```bash
# Run all E2E tests
npm run test:e2e

# Run with UI mode
npm run test:e2e:ui
```

### Lighthouse CI

```bash
# Build the application first
npm run build

# Run Lighthouse CI
npm run lhci
```

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run db:setup` | Run migrations and seed data |
| `npm run db:migrate` | Run database migrations |
| `npm run db:seed` | Seed the database |
| `npm run db:reset` | Reset database (destructive) |
| `npm run test:e2e` | Run Playwright E2E tests |
| `npm run lhci` | Run Lighthouse CI |

## Project Structure

```
supporthub/
├── prisma/
│   ├── schema.prisma      # Database schema
│   ├── seed.ts            # Seed data
│   └── migrations/        # Database migrations
├── src/
│   ├── app/               # Next.js App Router pages
│   │   ├── api/           # API routes
│   │   ├── app/           # Agent/Admin workspace
│   │   ├── help/          # Public knowledge base
│   │   ├── login/         # Authentication
│   │   └── portal/        # Customer portal
│   ├── components/        # React components
│   │   └── ui/            # Reusable UI components
│   └── lib/               # Utilities and helpers
│       ├── auth.ts        # Authentication config
│       ├── authorization.ts # Authorization helpers
│       ├── db.ts          # Prisma client
│       ├── org-context.ts # Organization context
│       ├── utils.ts       # General utilities
│       └── validation.ts  # Zod schemas
├── e2e/                   # Playwright E2E tests
├── docker-compose.yml     # PostgreSQL setup
├── lighthouserc.js        # Lighthouse CI config
└── playwright.config.ts   # Playwright config
```

## Security Features

- **Tenant Isolation**: All queries include orgId check
- **Server-Side Authorization**: Role checks on all mutations
- **Input Validation**: Zod schemas for all inputs
- **Secure Passwords**: bcrypt hashing (factor 12)
- **File Upload Constraints**: Size limits, MIME type validation
- **Audit Logging**: Critical actions are logged

## Simplifications

This implementation is designed for demonstration and includes some simplifications:

1. **File Storage**: Attachments schema is defined but file upload UI is not fully implemented. Files would be stored in a local directory outside the public web root.

2. **Email Sending**: Uses a database outbox pattern. In production, you would integrate with an email service (SendGrid, SES, etc.).

3. **Search**: Basic SQL LIKE queries. For production, consider full-text search (pg_trgm) or a search service (Elasticsearch).

4. **Organization Selection**: Currently uses a cookie and shows a dropdown. In production, you might use subdomain-based routing.

5. **Real-time Updates**: Not implemented. Consider WebSockets or Server-Sent Events for live ticket updates.

## License

MIT
