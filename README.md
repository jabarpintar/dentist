# dentist

Multi-tenant SaaS booking platform for dental clinics.

- **Project / Repo / Supabase:** `dentist`
- **Status:** Foundation only (folder structure and architecture specs; application code not scaffolded yet)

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

Configure in `.env.local` (never commit secrets):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only; restricted use)
- `NEXT_PUBLIC_APP_URL`

## Running Locally (Once Scaffolded)

```bash
pnpm install
supabase start
supabase db reset
pnpm dev
```

## Verification (Once Scaffolded)

```bash
pnpm typecheck
pnpm lint
pnpm build
supabase test db
```
