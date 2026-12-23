# PRODUCT.md

## Overview

`dentist` is a multi-tenant SaaS booking platform for dental clinics. Each clinic receives an isolated workspace to manage doctors, schedules, services, and appointments, plus a public booking page accessible via its unique slug.

- **Project name:** `dentist`
- **GitHub repo:** `dentist`
- **Supabase project:** `dentist`
- **Scope:** MVP only

## Target Users & Roles

All roles are scoped per clinic via clinic membership.

| Role | Capabilities |
| --- | --- |
| `clinic_admin` | Full control within the clinic: clinic settings & slug, staff invites/roles, doctors, services, schedules, schedule overrides, patients, and all appointments. |
| `doctor` | View assigned schedule, manage own availability overrides (if enabled by clinic policy), view own patients' basic contact details, view and update status of own appointments. |
| `receptionist` | Manage all clinic appointments (create, confirm, reschedule, cancel, check in, mark no-show/completed), manage patient booking profiles, view doctors, services, and schedules. Cannot manage clinic settings, billing, or staff roles. |
| Patient (public, unauthenticated) | Visit `/{slug}`, browse active doctors and services, pick an available slot, submit a booking request, and view booking confirmation via tokenized/unpredictable appointment reference. |

## MVP Features

1. **Multi-tenant clinic workspace**
   - Clinic onboarding (creates clinic, unique `slug`, and initial `clinic_admin`).
   - Strict data isolation per clinic (`clinic_id` + RLS).
   - Clinic profile settings (name, slug, timezone, address, contact info, active status, logo).

2. **Public booking page per clinic slug**
   - Accessible at `/{slug}` for active clinics.
   - Displays clinic profile, active services (duration), and active doctors.
   - Computes real-time available time slots from doctor weekly schedules, overrides, and existing active appointments in the clinic timezone.
   - Booking form capturing service, doctor, date/time slot, and patient contact details (name, phone, optional email/notes).
   - Confirmation view at `/{slug}/booking/{appointmentId}` using a non-sequential UUID or booking token.

3. **Doctor & service management**
   - Create, edit, activate/deactivate doctors (optional link to a staff user account).
   - Create, edit, activate/deactivate services with duration in minutes (and optional display price as informational text only — no payment processing).
   - Assign which doctors perform which services.

4. **Doctor schedule management**
   - Recurring weekly working hours per doctor (supporting multiple blocks per day).
   - Date-specific overrides (days off, holidays, adjusted hours).
   - Slot calculation respects clinic timezone, service duration, and prevents overlapping active bookings.

5. **Appointment management**
   - Dashboard list and calendar/day views with filters (date, doctor, status).
   - Manual appointment creation (walk-in or phone bookings) by `clinic_admin` or `receptionist`.
   - Status lifecycle: `pending` -> `confirmed` -> `checked_in` -> `completed`, plus `cancelled` and `no_show`.
   - Rescheduling with slot conflict validation.

6. **Basic staff & patient records**
   - Staff membership list with role assignment (`clinic_admin`, `doctor`, `receptionist`).
   - Basic patient contact directory scoped per clinic (name, phone, email, basic booking history). No clinical data.

## Out of Scope (Non-MVP)

The following are explicitly excluded from MVP:
- Online payments, invoicing, deposits, refunds, or insurance claims
- Electronic medical records (EMR), odontograms, diagnoses, prescriptions, X-rays, or clinical notes
- WhatsApp, SMS, or automated messaging workflows (email confirmation optional post-MVP)
- Multi-branch / franchise hierarchies within a single tenant
- Inventory, lab orders, or pharmacy management
- Patient accounts / patient portal login
- Native mobile apps
- Public clinic marketplace / cross-clinic search directory
- SaaS subscription billing / metering (managed manually during MVP)
