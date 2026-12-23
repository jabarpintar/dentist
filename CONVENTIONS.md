# CONVENTIONS.md

## Naming

| Artifact | Convention | Example |
| --- | --- | --- |
| Directories | `kebab-case` | `schedule-overrides/`, `forgot-password/` |
| Files (non-component) | `kebab-case.ts` | `create-appointment.ts`, `slot-calculator.ts` |
| React components | `PascalCase.tsx` (or `kebab-case.tsx` if matching shadcn/ui under `components/ui/`) | `AppointmentTable.tsx`, `components/ui/button.tsx` |
| Component exports | Named exports (default export only where Next.js requires it: `page.tsx`, `layout.tsx`, `error.tsx`, `loading.tsx`, `not-found.tsx`) | `export function AppointmentForm()` |
| Server Actions | Verb-first `camelCase` ending in `Action` | `createAppointmentAction` |
| Queries (read functions) | `get*` / `list*` `camelCase` in `queries/` | `listAppointments`, `getClinicBySlug` |
| Zod schemas | `camelCase` ending in `Schema` | `createAppointmentSchema` |
| Inferred types | `PascalCase` from `z.infer` or DB types | `CreateAppointmentInput`, `AppointmentStatus` |
| Database tables/columns | `snake_case`, plural table names | `clinic_members`, `doctor_schedules`, `clinic_id` |
| RLS policies | `<table_name>_<operation>_<scope>` | `appointments_select_clinic_member` |
| Environment variables | `SCREAMING_SNAKE_CASE` | `NEXT_PUBLIC_SUPABASE_URL` |
| Imports | Path alias `@/*` for `src/*`; avoid deep relative paths (`../../../`) | `import { db } from "@/lib/supabase/server"` |

## Server vs Client Components

Default to **Server Components**.

Use a **Server Component** for:
- Data fetching, tenant resolution, auth/role checks
- Layout shells, tables/lists displaying server data, SEO metadata
- Passing serialized plain objects to client leaves

Use a **Client Component** (`"use client"`) only for:
- Forms (React Hook Form)
- Interactive dialogs, drawers, dropdowns, date pickers, calendar controls
- Local UI state (`useState`, `useReducer`), effects, or browser APIs

Rules:
- Keep `"use client"` at the lowest possible leaf component — never mark `page.tsx` or `layout.tsx` as a Client Component.
- Pass initial data and callbacks/Server Actions down from Server Components rather than fetching on mount in `useEffect`.
- Never import server-only modules (`next/headers`, `lib/supabase/server.ts`, service-role helpers) into Client Components. Mark server-only helpers with `import "server-only"`.
- Pass only minimal, serializable props across the Server -> Client boundary.

## Form Handling

All forms use **React Hook Form** + **Zod** (`@hookform/resolvers/zod`) + **shadcn/ui** form primitives.

1. Define the Zod schema once in `src/features/<domain>/schemas/` so both client validation and the Server Action share the exact contract.
2. Derive form value types with `z.infer<typeof schema>`.
3. Handle submission via the feature's Server Action (`actions/`), disabling submit and displaying a pending state during flight (`useTransition` or `formState.isSubmitting`).
4. Map Server Action `fieldErrors` back to RHF using `form.setError()`, and display top-level failures inline (never via `alert()`).
5. Always re-validate input with the same Zod schema inside the Server Action; client validation is UX only.
6. Use explicit labels, accessible error messages, and sensible input types (`type="tel"`, `type="email"`, `autoComplete`).
7. Reset or redirect only after confirmed server success.

## Error Handling

### Server Actions (`ActionResult<T>`)

Expected validation, authorization, conflict, and domain errors return a discriminated union — do not throw them for normal control flow:

```ts
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | {
      ok: false;
      code:
        | "VALIDATION_ERROR"
        | "UNAUTHORIZED"
        | "FORBIDDEN"
        | "NOT_FOUND"
        | "CONFLICT"
        | "RATE_LIMITED"
        | "INTERNAL_ERROR";
      message: string;
      fieldErrors?: Record<string, string[]>;
    };
```

### Error Rules

- Map known PostgreSQL / Supabase error codes (e.g., `23505` unique violation, `23P01` exclusion violation, `42501` insufficient privilege) to safe, user-facing `ActionResult` codes and messages.
- Never return raw database messages, SQL details, stack traces, or internal identifiers to the client.
- Log unexpected server errors with contextual metadata (`action`, `clinicId`, `userId`, `errorCode`) — never log passwords, tokens, or full PII payloads.
- Use Next.js App Router boundaries for unexpected render failures:
  - `error.tsx` per route group (`(dashboard)`, `(public)`) with recovery trigger.
  - `not-found.tsx` for missing/inactive clinic slugs or records.
  - `loading.tsx` only where streaming provides meaningful UX benefit.
- Never silently swallow errors with empty `catch {}` blocks.

## TypeScript & Code Style

- `strict: true`, `noUncheckedIndexedAccess: true`.
- No `any`, no `@ts-ignore`, no non-null assertions (`!`) on unvalidated data.
- Prefer explicit return types on exported actions and query functions.
- Keep feature slices independent; share common logic via `src/lib/` or `src/components/shared/`, not cross-importing internal files between unrelated features.
