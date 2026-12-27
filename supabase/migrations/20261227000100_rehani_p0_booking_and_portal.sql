-- Rehani Dental Boutique P0: deterministic catalog, short booking code, idempotency,
-- explicit consent timestamps, rate-limited booking-code lookup, legal reserved slugs.
-- Apply this migration to the production Supabase project: hvxixhrkibsvhglazott.

-- 1. Extend public.appointments with non-sequential short booking code, idempotency key, and consent fields.
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS booking_code text,
  ADD COLUMN IF NOT EXISTS idempotency_key text,
  ADD COLUMN IF NOT EXISTS privacy_consent_at timestamptz,
  ADD COLUMN IF NOT EXISTS whatsapp_reminder_consent boolean NOT NULL DEFAULT false;

UPDATE public.appointments
SET booking_code = 'RHB-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6))
WHERE booking_code IS NULL;

ALTER TABLE public.appointments
  ALTER COLUMN booking_code SET DEFAULT ('RHB-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6))),
  ALTER COLUMN booking_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS appointments_clinic_booking_code_unique_idx
  ON public.appointments (clinic_id, booking_code);

CREATE UNIQUE INDEX IF NOT EXISTS appointments_clinic_idempotency_key_unique_idx
  ON public.appointments (clinic_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- 2. Rate-limit table for unauthenticated booking-code lookups (only accessed by SECURITY DEFINER RPC).
CREATE TABLE IF NOT EXISTS public.public_lookup_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  normalized_phone text NOT NULL,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS public_lookup_attempts_clinic_phone_time_idx
  ON public.public_lookup_attempts (clinic_id, normalized_phone, attempted_at DESC);

ALTER TABLE public.public_lookup_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.public_lookup_attempts FORCE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.public_lookup_attempts FROM PUBLIC, anon, authenticated;

-- 3. Reserve new legal page slugs so tenant slugs cannot collide.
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
    'privasi',
    'syarat-booking',
    'kebijakan-pembatalan',
    'static',
    'assets',
    'health',
    'www',
    'app'
  ]);
$$;

-- 4. Deterministic tie-breaker ordering on public catalog RPC.
CREATE OR REPLACE FUNCTION public.get_public_clinic_catalog(p_slug text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clinic_id uuid;
  v_doctors jsonb;
  v_services jsonb;
  v_doctor_services jsonb;
BEGIN
  SELECT c.id INTO v_clinic_id
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF v_clinic_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', d.id,
      'full_name', d.full_name,
      'specialty', d.specialty,
      'bio', d.bio,
      'avatar_path', d.avatar_path
    ) ORDER BY d.full_name ASC, d.id ASC
  ), '[]'::jsonb)
  INTO v_doctors
  FROM public.doctors d
  WHERE d.clinic_id = v_clinic_id
    AND d.is_active = true;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'name', s.name,
      'description', s.description,
      'duration_minutes', s.duration_minutes,
      'display_price_amount', s.display_price_amount,
      'display_price_currency', s.display_price_currency
    ) ORDER BY s.name ASC, s.id ASC
  ), '[]'::jsonb)
  INTO v_services
  FROM public.services s
  WHERE s.clinic_id = v_clinic_id
    AND s.is_active = true;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'doctor_id', ds.doctor_id,
      'service_id', ds.service_id
    ) ORDER BY ds.doctor_id ASC, ds.service_id ASC
  ), '[]'::jsonb)
  INTO v_doctor_services
  FROM public.doctor_services ds
  JOIN public.doctors d
    ON d.clinic_id = ds.clinic_id AND d.id = ds.doctor_id AND d.is_active = true
  JOIN public.services s
    ON s.clinic_id = ds.clinic_id AND s.id = ds.service_id AND s.is_active = true
  WHERE ds.clinic_id = v_clinic_id;

  RETURN jsonb_build_object(
    'doctors', v_doctors,
    'services', v_services,
    'doctor_services', v_doctor_services
  );
END;
$$;

