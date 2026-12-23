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
