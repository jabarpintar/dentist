# dentist

Multi-tenant SaaS booking platform for dental clinics.

- **Project / Repo / Supabase:** `dentist`
- **Status:** Next.js 15 scaffold, core Supabase SSR/auth libraries, and initial SQL migrations + RLS tests are in place.

## Tech Stack

- Next.js 15 (App Router)
- TypeScript (strict)
- Tailwind CSS + shadcn/ui
- Supabase (Auth, PostgreSQL, Storage)
- Zod + React Hook Form

## Documentation

- [AGENTS.md](./AGENTS.md) — Strict engineering rules
- [PRODUCT.md](./PRODUCT.md) — MVP scope, roles, and exclusions
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Folder structure, multi-tenancy, auth, route groups
- [CONVENTIONS.md](./CONVENTIONS.md) — Naming, Server/Client components, forms, error handling
- [DATABASE.md](./DATABASE.md) — Multi-tenant DB principles and core tables

## Prerequisites

- Node.js 22+
- Package manager (`pnpm` recommended)
- Supabase CLI (for local DB and migrations)
- Docker (required for local Supabase)

## Environment Variables

Copy `.env.example` to `.env.local` and fill in values (never commit secrets):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; restricted use)
- `NEXT_PUBLIC_APP_URL`

## Running Locally

```bash
pnpm install
cp .env.example .env.local
supabase start
supabase db reset
pnpm dev
```

## Verification

```bash
pnpm typecheck
pnpm lint
pnpm build
supabase test db
```
