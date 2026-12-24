ALTER TABLE public.patient_medical_profiles
  ADD COLUMN IF NOT EXISTS odontogram_map jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.medical_records
  ADD COLUMN IF NOT EXISTS prescription text CHECK (
    prescription IS NULL OR char_length(prescription) <= 2000
  );
