# AGENTS.md

Binding engineering rules for `dentist`. Follow every rule without exception.

## Locked Stack

- Next.js 15 (App Router)
- TypeScript (strict mode)
- Tailwind CSS + shadcn/ui
- Supabase (Auth, PostgreSQL, Storage)
- Zod + React Hook Form

Do not introduce competing libraries (e.g., Prisma, Drizzle, tRPC, Redux, Zustand, Formik, Yup) unless explicitly approved.

## Core Rules

1. **Production-ready only.** No fluff, no placeholders, no stubbed implementations, no TODOs disguised as finished work, no dead code.
2. **No unnecessary comments.** Write self-explanatory code. Comment only non-obvious invariants, security constraints, or database edge cases.
3. **Strict TypeScript.** `any` is forbidden. Avoid unsafe type assertions (`as Foo`). Validate unknown external data at the boundary with Zod.
4. **Server Components by default.** Add `"use client"` only for browser APIs, event handlers, React state/effects, or client-only libraries (e.g., React Hook Form). Keep client boundaries as small and deep as possible.
5. **Mandatory multi-tenant isolation.** Every tenant-owned query, mutation, storage path, and database table must be scoped by `clinic_id` and enforced by PostgreSQL Row Level Security (RLS). Never trust a client-supplied `clinic_id` or role.
6. **Minimal diff.** Change only files directly required for the task. Do not refactor unrelated code, rename existing symbols, or add speculative abstractions.
7. **Do not guess.** If requirements, schema details, permissions, or edge cases are ambiguous, stop and ask before writing code.

## Security & Data Access

- Verify authentication in Server Components, Server Actions, and Route Handlers using `supabase.auth.getUser()` — never rely solely on `getSession()` or client state.
- Derive the active `clinic_id` and user role on the server from authenticated `clinic_members` records for dashboard routes, or from a validated public `slug` lookup for public booking routes.
- Never use the Supabase `service_role` key in client code, Server Components rendering user data, or general CRUD paths. Restrict it strictly to audited, server-only operations where RLS cannot apply (with explicit justification).
- Never bypass or weaken RLS policies to fix a bug. Fix the policy or query scope instead.
- Validate every Server Action and Route Handler payload with Zod before touching the database.
- Enforce authorization (role checks) on the server for every privileged mutation, even when UI controls are hidden.
- Do not log or return secrets, tokens, stack traces, or raw database error details to the client.

## Change Checklist

Before completing any task:
- Respect folder boundaries defined in `ARCHITECTURE.md`.
- Follow naming, component, form, and error conventions in `CONVENTIONS.md`.
- Keep changes inside MVP scope defined in `PRODUCT.md`.
- Keep database access aligned with `DATABASE.md`.
- Ensure types, linting, and builds pass with zero errors when code exists.
