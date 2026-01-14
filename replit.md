# Burnout Diagnostic Web Application

## Overview

This is a professional web application for psychological burnout assessment. It enables psychologists to administer standardized diagnostic tests (like the MBI - Maslach Burnout Inventory) to clients and analyze their results. The application supports both pre-built validated psychological instruments and custom test creation.

The project has a dual architecture: a modern React/Express/PostgreSQL stack for the primary application, with a legacy Django backend that appears to be in transition or used for specific administrative functions.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack Query (React Query) for server state
- **UI Components**: Shadcn/UI component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming
- **Charts**: Recharts for data visualization (burnout score charts, radar charts)
- **Animations**: Framer Motion for page transitions and micro-interactions
- **Forms**: React Hook Form with Zod validation
- **Build Tool**: Vite

### Backend Architecture
- **Primary Server**: Express.js (Node.js/TypeScript)
- **Authentication**: Passport.js with Local Strategy, cookie-based sessions
- **Session Storage**: MemoryStore (development), connect-pg-simple available for production
- **API Design**: Type-safe API contracts defined in `shared/routes.ts` using Zod schemas

### Database Layer
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` - defines users, tests, scales, questions, options, assignments, answers, and results tables
- **Migrations**: Managed via drizzle-kit (`npm run db:push`)

### Role-Based Access Control
Three user roles are implemented:
1. **Admin/Psychologist**: Can create tests, assign tests to clients, view all results, manage clients
2. **Client**: Can take assigned tests, view their own results
3. **System Admin**: Full access including initial data seeding

### Key Data Models
- **Tests**: Psychological assessment instruments with metadata and interpretation rules
- **Scales**: Subscales within tests (e.g., Emotional Exhaustion, Depersonalization)
- **Questions**: Individual test items linked to scales
- **Options**: Answer choices with associated point values (Likert scales)
- **Assignments**: Links tests to clients with status tracking
- **Answers/Results**: Stores responses and calculated scores per scale

### Project Structure
```
client/           # React frontend
  src/
    components/   # UI components and layout
    pages/        # Route-level page components
    hooks/        # Custom React hooks for data fetching
    lib/          # Utilities and query client
server/           # Express backend
  routes.ts       # API route definitions
  storage.ts      # Database operations layer
  db.ts           # Drizzle database connection
shared/           # Shared types and schemas
  schema.ts       # Drizzle table definitions
  routes.ts       # API contract definitions with Zod
```

### Legacy Django Components
The Django application (`burnout_app/`, `core/`) appears to be a parallel implementation or migration source. It includes:
- Django models mirroring the main schema
- Django templates with Bootstrap 5 styling
- CKEditor integration for rich text content
- Same color scheme and functionality goals

## External Dependencies

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable

### Authentication & Sessions
- **Passport.js**: Authentication middleware
- **express-session**: Session management
- **connect-pg-simple**: PostgreSQL session store (available for production)

### UI/Component Libraries
- **Radix UI**: Full suite of accessible primitives (dialogs, dropdowns, tabs, etc.)
- **Shadcn/UI**: Pre-configured Radix components with Tailwind styling
- **Lucide React**: Icon library
- **Recharts**: Charting library for results visualization

### Build & Development
- **Vite**: Frontend build tool with HMR
- **esbuild**: Server bundling for production
- **Drizzle Kit**: Database schema management

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret for session encryption (optional, has fallback)