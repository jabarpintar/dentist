CREATE TABLE public.patient_medical_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  blood_type text CHECK (blood_type IS NULL OR blood_type IN ('A', 'B', 'AB', 'O', 'unknown')),
  allergies text CHECK (allergies IS NULL OR char_length(allergies) <= 1000),
  medical_conditions text CHECK (medical_conditions IS NULL OR char_length(medical_conditions) <= 1000),
  current_medications text CHECK (current_medications IS NULL OR char_length(current_medications) <= 1000),
  notes text CHECK (notes IS NULL OR char_length(notes) <= 1000),
  updated_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patient_medical_profiles_unique UNIQUE (clinic_id, patient_id),
  CONSTRAINT patient_medical_profiles_patient_fk
    FOREIGN KEY (clinic_id, patient_id)
    REFERENCES public.patients (clinic_id, id)
    ON DELETE CASCADE
);

CREATE TRIGGER patient_medical_profiles_set_updated_at
  BEFORE UPDATE ON public.patient_medical_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.medical_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  appointment_id uuid,
  doctor_id uuid,
  author_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  visit_date date NOT NULL DEFAULT CURRENT_DATE,
  tooth_numbers text[] NOT NULL DEFAULT '{}',
  subjective text NOT NULL CHECK (char_length(btrim(subjective)) BETWEEN 1 AND 2000),
  objective text CHECK (objective IS NULL OR char_length(objective) <= 2000),
  assessment text NOT NULL CHECK (char_length(btrim(assessment)) BETWEEN 1 AND 2000),
  plan text NOT NULL CHECK (char_length(btrim(plan)) BETWEEN 1 AND 2000),
  attachment_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT medical_records_patient_fk
    FOREIGN KEY (clinic_id, patient_id)
    REFERENCES public.patients (clinic_id, id)
    ON DELETE CASCADE,
  CONSTRAINT medical_records_doctor_fk
    FOREIGN KEY (clinic_id, doctor_id)
    REFERENCES public.doctors (clinic_id, id)
    ON DELETE SET NULL (doctor_id)
);

CREATE INDEX medical_records_clinic_patient_idx
  ON public.medical_records (clinic_id, patient_id, visit_date DESC, created_at DESC);

CREATE TRIGGER medical_records_set_updated_at
  BEFORE UPDATE ON public.medical_records
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.medical_record_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  medical_record_id uuid,
  actor_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action text NOT NULL CHECK (action IN ('profile_updated', 'record_created', 'record_updated')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX medical_record_audit_logs_clinic_patient_idx
  ON public.medical_record_audit_logs (clinic_id, patient_id, created_at DESC);

ALTER TABLE public.patient_medical_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_medical_profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_records FORCE ROW LEVEL SECURITY;
ALTER TABLE public.medical_record_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.medical_record_audit_logs FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.patient_medical_profiles FROM anon, authenticated;
REVOKE ALL ON TABLE public.medical_records FROM anon, authenticated;
REVOKE ALL ON TABLE public.medical_record_audit_logs FROM anon, authenticated;

GRANT SELECT, INSERT, UPDATE ON public.patient_medical_profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.medical_records TO authenticated;
GRANT SELECT, INSERT ON public.medical_record_audit_logs TO authenticated;

CREATE POLICY patient_medical_profiles_select_clinical
  ON public.patient_medical_profiles FOR SELECT
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY patient_medical_profiles_insert_clinical
  ON public.patient_medical_profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY patient_medical_profiles_update_clinical
  ON public.patient_medical_profiles FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY medical_records_select_clinical
  ON public.medical_records FOR SELECT
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY medical_records_insert_clinical
  ON public.medical_records FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY medical_records_update_clinical
  ON public.medical_records FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY medical_record_audit_logs_select_clinical
  ON public.medical_record_audit_logs FOR SELECT
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[]));

CREATE POLICY medical_record_audit_logs_insert_clinical
  ON public.medical_record_audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (
    actor_user_id = auth.uid()
    AND public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'doctor']::public.clinic_role[])
  );

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'medical-attachments',
  'medical-attachments',
  false,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY medical_attachments_select_clinical
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'medical-attachments'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin', 'doctor']::public.clinic_role[])
  );

CREATE POLICY medical_attachments_insert_clinical
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'medical-attachments'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin', 'doctor']::public.clinic_role[])
  );

CREATE POLICY medical_attachments_delete_clinical
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'medical-attachments'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin', 'doctor']::public.clinic_role[])
  );
