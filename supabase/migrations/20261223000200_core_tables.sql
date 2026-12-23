CREATE TABLE public.clinics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  slug text NOT NULL UNIQUE CHECK (
    slug = lower(slug)
    AND char_length(slug) BETWEEN 3 AND 63
    AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    AND NOT public.is_reserved_slug(slug)
  ),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta' CHECK (char_length(btrim(timezone)) > 0),
  phone text CHECK (phone IS NULL OR char_length(btrim(phone)) BETWEEN 6 AND 32),
  email text CHECK (email IS NULL OR char_length(btrim(email)) <= 254),
  address text CHECK (address IS NULL OR char_length(address) <= 500),
  description text CHECK (description IS NULL OR char_length(description) <= 1000),
  logo_path text,
  slot_interval_minutes integer NOT NULL DEFAULT 15 CHECK (slot_interval_minutes IN (5, 10, 15, 20, 30, 60)),
  min_booking_notice_minutes integer NOT NULL DEFAULT 60 CHECK (min_booking_notice_minutes BETWEEN 0 AND 10080),
  max_booking_advance_days integer NOT NULL DEFAULT 60 CHECK (max_booking_advance_days BETWEEN 1 AND 365),
  doctor_can_manage_own_overrides boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.validate_clinic_timezone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_catalog.pg_timezone_names WHERE name = NEW.timezone
  ) THEN
    RAISE EXCEPTION 'Invalid IANA timezone: %', NEW.timezone
      USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER clinics_validate_timezone
  BEFORE INSERT OR UPDATE OF timezone ON public.clinics
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_clinic_timezone();

CREATE TRIGGER clinics_set_updated_at
  BEFORE UPDATE ON public.clinics
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '' CHECK (char_length(full_name) <= 120),
  avatar_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (
    NEW.id,
    left(coalesce(nullif(btrim(NEW.raw_user_meta_data ->> 'full_name'), ''), ''), 120)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.clinic_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.clinic_role NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clinic_members_clinic_user_unique UNIQUE (clinic_id, user_id),
  CONSTRAINT clinic_members_clinic_id_unique UNIQUE (clinic_id, id)
);

CREATE INDEX clinic_members_user_active_idx
  ON public.clinic_members (user_id, clinic_id)
  WHERE is_active = true;

CREATE TRIGGER clinic_members_set_updated_at
  BEFORE UPDATE ON public.clinic_members
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.doctors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  member_id uuid,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120),
  specialty text CHECK (specialty IS NULL OR char_length(btrim(specialty)) <= 120),
  bio text CHECK (bio IS NULL OR char_length(bio) <= 1000),
  avatar_path text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT doctors_clinic_id_unique UNIQUE (clinic_id, id),
  CONSTRAINT doctors_clinic_member_unique UNIQUE (clinic_id, member_id),
  CONSTRAINT doctors_member_same_clinic_fk
    FOREIGN KEY (clinic_id, member_id)
    REFERENCES public.clinic_members (clinic_id, id)
    ON DELETE SET NULL (member_id)
);

CREATE INDEX doctors_clinic_active_idx
  ON public.doctors (clinic_id, is_active);

CREATE TRIGGER doctors_set_updated_at
  BEFORE UPDATE ON public.doctors
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 120),
  description text CHECK (description IS NULL OR char_length(description) <= 1000),
  duration_minutes integer NOT NULL CHECK (duration_minutes BETWEEN 5 AND 480),
  display_price_amount numeric(12, 2) CHECK (display_price_amount IS NULL OR display_price_amount >= 0),
  display_price_currency char(3) NOT NULL DEFAULT 'IDR' CHECK (display_price_currency ~ '^[A-Z]{3}$'),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT services_clinic_id_unique UNIQUE (clinic_id, id)
);

CREATE INDEX services_clinic_active_idx
  ON public.services (clinic_id, is_active);

CREATE TRIGGER services_set_updated_at
  BEFORE UPDATE ON public.services
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.doctor_services (
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL,
  service_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (clinic_id, doctor_id, service_id),
  CONSTRAINT doctor_services_doctor_fk
    FOREIGN KEY (clinic_id, doctor_id)
    REFERENCES public.doctors (clinic_id, id)
    ON DELETE CASCADE,
  CONSTRAINT doctor_services_service_fk
    FOREIGN KEY (clinic_id, service_id)
    REFERENCES public.services (clinic_id, id)
    ON DELETE CASCADE
);

CREATE INDEX doctor_services_clinic_service_idx
  ON public.doctor_services (clinic_id, service_id);

CREATE TABLE public.doctor_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL,
  day_of_week smallint NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT doctor_schedules_time_order_chk CHECK (end_time > start_time),
  CONSTRAINT doctor_schedules_doctor_fk
    FOREIGN KEY (clinic_id, doctor_id)
    REFERENCES public.doctors (clinic_id, id)
    ON DELETE CASCADE,
  CONSTRAINT doctor_schedules_no_overlap
    EXCLUDE USING gist (
      clinic_id WITH =,
      doctor_id WITH =,
      day_of_week WITH =,
      tsrange(('2000-01-01'::date + start_time), ('2000-01-01'::date + end_time), '[)') WITH &&
    )
    WHERE (is_active = true)
);

CREATE INDEX doctor_schedules_clinic_doctor_day_idx
  ON public.doctor_schedules (clinic_id, doctor_id, day_of_week)
  WHERE is_active = true;