-- 5. Booking v2 RPC supporting "Semua dokter" (p_doctor_id IS NULL), idempotency key,
-- explicit consent flags, and short booking code output.
CREATE OR REPLACE FUNCTION public.create_public_booking_v2(
  p_slug text,
  p_service_id uuid,
  p_starts_at timestamptz,
  p_patient_name text,
  p_patient_phone text,
  p_doctor_id uuid DEFAULT NULL,
  p_patient_email text DEFAULT NULL,
  p_patient_notes text DEFAULT NULL,
  p_idempotency_key text DEFAULT NULL,
  p_privacy_consent boolean DEFAULT false,
  p_whatsapp_reminder_consent boolean DEFAULT false
)
RETURNS TABLE (
  appointment_id uuid,
  booking_code text,
  booking_token text,
  doctor_id uuid,
  doctor_name text,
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
  v_clean_idem text := nullif(btrim(p_idempotency_key), '');
  v_resolved_doctor_id uuid;
  v_resolved_doctor_name text;
  v_existing RECORD;
  v_appointment public.appointments%ROWTYPE;
BEGIN
  IF COALESCE(p_privacy_consent, false) IS NOT TRUE THEN
    RAISE EXCEPTION 'Privacy and booking terms consent is required'
      USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_clinic
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Clinic not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_clean_idem IS NOT NULL THEN
    SELECT
      a.id,
      a.booking_code,
      a.booking_token,
      a.doctor_id,
      d.full_name AS doctor_name,
      a.starts_at,
      a.ends_at,
      a.status
    INTO v_existing
    FROM public.appointments a
    JOIN public.doctors d ON d.clinic_id = a.clinic_id AND d.id = a.doctor_id
    WHERE a.clinic_id = v_clinic.id
      AND a.idempotency_key = v_clean_idem
    LIMIT 1;

    IF FOUND THEN
      RETURN QUERY SELECT
        v_existing.id,
        v_existing.booking_code,
        v_existing.booking_token,
        v_existing.doctor_id,
        v_existing.doctor_name,
        v_existing.starts_at,
        v_existing.ends_at,
        v_existing.status,
        v_clinic.slug;
      RETURN;
    END IF;
  END IF;

  v_normalized_phone := public.normalize_phone(p_patient_phone);
  IF char_length(v_normalized_phone) < 10 THEN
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

  IF p_doctor_id IS NOT NULL THEN
    SELECT d.id, d.full_name, s.duration_minutes
    INTO v_resolved_doctor_id, v_resolved_doctor_name, v_duration_minutes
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

    v_ends_at := p_starts_at + make_interval(mins => v_duration_minutes);

    IF NOT EXISTS (
      SELECT 1
      FROM public.get_available_slots(v_clinic.slug, v_resolved_doctor_id, p_service_id, v_local_date) s
      WHERE s.starts_at = p_starts_at
        AND s.ends_at = v_ends_at
    ) THEN
      RAISE EXCEPTION 'Selected time slot is no longer available'
        USING ERRCODE = '23P01';
    END IF;
  ELSE
    SELECT s.duration_minutes INTO v_duration_minutes
    FROM public.services s
    WHERE s.clinic_id = v_clinic.id
      AND s.id = p_service_id
      AND s.is_active = true
    LIMIT 1;

    IF v_duration_minutes IS NULL THEN
      RAISE EXCEPTION 'Service unavailable for booking'
        USING ERRCODE = '22023';
    END IF;

    v_ends_at := p_starts_at + make_interval(mins => v_duration_minutes);

    SELECT d.id, d.full_name
    INTO v_resolved_doctor_id, v_resolved_doctor_name
    FROM public.doctor_services ds
    JOIN public.doctors d
      ON d.clinic_id = ds.clinic_id AND d.id = ds.doctor_id AND d.is_active = true
    WHERE ds.clinic_id = v_clinic.id
      AND ds.service_id = p_service_id
      AND EXISTS (
        SELECT 1
        FROM public.get_available_slots(v_clinic.slug, d.id, p_service_id, v_local_date) sl
        WHERE sl.starts_at = p_starts_at
          AND sl.ends_at = v_ends_at
      )
    ORDER BY d.full_name ASC, d.id ASC
    LIMIT 1;

    IF v_resolved_doctor_id IS NULL THEN
      RAISE EXCEPTION 'Selected time slot is no longer available'
        USING ERRCODE = '23P01';
    END IF;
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
    patient_notes,
    idempotency_key,
    privacy_consent_at,
    whatsapp_reminder_consent
  )
  VALUES (
    v_clinic.id,
    v_resolved_doctor_id,
    p_service_id,
    v_patient_id,
    p_starts_at,
    v_ends_at,
    'pending',
    'public_booking',
    nullif(btrim(p_patient_notes), ''),
    v_clean_idem,
    now(),
    COALESCE(p_whatsapp_reminder_consent, false)
  )
  RETURNING * INTO v_appointment;

  RETURN QUERY SELECT
    v_appointment.id,
    v_appointment.booking_code,
    v_appointment.booking_token,
    v_resolved_doctor_id,
    v_resolved_doctor_name,
    v_appointment.starts_at,
    v_appointment.ends_at,
    v_appointment.status,
    v_clinic.slug;
