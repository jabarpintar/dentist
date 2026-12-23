ALTER TABLE public.clinics
  ADD COLUMN IF NOT EXISTS buffer_minutes integer NOT NULL DEFAULT 0
  CHECK (buffer_minutes BETWEEN 0 AND 60);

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

CREATE OR REPLACE FUNCTION public.get_available_slots(
  p_slug text,
  p_doctor_id uuid,
  p_service_id uuid,
  p_date date
)
RETURNS TABLE (
  starts_at timestamptz,
  ends_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clinic public.clinics%ROWTYPE;
  v_duration_minutes integer;
  v_local_today date;
  v_dow smallint;
  v_has_day_off boolean;
  v_has_custom_override boolean;
  v_earliest_allowed timestamptz;
BEGIN
  SELECT * INTO v_clinic
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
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
    RETURN;
  END IF;

  v_local_today := (now() AT TIME ZONE v_clinic.timezone)::date;
  IF p_date < v_local_today OR p_date > (v_local_today + v_clinic.max_booking_advance_days) THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.schedule_overrides so
    WHERE so.clinic_id = v_clinic.id
      AND so.doctor_id = p_doctor_id
      AND so.override_date = p_date
      AND so.is_day_off = true
  ) INTO v_has_day_off;

  IF v_has_day_off THEN
    RETURN;
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.schedule_overrides so
    WHERE so.clinic_id = v_clinic.id
      AND so.doctor_id = p_doctor_id
      AND so.override_date = p_date
      AND so.is_day_off = false
  ) INTO v_has_custom_override;

  v_dow := EXTRACT(DOW FROM p_date)::smallint;
  v_earliest_allowed := now() + make_interval(mins => v_clinic.min_booking_notice_minutes);

  RETURN QUERY
  WITH work_windows AS (
    SELECT so.start_time, so.end_time
    FROM public.schedule_overrides so
    WHERE v_has_custom_override
      AND so.clinic_id = v_clinic.id
      AND so.doctor_id = p_doctor_id
      AND so.override_date = p_date
      AND so.is_day_off = false
    UNION ALL
    SELECT ds.start_time, ds.end_time
    FROM public.doctor_schedules ds
    WHERE NOT v_has_custom_override
      AND ds.clinic_id = v_clinic.id
      AND ds.doctor_id = p_doctor_id
      AND ds.day_of_week = v_dow
      AND ds.is_active = true
  ),
  candidate_slots AS (
    SELECT
      slot_start,
      slot_start + make_interval(mins => v_duration_minutes) AS slot_end,
      (p_date + w.end_time) AT TIME ZONE v_clinic.timezone AS window_end
    FROM work_windows w
    CROSS JOIN LATERAL generate_series(
      (p_date + w.start_time) AT TIME ZONE v_clinic.timezone,
      ((p_date + w.end_time) AT TIME ZONE v_clinic.timezone) - make_interval(mins => v_duration_minutes),
      make_interval(mins => v_clinic.slot_interval_minutes)
    ) AS slot_start
  )
  SELECT cs.slot_start, cs.slot_end
  FROM candidate_slots cs
  WHERE cs.slot_end <= cs.window_end
    AND cs.slot_start >= v_earliest_allowed
    AND NOT EXISTS (
      SELECT 1
      FROM public.appointments a
      WHERE a.clinic_id = v_clinic.id
        AND a.doctor_id = p_doctor_id
        AND a.status IN ('pending', 'confirmed', 'checked_in')
        AND tstzrange(
              a.starts_at,
              a.ends_at + make_interval(mins => v_clinic.buffer_minutes),
              '[)'
            ) && tstzrange(
              cs.slot_start,
              cs.slot_end + make_interval(mins => v_clinic.buffer_minutes),
              '[)'
            )
    )
  ORDER BY cs.slot_start;
END;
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

  SELECT p.id INTO v_patient_id
  FROM public.patients p
  WHERE p.clinic_id = v_clinic.id
    AND p.normalized_phone = v_normalized_phone
  LIMIT 1;

  IF v_patient_id IS NULL THEN
    INSERT INTO public.patients (clinic_id, full_name, phone, email)
    VALUES (
      v_clinic.id,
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
