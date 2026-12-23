CREATE OR REPLACE FUNCTION public.is_clinic_member(p_clinic_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.clinic_members cm
    WHERE cm.clinic_id = p_clinic_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.has_clinic_role(
  p_clinic_id uuid,
  p_roles public.clinic_role[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.clinic_members cm
    WHERE cm.clinic_id = p_clinic_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND cm.role = ANY (p_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.is_assigned_doctor(
  p_clinic_id uuid,
  p_doctor_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.doctors d
    JOIN public.clinic_members cm
      ON cm.clinic_id = d.clinic_id
      AND cm.id = d.member_id
    WHERE d.clinic_id = p_clinic_id
      AND d.id = p_doctor_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND cm.role = 'doctor'
  );
$$;

CREATE OR REPLACE FUNCTION public.doctor_can_manage_override(
  p_clinic_id uuid,
  p_doctor_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.clinics c
    WHERE c.id = p_clinic_id
      AND c.doctor_can_manage_own_overrides = true
      AND public.is_assigned_doctor(p_clinic_id, p_doctor_id)
  );
$$;

CREATE OR REPLACE FUNCTION public.shares_clinic_with_user(p_target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.clinic_members self_cm
    JOIN public.clinic_members other_cm
      ON other_cm.clinic_id = self_cm.clinic_id
    WHERE self_cm.user_id = auth.uid()
      AND self_cm.is_active = true
      AND other_cm.user_id = p_target_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.prevent_last_clinic_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_was_active_admin boolean;
  v_still_active_admin boolean;
  v_other_active_admins integer;
BEGIN
  v_was_active_admin := (OLD.role = 'clinic_admin' AND OLD.is_active = true);
  IF NOT v_was_active_admin THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'UPDATE' THEN
    v_still_active_admin := (NEW.role = 'clinic_admin' AND NEW.is_active = true);
    IF v_still_active_admin THEN
      RETURN NEW;
    END IF;
  END IF;

  SELECT count(*) INTO v_other_active_admins
  FROM public.clinic_members cm
  WHERE cm.clinic_id = OLD.clinic_id
    AND cm.id <> OLD.id
    AND cm.role = 'clinic_admin'
    AND cm.is_active = true;

  IF v_other_active_admins = 0 THEN
    RAISE EXCEPTION 'Cannot remove or demote the last active clinic_admin'
      USING ERRCODE = '23514';
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER clinic_members_keep_last_admin
  BEFORE UPDATE OR DELETE ON public.clinic_members
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_last_clinic_admin_removal();

CREATE OR REPLACE FUNCTION public.restrict_doctor_appointment_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.has_clinic_role(OLD.clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[]) THEN
    RETURN NEW;
  END IF;

  IF public.is_assigned_doctor(OLD.clinic_id, OLD.doctor_id) THEN
    IF NEW.clinic_id <> OLD.clinic_id
      OR NEW.doctor_id <> OLD.doctor_id
      OR NEW.service_id <> OLD.service_id
      OR NEW.patient_id <> OLD.patient_id
      OR NEW.starts_at <> OLD.starts_at
      OR NEW.ends_at <> OLD.ends_at
      OR NEW.source <> OLD.source
      OR NEW.booking_token <> OLD.booking_token
      OR NEW.created_by_user_id IS DISTINCT FROM OLD.created_by_user_id
    THEN
      RAISE EXCEPTION 'Doctors may only update appointment status and notes'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER appointments_restrict_doctor_update
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.restrict_doctor_appointment_update();

ALTER TABLE public.clinics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinics FORCE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clinic_members FORCE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors FORCE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services FORCE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_services FORCE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctor_schedules FORCE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_overrides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.schedule_overrides FORCE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients FORCE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments FORCE ROW LEVEL SECURITY;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;

GRANT SELECT, UPDATE ON public.clinics TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clinic_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doctors TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.services TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.doctor_services TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.doctor_schedules TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.schedule_overrides TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.appointments TO authenticated;

CREATE POLICY clinics_select_clinic_member
  ON public.clinics FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(id));

CREATE POLICY clinics_update_clinic_admin
  ON public.clinics FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(id, ARRAY['clinic_admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY profiles_select_self_or_colleague
  ON public.profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR public.shares_clinic_with_user(id));

CREATE POLICY profiles_insert_self
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY profiles_update_self
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY clinic_members_select_clinic_member
  ON public.clinic_members FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY clinic_members_insert_clinic_admin
  ON public.clinic_members FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY clinic_members_update_clinic_admin
  ON public.clinic_members FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY clinic_members_delete_clinic_admin
  ON public.clinic_members FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctors_select_clinic_member
  ON public.doctors FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY doctors_insert_clinic_admin
  ON public.doctors FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctors_update_clinic_admin
  ON public.doctors FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctors_delete_clinic_admin
  ON public.doctors FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY services_select_clinic_member
  ON public.services FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY services_insert_clinic_admin
  ON public.services FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY services_update_clinic_admin
  ON public.services FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY services_delete_clinic_admin
  ON public.services FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctor_services_select_clinic_member
  ON public.doctor_services FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY doctor_services_insert_clinic_admin
  ON public.doctor_services FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctor_services_delete_clinic_admin
  ON public.doctor_services FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctor_schedules_select_clinic_member
  ON public.doctor_schedules FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY doctor_schedules_insert_clinic_admin
  ON public.doctor_schedules FOR INSERT
  TO authenticated
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctor_schedules_update_clinic_admin
  ON public.doctor_schedules FOR UPDATE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]))
  WITH CHECK (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY doctor_schedules_delete_clinic_admin
  ON public.doctor_schedules FOR DELETE
  TO authenticated
  USING (public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[]));

CREATE POLICY schedule_overrides_select_clinic_member
  ON public.schedule_overrides FOR SELECT
  TO authenticated
  USING (public.is_clinic_member(clinic_id));

CREATE POLICY schedule_overrides_insert_authorized
  ON public.schedule_overrides FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
    OR public.doctor_can_manage_override(clinic_id, doctor_id)
  );

CREATE POLICY schedule_overrides_update_authorized
  ON public.schedule_overrides FOR UPDATE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
    OR public.doctor_can_manage_override(clinic_id, doctor_id)
  )
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
    OR public.doctor_can_manage_override(clinic_id, doctor_id)
  );

