-- Sprint 1: Enforce strict Separation of Duties at PostgreSQL RLS level
-- Doctors focus on clinical care (EMR/Odontogram/Appointments) and cannot read billing invoices or CRM followups.

DROP POLICY IF EXISTS invoices_select_clinic_member ON public.invoices;
CREATE POLICY invoices_select_front_office_and_admin
  ON public.invoices FOR SELECT
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

DROP POLICY IF EXISTS crm_followups_select_clinic_member ON public.crm_followups;
CREATE POLICY crm_followups_select_front_office_and_admin
  ON public.crm_followups FOR SELECT
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );
