CREATE OR REPLACE FUNCTION public.create_clinic_with_admin(
  p_name text,
  p_slug text,
  p_timezone text DEFAULT 'Asia/Jakarta',
  p_phone text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_address text DEFAULT NULL
)
RETURNS TABLE (
  clinic_id uuid,
  slug text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_clinic_id uuid;
  v_slug text := lower(btrim(p_slug));
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.profiles (id)
  VALUES (v_user_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.clinics (name, slug, timezone, phone, email, address)
  VALUES (
    btrim(p_name),
    v_slug,
    btrim(p_timezone),
    nullif(btrim(p_phone), ''),
    nullif(btrim(p_email), ''),
    nullif(btrim(p_address), '')
  )
  RETURNING id INTO v_clinic_id;

  INSERT INTO public.clinic_members (clinic_id, user_id, role, is_active)
  VALUES (v_clinic_id, v_user_id, 'clinic_admin', true);

  RETURN QUERY SELECT v_clinic_id, v_slug;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_public_clinic_by_slug(p_slug text)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  timezone text,
  phone text,
  email text,
  address text,
  description text,
  logo_path text,
  slot_interval_minutes integer,
  min_booking_notice_minutes integer,
  max_booking_advance_days integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.name,
    c.slug,
    c.timezone,
    c.phone,
    c.email,
    c.address,
    c.description,
    c.logo_path,
    c.slot_interval_minutes,
    c.min_booking_notice_minutes,
    c.max_booking_advance_days
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;
$$;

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
    ) ORDER BY d.full_name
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
    ) ORDER BY s.name
  ), '[]'::jsonb)
  INTO v_services
  FROM public.services s
  WHERE s.clinic_id = v_clinic_id
    AND s.is_active = true;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'doctor_id', ds.doctor_id,
      'service_id', ds.service_id
    )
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
        AND tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(cs.slot_start, cs.slot_end, '[)')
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

  v_normalized_phone := public.normalize_phone(p_patient_phone);
  IF char_length(v_normalized_phone) < 6 THEN
    RAISE EXCEPTION 'Invalid patient phone number'
      USING ERRCODE = '22023';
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

CREATE OR REPLACE FUNCTION public.get_public_booking_confirmation(
  p_slug text,
  p_appointment_id uuid,
  p_booking_token text
)
RETURNS TABLE (
  appointment_id uuid,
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
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
    AND a.id = p_appointment_id
    AND a.booking_token = p_booking_token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.create_clinic_with_admin(text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_clinic_with_admin(text, text, text, text, text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.get_public_clinic_by_slug(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_clinic_by_slug(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_public_clinic_catalog(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_clinic_catalog(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_available_slots(text, uuid, uuid, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_available_slots(text, uuid, uuid, date) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.create_public_booking(text, uuid, uuid, timestamptz, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_public_booking(text, uuid, uuid, timestamptz, text, text, text, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_public_booking_confirmation(text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_booking_confirmation(text, uuid, text) TO anon, authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'clinic-assets',
  'clinic-assets',
  true,
  2097152,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY clinic_assets_insert_admin
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'clinic-assets'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin']::public.clinic_role[])
  );

CREATE POLICY clinic_assets_update_admin
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'clinic-assets'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin']::public.clinic_role[])
  )
  WITH CHECK (
    bucket_id = 'clinic-assets'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin']::public.clinic_role[])
  );

CREATE POLICY clinic_assets_delete_admin
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'clinic-assets'
    AND (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    AND public.has_clinic_role(((storage.foldername(name))[1])::uuid, ARRAY['clinic_admin']::public.clinic_role[])
  );
