CREATE OR REPLACE FUNCTION public.get_public_booking_reschedule_context(
  p_slug text,
  p_appointment_id uuid,
  p_booking_token text
)
RETURNS TABLE (
  doctor_id uuid,
  service_id uuid,
  max_booking_advance_days integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.doctor_id,
    a.service_id,
    c.max_booking_advance_days
  FROM public.appointments a
  JOIN public.clinics c ON c.id = a.clinic_id
  WHERE c.slug = lower(btrim(p_slug))
    AND c.is_active = true
    AND a.id = p_appointment_id
    AND a.booking_token = p_booking_token
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.reschedule_public_booking(
  p_slug text,
  p_appointment_id uuid,
  p_booking_token text,
  p_new_starts_at timestamptz
)
RETURNS TABLE (
  appointment_id uuid,
  starts_at timestamptz,
  ends_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_appointment public.appointments%ROWTYPE;
  v_clinic public.clinics%ROWTYPE;
  v_duration_minutes integer;
  v_local_date date;
  v_new_ends_at timestamptz;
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

  SELECT * INTO v_clinic
  FROM public.clinics c
  WHERE c.id = v_appointment.clinic_id;

  IF v_appointment.status NOT IN ('pending', 'confirmed') THEN
    RAISE EXCEPTION 'Only pending or confirmed appointments can be rescheduled online'
      USING ERRCODE = '22023';
  END IF;

  IF v_appointment.starts_at <= now() + interval '2 hours' THEN
    RAISE EXCEPTION 'Appointments within 2 hours of start time must be rescheduled directly with the clinic'
      USING ERRCODE = '22023';
  END IF;

  SELECT s.duration_minutes INTO v_duration_minutes
  FROM public.services s
  WHERE s.clinic_id = v_appointment.clinic_id
    AND s.id = v_appointment.service_id
    AND s.is_active = true
  LIMIT 1;

  IF v_duration_minutes IS NULL THEN
    RAISE EXCEPTION 'Service is no longer available for rescheduling'
      USING ERRCODE = '22023';
  END IF;

  v_local_date := (p_new_starts_at AT TIME ZONE v_clinic.timezone)::date;
  v_new_ends_at := p_new_starts_at + make_interval(mins => v_duration_minutes);

  IF NOT EXISTS (
    SELECT 1
    FROM public.get_available_slots(
      v_clinic.slug,
      v_appointment.doctor_id,
      v_appointment.service_id,
      v_local_date
    ) s
    WHERE s.starts_at = p_new_starts_at
      AND s.ends_at = v_new_ends_at
  ) THEN
    RAISE EXCEPTION 'Selected time slot is no longer available'
      USING ERRCODE = '23P01';
  END IF;

  UPDATE public.appointments
  SET starts_at = p_new_starts_at,
      ends_at = v_new_ends_at
  WHERE id = v_appointment.id
    AND clinic_id = v_appointment.clinic_id;

  RETURN QUERY SELECT v_appointment.id, p_new_starts_at, v_new_ends_at;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_booking_reschedule_context(text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_booking_reschedule_context(text, uuid, text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.reschedule_public_booking(text, uuid, text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reschedule_public_booking(text, uuid, text, timestamptz) TO anon, authenticated;

CREATE TABLE public.clinic_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(btrim(email)) BETWEEN 3 AND 254),
  role public.clinic_role NOT NULL,
  invite_token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(24), 'hex'),
  invited_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX clinic_invitations_clinic_pending_idx
  ON public.clinic_invitations (clinic_id, created_at DESC)
  WHERE accepted_at IS NULL;

ALTER TABLE public.clinic_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_invitations FORCE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.clinic_invitations FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.clinic_invitations TO authenticated;

CREATE POLICY clinic_invitations_select_clinic_admin
  ON public.clinic_invitations FOR SELECT
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY clinic_invitations_insert_clinic_admin
  ON public.clinic_invitations FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY clinic_invitations_delete_clinic_admin
  ON public.clinic_invitations FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE OR REPLACE FUNCTION public.get_clinic_invitation_preview(p_token text)
RETURNS TABLE (
  clinic_name text,
  clinic_slug text,
  email text,
  role public.clinic_role,
  expires_at timestamptz,
  is_accepted boolean,
  is_expired boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.name,
    c.slug,
    ci.email,
    ci.role,
    ci.expires_at,
    (ci.accepted_at IS NOT NULL) AS is_accepted,
    (ci.expires_at <= now()) AS is_expired
  FROM public.clinic_invitations ci
  JOIN public.clinics c ON c.id = ci.clinic_id
  WHERE ci.invite_token = btrim(p_token)
    AND c.is_active = true
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.accept_clinic_invitation(p_token text)
RETURNS TABLE (
  clinic_id uuid,
  clinic_slug text,
  role public.clinic_role
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_invite public.clinic_invitations%ROWTYPE;
  v_clinic_slug text;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required'
      USING ERRCODE = '42501';
  END IF;

  SELECT ci.* INTO v_invite
  FROM public.clinic_invitations ci
  JOIN public.clinics c ON c.id = ci.clinic_id
  WHERE ci.invite_token = btrim(p_token)
    AND c.is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_invite.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'This invitation has already been accepted'
      USING ERRCODE = '22023';
  END IF;

  IF v_invite.expires_at <= now() THEN
    RAISE EXCEPTION 'This invitation has expired'
      USING ERRCODE = '22023';
  END IF;

  SELECT c.slug INTO v_clinic_slug
  FROM public.clinics c
  WHERE c.id = v_invite.clinic_id;

  INSERT INTO public.profiles (id)
  VALUES (v_user_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.clinic_members (clinic_id, user_id, role, is_active)
  VALUES (v_invite.clinic_id, v_user_id, v_invite.role, true)
  ON CONFLICT (clinic_id, user_id)
  DO UPDATE SET role = EXCLUDED.role, is_active = true;

  UPDATE public.clinic_invitations
  SET accepted_at = now()
  WHERE id = v_invite.id;

  RETURN QUERY SELECT v_invite.clinic_id, v_clinic_slug, v_invite.role;
END;
$$;

REVOKE ALL ON FUNCTION public.get_clinic_invitation_preview(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_clinic_invitation_preview(text) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.accept_clinic_invitation(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_clinic_invitation(text) TO authenticated;