CREATE POLICY schedule_overrides_delete_authorized
  ON public.schedule_overrides FOR DELETE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
    OR public.doctor_can_manage_override(clinic_id, doctor_id)
  );

CREATE POLICY patients_select_staff
  ON public.patients FOR SELECT
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
    OR EXISTS (
      SELECT 1
      FROM public.appointments a
      WHERE a.clinic_id = patients.clinic_id
        AND a.patient_id = patients.id
        AND public.is_assigned_doctor(a.clinic_id, a.doctor_id)
    )
  );

CREATE POLICY patients_insert_staff
  ON public.patients FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY patients_update_staff
  ON public.patients FOR UPDATE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  )
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY patients_delete_clinic_admin
  ON public.patients FOR DELETE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
  );

CREATE POLICY appointments_select_staff
  ON public.appointments FOR SELECT
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
    OR public.is_assigned_doctor(clinic_id, doctor_id)
  );

CREATE POLICY appointments_insert_staff
  ON public.appointments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
  );

CREATE POLICY appointments_update_staff
  ON public.appointments FOR UPDATE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
    OR public.is_assigned_doctor(clinic_id, doctor_id)
  )
  WITH CHECK (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin', 'receptionist']::public.clinic_role[])
    OR public.is_assigned_doctor(clinic_id, doctor_id)
  );

CREATE POLICY appointments_delete_clinic_admin
  ON public.appointments FOR DELETE
  TO authenticated
  USING (
    public.has_clinic_role(clinic_id, ARRAY['clinic_admin']::public.clinic_role[])
  );
