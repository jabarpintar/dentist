ALTER TABLE public.patients
  ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS patients_user_id_idx
  ON public.patients (user_id)
  WHERE user_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS patients_clinic_user_unique_idx
  ON public.patients (clinic_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.is_reserved_slug(p_slug text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(p_slug) = ANY (ARRAY[
    'api',
    'auth',
    'login',
    'signup',
    'forgot-password',
    'reset-password',
    'onboarding',
    'invite',
    'portal',
    'callback',
    'dashboard',
    'admin',
    'settings',
    'book',
    'booking',
    'static',
    'assets',
    'health',
    'www',
    'app'
  ]);
$$;

CREATE OR REPLACE FUNCTION public.create_public_booking(
  p_slug text,
  p_doctor_id uuid,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_patient_name text,
  p_patient_phone text,
  p_patient_email text DEFAULT NULL,
  p_patient_notes text DEFAULT NULL
)
RETURNS TABLE (
  appointment_id uuid,
  booking_token text,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.appointment_status,
  clinic_slug text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clinic public.clinics%ROWTYPE;
  v_duration_minutes integer;
  v_local_date date;
  v_ends_at timestamptz;
  v_normalized_phone text;
  v_patient_id uuid;
  v_active_upcoming_count integer;
  v_user_id uuid := auth.uid();
  v_appointment public.appointments%ROWTYPE;
BEGIN
  SELECT * INTO v_clinic
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Clinic not found'
      USING ERRCODE = 'P0002';
  END IF;

  SELECT s.duration_minutes INTO v_duration_minutes
  FROM public.doctor_services ds
  JOIN public.doctors d
    ON d.clinic_id = ds.clinic_id AND d.id = ds.doctor_id AND d.is_active = true
  JOIN public.services s
    ON s.clinic_id = ds.clinic_id AND s.id = ds.service_id AND s.is_active = true
  WHERE ds.clinic_id = v_clinic.id
    AND ds.doctor_id = p_doctor_id
    AND ds.service_id = p_service_id
  LIMIT 1;

  IF v_duration_minutes IS NULL THEN
    RAISE EXCEPTION 'Doctor or service unavailable for booking'
      USING ERRCODE = '22023';
  END IF;

  v_normalized_phone := public.normalize_phone(p_patient_phone);
  IF char_length(v_normalized_phone) < 6 THEN
    RAISE EXCEPTION 'Invalid patient phone number'
      USING ERRCODE = '22023';
  END IF;

  SELECT count(*)::integer INTO v_active_upcoming_count
  FROM public.appointments a
  JOIN public.patients p
    ON p.clinic_id = a.clinic_id AND p.id = a.patient_id
  WHERE a.clinic_id = v_clinic.id
    AND p.normalized_phone = v_normalized_phone
    AND a.status IN ('pending', 'confirmed', 'checked_in')
    AND a.starts_at >= now();

  IF v_active_upcoming_count >= 3 THEN
    RAISE EXCEPTION 'Active booking limit reached for this phone number'
      USING ERRCODE = 'P0001';
  END IF;

  v_local_date := (p_starts_at AT TIME ZONE v_clinic.timezone)::date;
  v_ends_at := p_starts_at + make_interval(mins => v_duration_minutes);

  IF NOT EXISTS (
    SELECT 1
    FROM public.get_available_slots(v_clinic.slug, p_doctor_id, p_service_id, v_local_date) s
    WHERE s.starts_at = p_starts_at
      AND s.ends_at = v_ends_at
  ) THEN
    RAISE EXCEPTION 'Selected time slot is no longer available'
      USING ERRCODE = '23P01';
  END IF;

  IF v_user_id IS NOT NULL THEN
    INSERT INTO public.profiles (id, full_name)
    VALUES (v_user_id, left(btrim(p_patient_name), 120))
    ON CONFLICT (id) DO NOTHING;
  END IF;

  SELECT p.id INTO v_patient_id
  FROM public.patients p
  WHERE p.clinic_id = v_clinic.id
    AND p.normalized_phone = v_normalized_phone
  LIMIT 1;

  IF v_patient_id IS NULL THEN
    INSERT INTO public.patients (clinic_id, user_id, full_name, phone, email)
    VALUES (
      v_clinic.id,
      v_user_id,
      btrim(p_patient_name),
      btrim(p_patient_phone),
      nullif(lower(btrim(p_patient_email)), '')
    )
    ON CONFLICT (clinic_id, normalized_phone) DO NOTHING
    RETURNING id INTO v_patient_id;

    IF v_patient_id IS NULL THEN
      SELECT p.id INTO v_patient_id
      FROM public.patients p
      WHERE p.clinic_id = v_clinic.id
        AND p.normalized_phone = v_normalized_phone
      LIMIT 1;
    END IF;
  ELSIF v_user_id IS NOT NULL THEN
    UPDATE public.patients
    SET user_id = v_user_id
    WHERE id = v_patient_id
      AND clinic_id = v_clinic.id
      AND user_id IS NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.patients p2
        WHERE p2.clinic_id = v_clinic.id
          AND p2.user_id = v_user_id
      );
  END IF;

  INSERT INTO public.appointments (
    clinic_id,
    doctor_id,
    service_id,
    patient_id,
    starts_at,
    ends_at,
    status,
    source,
    patient_notes
  )
  VALUES (
    v_clinic.id,
    p_doctor_id,
    p_service_id,
    v_patient_id,
    p_starts_at,
    v_ends_at,
    'pending',
    'public_booking',
    nullif(btrim(p_patient_notes), '')
  )
  RETURNING * INTO v_appointment;

  RETURN QUERY SELECT
    v_appointment.id,
    v_appointment.booking_token,
    v_appointment.starts_at,
    v_appointment.ends_at,
    v_appointment.status,
    v_clinic.slug;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_patient_appointments()
RETURNS TABLE (
  appointment_id uuid,
  booking_token text,
  clinic_name text,
  clinic_slug text,
  clinic_timezone text,
  clinic_address text,
  clinic_phone text,
  doctor_name text,
  service_name text,
  duration_minutes integer,
  patient_name text,
  starts_at timestamptz,
  ends_at timestamptz,
  status public.appointment_status
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.booking_token,
    c.name,
    c.slug,
    c.timezone,
    c.address,
    c.phone,
    d.full_name,
    s.name,
    s.duration_minutes,
    p.full_name,
    a.starts_at,
    a.ends_at,
    a.status
  FROM public.appointments a
  JOIN public.patients p ON p.clinic_id = a.clinic_id AND p.id = a.patient_id
  JOIN public.clinics c ON c.id = a.clinic_id AND c.is_active = true
  JOIN public.doctors d ON d.clinic_id = a.clinic_id AND d.id = a.doctor_id
  JOIN public.services s ON s.clinic_id = a.clinic_id AND s.id = a.service_id
  WHERE auth.uid() IS NOT NULL
    AND (
      p.user_id = auth.uid()
      OR (
        nullif(lower(btrim(auth.jwt() ->> 'email')), '') IS NOT NULL
        AND lower(btrim(p.email)) = lower(btrim(auth.jwt() ->> 'email'))
      )
    )
  ORDER BY a.starts_at DESC
  LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.get_my_patient_appointments() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_patient_appointments() TO authenticated;
