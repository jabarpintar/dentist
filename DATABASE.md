# DATABASE.md

PostgreSQL database managed via Supabase (project: `dentist`). Detailed DDL and column definitions live exclusively in `supabase/migrations/` once implementation begins.

## Core Principles

1. **Multi-tenant isolation by default.** Every tenant-owned table includes a non-null `clinic_id` foreign key referencing `clinics(id)`.
2. **RLS everywhere.** Enable Row Level Security on every table in `public`. Start deny-by-default; grant explicit `SELECT`, `INSERT`, `UPDATE`, and `DELETE` policies tied to `auth.uid()` membership and role.
3. **No client-supplied tenant authority.** RLS policies derive permitted `clinic_id` values and roles from `clinic_members` for authenticated staff — never from user-writable metadata.
4. **Prevent double bookings at the database layer.** Enforce slot uniqueness/non-overlap atomically (exclusion constraint or transactional locking inside a database RPC) so concurrent public bookings cannot collide.
5. **Time zone correctness.** Store all instants in UTC (`timestamptz`). Store each clinic's IANA timezone on `clinics` for schedule evaluation and UI rendering. Store recurring weekly rules as local day-of-week + local time ranges.
6. **Soft deactivation over destructive deletion.** Prefer `is_active` flags for clinics, doctors, and services referenced by historical appointments. Preserve appointment history.
7. **Indexing discipline.** Index `clinic_id` as the leading column on composite tenant queries and foreign keys (e.g., `(clinic_id, starts_at)`, `(clinic_id, doctor_id, starts_at)`).
8. **Migrations only.** All schema, index, function, trigger, and RLS changes go through versioned files in `supabase/migrations/`. Never mutate production schema manually via the dashboard.
9. **Generated types.** Regenerate TypeScript database types under `src/types/` after every migration; never hand-edit generated DB types.
10. **Storage isolation.** Keep clinic-uploaded assets (logo, doctor avatars) inside bucket `clinic-assets` under `<clinic_id>/...` with Storage RLS restricting writes to authorized members of that `clinic_id`.
11. **RLS verification.** Cover every tenant-owned table with negative cross-tenant isolation tests under `supabase/tests/` (Tenant A cannot read or mutate Tenant B rows; unauthorized roles cannot perform privileged mutations).

## Core Domain Enums

- **`clinic_role`:** `clinic_admin`, `doctor`, `receptionist`
- **`appointment_status`:** `pending`, `confirmed`, `checked_in`, `completed`, `cancelled`, `no_show`
  - Active slot-blocking statuses: `pending`, `confirmed`, `checked_in`

## Core Tables

Schema details are intentionally deferred until migration phase.

| Table | Scope | Purpose | Primary Relationships | Access Model |
| --- | --- | --- | --- | --- |
| `clinics` | Tenant root | Clinic profile, unique public `slug`, IANA timezone, active flag, settings. Reserved slugs blocked by constraint. | Root for all tenant tables | Public read of safe active clinic fields only; `clinic_admin` updates own clinic. |
| `profiles` | Global (1:1 `auth.users`) | Minimal user identity metadata (display name, avatar path) synced from Auth. | References `auth.users(id)` | Self read/write; co-members read within shared clinic. |
| `clinic_members` | Tenant-scoped | Maps `auth.users` to `clinics` with `clinic_role` and active flag. Source of truth for RBAC and RLS. | `clinic_id -> clinics`, `user_id -> profiles` | Members read own clinic roster; `clinic_admin` manages memberships. |
| `doctors` | Tenant-scoped | Bookable dentist profiles (name, specialty, bio, avatar, active flag). Optionally linked to a `clinic_members` account. | `clinic_id -> clinics`, optional `member_id -> clinic_members` | Public read active doctors for active clinic; `clinic_admin` writes. |
| `services` | Tenant-scoped | Bookable dental services (name, description, duration in minutes, optional informational price, active flag). | `clinic_id -> clinics` | Public read active services for active clinic; `clinic_admin` writes. |
| `doctor_services` | Tenant-scoped | Many-to-many join defining which doctors perform which services. | `clinic_id -> clinics`, `doctor_id -> doctors`, `service_id -> services` | Public read active pairings; `clinic_admin` writes. |
| `doctor_schedules` | Tenant-scoped | Recurring weekly working blocks per doctor (day of week, local start/end time, active flag). | `clinic_id -> clinics`, `doctor_id -> doctors` | Public availability reads via safe RPC/view; `clinic_admin` (and optional policy for `doctor`) writes. |
| `schedule_overrides` | Tenant-scoped | Date-specific exceptions (day off, holiday, custom hours) overriding weekly blocks. | `clinic_id -> clinics`, `doctor_id -> doctors` | Staff read own clinic; `clinic_admin` (and assigned `doctor` for own records) writes. |
| `patients` | Tenant-scoped | Patient contact directory (name, phone, email, optional linked `user_id` for Patient Portal, CRM tags/notes). | `clinic_id -> clinics`, optional `user_id -> profiles` | Staff read/write within clinic only. Never publicly readable. |
| `appointments` | Tenant-scoped | Bookings linking clinic, doctor, service, and patient with UTC start/end range, status, source, and non-guessable confirmation token/ID. | `clinic_id -> clinics`, `doctor_id -> doctors`, `service_id -> services`, `patient_id -> patients` | Staff read/write per role (`doctor` scoped to own appointments, `clinic_admin`/`receptionist` all clinic appointments). Public creation via atomic booking RPC only; confirmation/reschedule/cancel via token/ID RPCs only. |
| `clinic_invitations` | Tenant-scoped | Shareable 7-day staff invite tokens for onboarding additional clinic team members. | `clinic_id -> clinics` | `clinic_admin` manages; invite preview/acceptance via safe RPCs. |
| `patient_medical_profiles` | Tenant-scoped | Clinical baseline per patient (blood type, allergies, medical conditions, medications). | `(clinic_id, patient_id) -> patients` | Strictly `clinic_admin` and `doctor` only. `receptionist` and `anon` blocked by RLS. |
| `medical_records` | Tenant-scoped | SOAP visit notes, FDI tooth numbers, and private attachment paths (`medical-attachments` bucket). | `(clinic_id, patient_id) -> patients`, `(clinic_id, doctor_id) -> doctors` | Strictly `clinic_admin` and `doctor` only. `receptionist` and `anon` blocked by RLS. |
| `medical_record_audit_logs` | Tenant-scoped | Immutable audit log tracking clinical profile and EMR writes. | `clinic_id -> clinics`, `actor_user_id -> profiles` | `clinic_admin` and `doctor` read/insert only. |
| `crm_followups` | Tenant-scoped | Patient recall and post-visit follow-up queue (`pending`, `contacted`, `booked`, `dismissed`). | `(clinic_id, patient_id) -> patients` | `clinic_admin` and `receptionist` full access; `doctor` read-only. |

## Safe Public Booking Boundary

Unauthenticated visitors must never have direct `SELECT` access to `patients` or broad `appointments` rows.
- Slot availability is exposed through a constrained server-side query / RPC returning only open time slots for an active clinic/doctor/service.
- Public booking submission runs through a single atomic server-side RPC or transaction that validates active clinic/doctor/service pairing, verifies slot availability, upserts/creates the clinic-scoped `patients` row, inserts the `appointments` row, and returns a confirmation reference without exposing existing patient records.
