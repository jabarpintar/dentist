ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS crm_tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS crm_notes text CHECK (crm_notes IS NULL OR char_length(crm_notes) <= 500);

CREATE TABLE public.crm_followups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  reason text NOT NULL CHECK (char_length(btrim(reason)) BETWEEN 2 AND 200),
  due_date date NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'contacted', 'booked', 'dismissed')),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  contacted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT crm_followups_patient_fk
    FOREIGN KEY (clinic_id, patient_id)
    REFERENCES public.patients (clinic_id, id)
    ON DELETE CASCADE
);

CREATE INDEX crm_followups_clinic_status_due_idx
  ON public.crm_followups (clinic_id, status, due_date ASC);

CREATE TRIGGER crm_followups_set_updated_at
  BEFORE UPDATE ON public.crm_followups
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.crm_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.crm_followups FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.crm_followups FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_followups TO authenticated;

CREATE POLICY crm_followups_select_clinic_member
  ON public.crm_followups FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY crm_followups_insert_staff
  ON public.crm_followups FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY crm_followups_update_staff
  ON public.crm_followups FOR UPDATE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  )
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY crm_followups_delete_staff
  ON public.crm_followups FOR DELETE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );
