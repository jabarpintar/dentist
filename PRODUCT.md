# PRODUCT.md

## Overview

`dentist` is a multi-tenant SaaS booking platform for dental clinics. Each clinic receives an isolated workspace to manage doctors, schedules, services, and appointments, plus a public booking page accessible via its unique slug.

- **Project name:** `dentist`
- **GitHub repo:** `dentist`
- **Supabase project:** `dentist`
- **Scope:** MVP + V2 Expansion (Role Dashboards, Patient Portal, Basic Dental EMR, Dental CRM)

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
   - Staff membership list with role assignment (`clinic_admin`, `doctor`, `receptionist`) and shareable staff invitation links (`/invite/{token}`).
   - Basic patient contact directory scoped per clinic (name, phone, email, basic booking history).

## V2 Features (Implemented)

7. **Role-based dashboards & Indonesian casual-formal UX**
   - Tailored `/dashboard` views for `clinic_admin` (KPIs & readiness), `doctor` (today's personal queue & quick check-in/complete), and `receptionist` (front-desk confirmation & arrival board with 1-click WhatsApp reminders).
8. **Hybrid Guest + Google OAuth Patient Portal (`/portal`)**
   - Optional Gmail sign-in on `/{slug}/book` for autofill and automatic history linking while keeping guest booking frictionless.
   - `/portal` displays upcoming appointments (calendar export, self-service reschedule/cancel) and past visit history (1-click re-booking).
9. **Basic Dental EMR & FDI Odontogram (`/dashboard/patients/[patientId]`)**
   - Clinic-scoped patient medical profiles (blood type, allergies, medical conditions, medications), SOAP visit notes, interactive 32-tooth FDI odontogram picker, private attachments (`medical-attachments` bucket with short-lived Signed URLs), and immutable audit logs.
   - Strictly restricted via RLS to `clinic_admin` and `doctor` (`receptionist` and `anon` have zero access).
10. **Dental CRM & Patient Retention (`/dashboard/crm`)**
    - Automatic patient segmentation (New, Regular, Needs Recall >6 months, No-Show Risk), preference tags, recall follow-up queue, and 1-click WhatsApp recall messaging (`wa.me`).
11. **Operational Hardening**
    - Configurable sterilization `buffer_minutes` between appointments, anti-spam cap (max 3 active upcoming bookings per phone per clinic), Next Available Dates quick-pick, and 1-click starter dental services preset.

## Out of Scope (Future Phases)

The following remain excluded:
- Online payments, invoicing, deposits, refunds, or insurance claims
- Automated paid WhatsApp Business API / SMS broadcast gateways (currently 1-click `wa.me`)
- Multi-branch / franchise hierarchies within a single tenant
- Inventory, lab orders, or pharmacy management
- Native mobile apps
- Public clinic marketplace / cross-clinic search directory
- SaaS subscription billing / metering
