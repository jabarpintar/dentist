CREATE OR REPLACE FUNCTION public.normalize_phone(p_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  WITH cleaned AS (
    SELECT
      btrim(p_phone) AS raw_trimmed,
      regexp_replace(btrim(p_phone), '[^0-9]', '', 'g') AS digits
  )
  SELECT CASE
    WHEN left(raw_trimmed, 1) = '+' THEN '+' || digits
    WHEN left(digits, 2) = '08' THEN '+62' || substr(digits, 2)
    WHEN left(digits, 2) = '62' THEN '+' || digits
    ELSE digits
  END
  FROM cleaned;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_clinic_member(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_clinic_role(uuid, public.clinic_role[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_assigned_doctor(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.doctor_can_manage_override(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.shares_clinic_with_user(uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_clinic_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_clinic_role(uuid, public.clinic_role[]) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_assigned_doctor(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.doctor_can_manage_override(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.shares_clinic_with_user(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_next_available_dates(
  p_slug text,
  p_doctor_id uuid,
  p_service_id uuid,
  p_from_date date DEFAULT NULL,
  p_scan_days integer DEFAULT 21,
  p_limit integer DEFAULT 5
)
RETURNS TABLE (
  available_date date,
  slot_count integer,
  first_slot_starts_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clinic public.clinics%ROWTYPE;
  v_local_today date;
  v_start_date date;
  v_end_date date;
  v_clamped_scan integer;
  v_clamped_limit integer;
  v_candidate date;
  v_count integer;
  v_first timestamptz;
  v_found integer := 0;
BEGIN
  SELECT * INTO v_clinic
  FROM public.clinics c
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  v_local_today := (now() AT TIME ZONE v_clinic.timezone)::date;
  v_start_date := GREATEST(COALESCE(p_from_date, v_local_today), v_local_today);
  v_clamped_scan := LEAST(GREATEST(COALESCE(p_scan_days, 21), 1), 30);
  v_clamped_limit := LEAST(GREATEST(COALESCE(p_limit, 5), 1), 10);
  v_end_date := LEAST(
    v_start_date + (v_clamped_scan - 1),
    v_local_today + v_clinic.max_booking_advance_days
  );

  v_candidate := v_start_date;
  WHILE v_candidate <= v_end_date AND v_found < v_clamped_limit LOOP
    SELECT count(*)::integer, min(s.starts_at)
    INTO v_count, v_first
    FROM public.get_available_slots(v_clinic.slug, p_doctor_id, p_service_id, v_candidate) s;

    IF v_count > 0 THEN
      available_date := v_candidate;
      slot_count := v_count;
      first_slot_starts_at := v_first;
      RETURN NEXT;
      v_found := v_found + 1;
    END IF;

    v_candidate := v_candidate + 1;
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_public_booking(
  p_slug text,
  p_appointment_id uuid,
  p_booking_token text
)
RETURNS TABLE (
  appointment_id uuid,
  status public.appointment_status
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_appointment public.appointments%ROWTYPE;
BEGIN
  SELECT a.* INTO v_appointment
  FROM public.appointments a
  JOIN public.clinics c ON c.id = a.clinic_id
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
    AND a.id = p_appointment_id
    AND a.booking_token = p_booking_token
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking confirmation not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_appointment.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Only pending or confirmed appointments can be cancelled online'
      USING ERRCODE = '22023';
  END IF;

  IF v_appointment.starts_at <= now() + interval '2 hours' THEN
    RAISE EXCEPTION 'Appointments within 2 hours of start time must be cancelled directly with the clinic'
      USING ERRCODE = '22023';
  END IF;

  UPDATE public.appointments
  SET status = 'cancelled'
  WHERE id = v_appointment.id
    AND clinic_id = v_appointment.clinic_id;

  RETURN QUERY SELECT v_appointment.id, 'cancelled'::public.appointment_status;
END;
$$;

REVOKE ALL ON FUNCTION public.get_next_available_dates(text, uuid, uuid, date, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_next_available_dates(text, uuid, uuid, date, integer, integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.cancel_public_booking(text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_public_booking(text, uuid, text) TO anon, authenticated;
