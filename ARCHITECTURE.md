# ARCHITECTURE.md

## System Summary

`dentist` is a modular monolith built with Next.js 15 App Router and Supabase (Auth, PostgreSQL, Storage). Domain logic is organized into vertical feature slices under `src/features/`. Tenant isolation is enforced at the database layer via PostgreSQL RLS and reinforced at the application layer.

## Folder Structure

```text
dentist/
├── AGENTS.md
├── ARCHITECTURE.md
├── CONVENTIONS.md
├── DATABASE.md
├── PRODUCT.md
├── README.md
├── public/
│   └── images/
├── src/
│   ├── app/
│   │   ├── (auth)/                   # Authentication & invite flows
│   │   │   ├── login/
│   │   │   ├── signup/
│   │   │   ├── forgot-password/
│   │   │   ├── reset-password/
│   │   │   ├── onboarding/
│   │   │   ├── invite/[token]/
│   │   │   └── callback/             # Supabase auth & Google OAuth code exchange
│   │   ├── (dashboard)/              # Authenticated clinic staff workspace
│   │   │   └── dashboard/
│   │   │       ├── appointments/
│   │   │       ├── crm/
│   │   │       ├── doctors/
│   │   │       ├── schedules/
│   │   │       ├── services/
│   │   │       ├── patients/
│   │   │       │   └── [patientId]/  # Dental EMR & FDI Odontogram
│   │   │       ├── staff/
│   │   │       └── settings/
│   │   ├── (marketing)/              # Public SaaS landing page
│   │   ├── (public)/                 # Public booking storefront & Patient Portal
│   │   │   ├── portal/               # Authenticated patient appointment portal
│   │   │   └── [slug]/
│   │   │       ├── book/
│   │   │       └── booking/
│   │   │           └── [appointmentId]/
│   │   └── api/
│   │       └── health/               # Liveness check only
│   ├── components/
│   │   ├── ui/                       # shadcn/ui primitives
│   │   ├── shared/                   # Reusable cross-feature UI
│   │   └── layout/                   # Shell, sidebar, header, public chrome
│   ├── features/                     # Vertical domain slices
│   │   ├── appointments/
│   │   ├── auth/
│   │   ├── booking/
│   │   ├── clinics/
│   │   ├── crm/
│   │   ├── doctors/
│   │   ├── emr/
│   │   ├── patients/
│   │   ├── schedules/
│   │   ├── services/
│   │   └── staff/
│   │       └── {actions,components,queries,schemas,types}/
│   ├── hooks/                        # Shared client hooks
│   ├── lib/
│   │   ├── auth/                     # Session & role guards
│   │   ├── constants/                # Reserved slugs, status maps, enums
│   │   ├── env/                      # Zod-validated env access
│   │   ├── supabase/                 # Browser, server, middleware clients
│   │   ├── tenant/                   # Tenant context & slug resolution
│   │   ├── utils/                    # Pure utilities (date, cn, formatting)
│   │   └── validation/               # Shared Zod primitives
│   └── types/                        # Global types & generated DB types
└── supabase/
    ├── migrations/                   # Versioned SQL migrations
    ├── seed/                         # Local dev seed data
    └── tests/                        # pgTAP / RLS verification tests
```

## Multi-Tenancy Strategy (`clinic_id` + `slug`)

- **Isolation model:** Shared database, shared schema, row-level tenant isolation via `clinic_id` UUID foreign key on every tenant-owned table.
- **Primary enforcement:** PostgreSQL Row Level Security (RLS) on every table. Application code never substitutes for RLS.
- **Public identifier:** `slug` (lowercase alphanumeric + hyphens, globally unique) used solely in public booking URLs (`/{slug}`).
- **Reserved slugs:** `lib/constants` maintains a denylist matching top-level routes and system names (`api`, `auth`, `login`, `signup`, `forgot-password`, `callback`, `dashboard`, `admin`, `settings`, `book`, `booking`, `static`, `assets`, `health`, `www`, `app`). Enforce the same constraint at the database level.
- **Tenant resolution paths:**
  - **Public routes (`(public)/[slug]`):** Resolve `slug` -> active `clinic` record (`id`, `timezone`, public metadata). Return `notFound()` if missing or inactive. Public reads and booking submission only touch explicitly exposed, non-sensitive public data or safe RPCs/Server Actions.
  - **Dashboard routes (`(dashboard)/dashboard`):** Resolve active `clinic_id` and `role` from the authenticated user's `clinic_members` row on the server. Never derive `clinic_id` from URL params, request bodies, or hidden form fields.
- **Storage isolation:** Store clinic-owned files under `<bucket>/<clinic_id>/<category>/<filename>` and enforce matching `clinic_id` checks in Supabase Storage RLS policies.

## Auth Strategy

- **Provider:** Supabase Auth with cookie-based sessions via `@supabase/ssr`.
- **Middleware:** Refreshes session cookies on each request and redirects unauthenticated users away from `/dashboard/*` to `/login`. Middleware is a UX/routing gate only — it does not replace data-layer authorization.
- **Server verification:** Every protected Server Component, Server Action, and Route Handler verifies identity via `supabase.auth.getUser()` (server-verified against Supabase Auth, not `getSession()`).
- **Authorization (RBAC):** Roles (`clinic_admin`, `doctor`, `receptionist`) live in `clinic_members` linked to `auth.users.id` and `clinics.id`. Both RLS policies and server-side guards check membership and role for every query and mutation.
- **Multi-clinic users (future-proof):** Schema supports one user belonging to multiple clinics; MVP selects the user's active membership server-side.
- **Onboarding:** Signing up creates an Auth user; completing onboarding atomically creates the `clinics` row and the initial `clinic_admin` `clinic_members` row (via an atomic database function so no orphan clinics or unprivileged admins exist).

## Public vs Dashboard Route Groups

| Route Group | URL Prefix | Auth Required | Purpose | Allowed Data Access |
| --- | --- | --- | --- | --- |
| `(marketing)` | `/` | No | SaaS landing page | Static/marketing content only |
| `(auth)` | `/login`, `/signup`, `/forgot-password`, `/callback` | No (redirects to `/dashboard` when signed in) | Sign-in, sign-up, recovery, OAuth/magic-link callback | Supabase Auth endpoints |
| `(public)` | `/{slug}`, `/{slug}/book`, `/{slug}/booking/{appointmentId}` | No | Clinic booking storefront and confirmation | Active clinic public profile, active doctors/services, computed open slots, booking submission, single booking confirmation via non-guessable ID/token |
| `(dashboard)` | `/dashboard/*` | Yes + active `clinic_members` row | Clinic staff operations | Strictly scoped to authenticated user's `clinic_id` and role permissions |
| `api/health` | `/api/health` | No | Deployment health check | Minimal status response, no sensitive internals |

## Data Flow

- **Reads:** Server Components call feature `queries/` functions using the server Supabase client.
- **Mutations:** Client forms or interactive controls call feature `actions/` (Server Actions). Server Actions validate input with Zod, verify auth/role/tenant context, execute the query/RPC under RLS, revalidate affected paths, and return a typed `ActionResult<T>`.
- **API routes:** Avoid adding REST routes under `src/app/api/` unless handling external webhooks, OAuth callbacks, or health checks.

## Environment & Key Boundaries

- Public/browser client uses `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Validate all environment variables once via Zod in `src/lib/env/`.
- `SUPABASE_SERVICE_ROLE_KEY` must never carry the `NEXT_PUBLIC_` prefix and must not be imported in client components or routine request paths.