END;
$$;

REVOKE ALL ON FUNCTION public.create_public_booking_v2(text, uuid, timestamptz, text, text, uuid, text, text, text, boolean, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_public_booking_v2(text, uuid, timestamptz, text, text, uuid, text, text, text, boolean, boolean) TO anon, authenticated;

-- 6. Rate-limited unauthenticated lookup by short booking code + normalized WhatsApp number.
CREATE OR REPLACE FUNCTION public.lookup_public_booking_by_code(
  p_slug text,
  p_booking_code text,
  p_patient_phone text
)
RETURNS TABLE (
  appointment_id uuid,
  booking_code text,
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
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clinic_id uuid;
  v_normalized_phone text;
  v_clean_code text;
  v_recent_failures integer;
  v_found_count integer := 0;
BEGIN
  SELECT c.id INTO v_clinic_id
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF v_clinic_id IS NULL THEN
    RETURN;
  END IF;

  v_normalized_phone := public.normalize_phone(p_patient_phone);
  v_clean_code := upper(btrim(p_booking_code));

  IF char_length(v_normalized_phone) < 10 OR char_length(v_clean_code) < 4 THEN
    RETURN;
  END IF;

  SELECT count(*)::integer INTO v_recent_failures
  FROM public.public_lookup_attempts la
  WHERE la.clinic_id = v_clinic_id
    AND la.normalized_phone = v_normalized_phone
    AND la.attempted_at >= now() - interval '15 minutes';

  IF v_recent_failures >= 8 THEN
    RAISE EXCEPTION 'Too many failed lookup attempts'
      USING ERRCODE = 'P0001';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.booking_code,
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
  JOIN public.clinics c ON c.id = a.clinic_id
  JOIN public.doctors d ON d.clinic_id = a.clinic_id AND d.id = a.doctor_id
  JOIN public.services s ON s.clinic_id = a.clinic_id AND s.id = a.service_id
  JOIN public.patients p ON p.clinic_id = a.clinic_id AND p.id = a.patient_id
  WHERE a.clinic_id = v_clinic_id
    AND upper(a.booking_code) = v_clean_code
    AND p.normalized_phone = v_normalized_phone
  LIMIT 1;

  GET DIAGNOSTICS v_found_count = ROW_COUNT;

  IF v_found_count = 0 THEN
    INSERT INTO public.public_lookup_attempts (clinic_id, normalized_phone)
    VALUES (v_clinic_id, v_normalized_phone);
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_public_booking_by_code(text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.lookup_public_booking_by_code(text, text, text) TO anon, authenticated;

-- 7. Remove unproven "real-time" wording from Rehani public clinic description.
UPDATE public.clinics
SET description = 'Elegance, Care, and Sincerity. Klinik gigi butik di Gunungpuyuh, Kota Sukabumi dengan suasana lounge hangat, free coffee & snack, ramah anak, serta booking online tanpa antre manual.'
WHERE slug = 'rehani-dental-boutique';
