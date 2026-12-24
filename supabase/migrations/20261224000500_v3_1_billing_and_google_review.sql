ALTER TABLE public.clinics
  ADD COLUMN IF NOT EXISTS google_review_url text CHECK (
    google_review_url IS NULL OR char_length(btrim(google_review_url)) <= 500
  );

CREATE TABLE public.invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  patient_id uuid NOT NULL,
  appointment_id uuid,
  invoice_number text NOT NULL CHECK (char_length(btrim(invoice_number)) BETWEEN 3 AND 64),
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal_amount numeric(12, 2) NOT NULL CHECK (subtotal_amount >= 0),
  discount_amount numeric(12, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total_amount numeric(12, 2) NOT NULL CHECK (total_amount >= 0),
  currency char(3) NOT NULL DEFAULT 'IDR' CHECK (currency ~ '^[A-Z]{3}$'),
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid', 'paid', 'void')),
  payment_method text CHECK (
    payment_method IS NULL OR payment_method IN ('cash', 'qris', 'transfer', 'card')
  ),
  paid_at timestamptz,
  notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
  created_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT invoices_clinic_number_unique UNIQUE (clinic_id, invoice_number),
  CONSTRAINT invoices_patient_fk
    FOREIGN KEY (clinic_id, patient_id)
    REFERENCES public.patients (clinic_id, id)
    ON DELETE RESTRICT
);

CREATE INDEX invoices_clinic_created_idx
  ON public.invoices (clinic_id, created_at DESC);

CREATE INDEX invoices_clinic_status_idx
  ON public.invoices (clinic_id, status);

CREATE TRIGGER invoices_set_updated_at
  BEFORE UPDATE ON public.invoices
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invoices FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.invoices TO authenticated;

CREATE POLICY invoices_select_clinic_member
  ON public.invoices FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY invoices_insert_staff
  ON public.invoices FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY invoices_update_staff
  ON public.invoices FOR UPDATE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  )
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY invoices_delete_clinic_admin
  ON public.invoices FOR DELETE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
  );