CREATE TRIGGER doctor_schedules_set_updated_at
  BEFORE UPDATE ON public.doctor_schedules
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.schedule_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL,
  override_date date NOT NULL,
  is_day_off boolean NOT NULL DEFAULT false,
  start_time time,
  end_time time,
  reason text CHECK (reason IS NULL OR char_length(reason) <= 250),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT schedule_overrides_doctor_fk
    FOREIGN KEY (clinic_id, doctor_id)
    REFERENCES public.doctors (clinic_id, id)
    ON DELETE CASCADE,
  CONSTRAINT schedule_overrides_time_chk CHECK (
    (is_day_off = true AND start_time IS NULL AND end_time IS NULL)
    OR (is_day_off = false AND start_time IS NOT NULL AND end_time IS NOT NULL AND end_time > start_time)
  ),
  CONSTRAINT schedule_overrides_no_overlap
    EXCLUDE USING gist (
      clinic_id WITH =,
      doctor_id WITH =,
      override_date WITH =,
      tsrange(('2000-01-01'::date + start_time), ('2000-01-01'::date + end_time), '[)') WITH &&
    )
    WHERE (is_day_off = false)
);

CREATE UNIQUE INDEX schedule_overrides_day_off_unique_idx
  ON public.schedule_overrides (clinic_id, doctor_id, override_date)
  WHERE is_day_off = true;

CREATE INDEX schedule_overrides_clinic_doctor_date_idx
  ON public.schedule_overrides (clinic_id, doctor_id, override_date);

CREATE OR REPLACE FUNCTION public.check_schedule_override_conflict()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.is_day_off THEN
    IF EXISTS (
      SELECT 1
      FROM public.schedule_overrides so
      WHERE so.clinic_id = NEW.clinic_id
        AND so.doctor_id = NEW.doctor_id
        AND so.override_date = NEW.override_date
        AND so.is_day_off = false
        AND so.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'Cannot mark day off when custom hours already exist for this date'
        USING ERRCODE = '23P01';
    END IF;
  ELSE
    IF EXISTS (
      SELECT 1
      FROM public.schedule_overrides so
      WHERE so.clinic_id = NEW.clinic_id
        AND so.doctor_id = NEW.doctor_id
        AND so.override_date = NEW.override_date
        AND so.is_day_off = true
        AND so.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
    ) THEN
      RAISE EXCEPTION 'Cannot add custom hours when this date is marked as day off'
        USING ERRCODE = '23P01';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER schedule_overrides_conflict_check
  BEFORE INSERT OR UPDATE ON public.schedule_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.check_schedule_override_conflict();

CREATE TRIGGER schedule_overrides_set_updated_at
  BEFORE UPDATE ON public.schedule_overrides
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120),
  phone text NOT NULL CHECK (char_length(btrim(phone)) BETWEEN 6 AND 32),
  normalized_phone text NOT NULL,
  email text CHECK (email IS NULL OR char_length(btrim(email)) <= 254),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT patients_clinic_id_unique UNIQUE (clinic_id, id),
  CONSTRAINT patients_clinic_phone_unique UNIQUE (clinic_id, normalized_phone)
);

CREATE OR REPLACE FUNCTION public.set_patient_normalized_phone()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.normalized_phone := public.normalize_phone(NEW.phone);
  IF char_length(NEW.normalized_phone) < 6 THEN
    RAISE EXCEPTION 'Invalid patient phone number'
      USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER patients_normalize_phone
  BEFORE INSERT OR UPDATE OF phone ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_patient_normalized_phone();

CREATE TRIGGER patients_set_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX patients_clinic_name_idx
  ON public.patients (clinic_id, full_name);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id) ON DELETE CASCADE,
  doctor_id uuid NOT NULL,
  service_id uuid NOT NULL,
  patient_id uuid NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status public.appointment_status NOT NULL DEFAULT 'pending',
  source public.appointment_source NOT NULL,
  booking_token text NOT NULL UNIQUE DEFAULT encode(extensions.gen_random_bytes(24), 'hex'),
  patient_notes text CHECK (patient_notes IS NULL OR char_length(patient_notes) <= 500),
  created_by_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT appointments_time_order_chk CHECK (ends_at > starts_at),
  CONSTRAINT appointments_doctor_fk
    FOREIGN KEY (clinic_id, doctor_id)
    REFERENCES public.doctors (clinic_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT appointments_service_fk
    FOREIGN KEY (clinic_id, service_id)
    REFERENCES public.services (clinic_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT appointments_patient_fk
    FOREIGN KEY (clinic_id, patient_id)
    REFERENCES public.patients (clinic_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT appointments_no_overlapping_active_slot
    EXCLUDE USING gist (
      clinic_id WITH =,
      doctor_id WITH =,
      tstzrange(starts_at, ends_at, '[)') WITH &&
    )
    WHERE (status IN ('pending', 'confirmed', 'checked_in'))
);

CREATE INDEX appointments_clinic_starts_idx
  ON public.appointments (clinic_id, starts_at);

CREATE INDEX appointments_clinic_doctor_starts_idx
  ON public.appointments (clinic_id, doctor_id, starts_at);

CREATE INDEX appointments_clinic_status_starts_idx
  ON public.appointments (clinic_id, status, starts_at);

CREATE INDEX appointments_clinic_patient_idx
  ON public.appointments (clinic_id, patient_id);

CREATE TRIGGER appointments_set_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();
