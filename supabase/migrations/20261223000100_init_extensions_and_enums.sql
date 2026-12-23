CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE public.clinic_role AS ENUM (
  'clinic_admin',
  'doctor',
  'receptionist'
);

CREATE TYPE public.appointment_status AS ENUM (
  'pending',
  'confirmed',
  'checked_in',
  'completed',
  'cancelled',
  'no_show'
);

CREATE TYPE public.appointment_source AS ENUM (
  'public_booking',
  'dashboard'
);

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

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

CREATE OR REPLACE FUNCTION public.normalize_phone(p_phone text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN left(btrim(p_phone), 1) = '+' THEN '+' || regexp_replace(btrim(p_phone), '[^0-9]', '', 'g')
    ELSE regexp_replace(btrim(p_phone), '[^0-9]', '', 'g')
  END;
$$;
