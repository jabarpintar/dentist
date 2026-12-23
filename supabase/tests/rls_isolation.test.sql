BEGIN;
SELECT plan(19);

INSERT INTO auth.users (id, email, raw_user_meta_data)
VALUES
  ('aaaaaaaa-0000-4000-8000-000000000001', 'admin-a@example.test', '{"full_name":"Admin A"}'::jsonb),
  ('aaaaaaaa-0000-4000-8000-000000000002', 'doctor-a@example.test', '{"full_name":"Doctor A"}'::jsonb),
  ('aaaaaaaa-0000-4000-8000-000000000003', 'recep-a@example.test', '{"full_name":"Receptionist A"}'::jsonb),
  ('bbbbbbbb-0000-4000-8000-000000000001', 'admin-b@example.test', '{"full_name":"Admin B"}'::jsonb);

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', true);
SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$SELECT public.create_clinic_with_admin('Clinic A', 'clinic-a-test', 'Asia/Jakarta')$$,
  'authenticated user can create Clinic A with admin role'
);

SELECT throws_ok(
  $$SELECT public.create_clinic_with_admin('Bad', 'dashboard', 'Asia/Jakarta')$$,
  '23514',
  NULL,
  'reserved slug is rejected'
);

RESET ROLE;

SELECT set_config('request.jwt.claim.sub', 'bbbbbbbb-0000-4000-8000-000000000001', true);
SET LOCAL ROLE authenticated;

SELECT lives_ok(
  $$SELECT public.create_clinic_with_admin('Clinic B', 'clinic-b-test', 'Asia/Jakarta')$$,
  'authenticated user can create Clinic B with admin role'
);

RESET ROLE;

DO $$
DECLARE
  v_clinic_a uuid;
  v_clinic_b uuid;
  v_doc_member_a uuid;
  v_doc_a uuid;
  v_doc_b uuid;
  v_svc_a uuid;
  v_svc_b uuid;
  v_pat_a uuid;
  v_pat_b uuid;
BEGIN
  SELECT id INTO v_clinic_a FROM public.clinics WHERE slug = 'clinic-a-test';
  SELECT id INTO v_clinic_b FROM public.clinics WHERE slug = 'clinic-b-test';

  INSERT INTO public.clinic_members (clinic_id, user_id, role)
  VALUES (v_clinic_a, 'aaaaaaaa-0000-4000-8000-000000000002', 'doctor')
  RETURNING id INTO v_doc_member_a;

  INSERT INTO public.clinic_members (clinic_id, user_id, role)
  VALUES (v_clinic_a, 'aaaaaaaa-0000-4000-8000-000000000003', 'receptionist');

  INSERT INTO public.doctors (clinic_id, member_id, full_name)
  VALUES (v_clinic_a, v_doc_member_a, 'Dr. A')
  RETURNING id INTO v_doc_a;

  INSERT INTO public.doctors (clinic_id, full_name)
  VALUES (v_clinic_b, 'Dr. B')
  RETURNING id INTO v_doc_b;

  INSERT INTO public.services (clinic_id, name, duration_minutes)
  VALUES (v_clinic_a, 'Checkup A', 30)
  RETURNING id INTO v_svc_a;

  INSERT INTO public.services (clinic_id, name, duration_minutes)
  VALUES (v_clinic_b, 'Checkup B', 30)
  RETURNING id INTO v_svc_b;

  INSERT INTO public.doctor_services (clinic_id, doctor_id, service_id)
  VALUES (v_clinic_a, v_doc_a, v_svc_a), (v_clinic_b, v_doc_b, v_svc_b);

  INSERT INTO public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time)
  SELECT v_clinic_a, v_doc_a, dow, '09:00'::time, '17:00'::time
  FROM generate_series(0, 6) AS dow;

  INSERT INTO public.patients (clinic_id, full_name, phone)
  VALUES (v_clinic_a, 'Patient A', '+628111111111')
  RETURNING id INTO v_pat_a;

  INSERT INTO public.patients (clinic_id, full_name, phone)
  VALUES (v_clinic_b, 'Patient B', '+628222222222')
  RETURNING id INTO v_pat_b;

  PERFORM set_config('test.clinic_a', v_clinic_a::text, true);
  PERFORM set_config('test.clinic_b', v_clinic_b::text, true);
  PERFORM set_config('test.doc_a', v_doc_a::text, true);
  PERFORM set_config('test.doc_b', v_doc_b::text, true);
  PERFORM set_config('test.svc_a', v_svc_a::text, true);
  PERFORM set_config('test.pat_a', v_pat_a::text, true);
END $$;

SELECT ok(
  NOT EXISTS (
    SELECT 1
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public'
      AND c.relkind = 'r'
      AND (NOT c.relrowsecurity OR NOT c.relforcerowsecurity)
  ),
  'all public tables have forced RLS enabled'
);

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000001', true);

SELECT is(
  (SELECT count(*)::integer FROM public.clinics),
  1,
  'Admin A sees only Clinic A'
);

SELECT is(
  (SELECT count(*)::integer FROM public.patients),
  1,
  'Admin A sees only Clinic A patients'
);

SELECT throws_ok(
  format(
    'INSERT INTO public.appointments (clinic_id, doctor_id, service_id, patient_id, starts_at, ends_at, source) VALUES (%L, %L, %L, %L, %L, %L, %L)',
    current_setting('test.clinic_a'),
    current_setting('test.doc_b'),
    current_setting('test.svc_a'),
    current_setting('test.pat_a'),
    '2027-01-05 03:00:00+00',
    '2027-01-05 03:30:00+00',
    'dashboard'
  ),
  '23503',
  NULL,
  'composite FK rejects cross-tenant doctor reference'
);

SELECT lives_ok(
  format(
    'INSERT INTO public.appointments (clinic_id, doctor_id, service_id, patient_id, starts_at, ends_at, source, status) VALUES (%L, %L, %L, %L, %L, %L, %L, %L)',
    current_setting('test.clinic_a'),
    current_setting('test.doc_a'),
    current_setting('test.svc_a'),
    current_setting('test.pat_a'),
    '2027-01-05 03:00:00+00',
    '2027-01-05 03:30:00+00',
    'dashboard',
    'confirmed'
  ),
  'Admin A can insert valid appointment'
);

SELECT throws_ok(
  format(
    'INSERT INTO public.appointments (clinic_id, doctor_id, service_id, patient_id, starts_at, ends_at, source, status) VALUES (%L, %L, %L, %L, %L, %L, %L, %L)',
    current_setting('test.clinic_a'),
    current_setting('test.doc_a'),
    current_setting('test.svc_a'),
    current_setting('test.pat_a'),
    '2027-01-05 03:15:00+00',
    '2027-01-05 03:45:00+00',
    'dashboard',
    'pending'
  ),
  '23P01',
  NULL,
  'exclusion constraint prevents overlapping active appointment'
);

SELECT throws_ok(
  format(
    'UPDATE public.clinic_members SET role = %L WHERE clinic_id = %L AND user_id = %L',
    'receptionist',
    current_setting('test.clinic_a'),
    'aaaaaaaa-0000-4000-8000-000000000001'
  ),
  '23514',
  NULL,
  'cannot demote the last active clinic_admin'
);

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000003', true);

SELECT throws_ok(
  format(
    'INSERT INTO public.services (clinic_id, name, duration_minutes) VALUES (%L, %L, 30)',
    current_setting('test.clinic_a'),
    'Unauthorized Service'
  ),
  '42501',
  NULL,
  'receptionist cannot create services'
);

SELECT is(
  (SELECT count(*)::integer FROM public.patients),
  1,
  'receptionist can read Clinic A patients'
);

SELECT set_config('request.jwt.claim.sub', 'aaaaaaaa-0000-4000-8000-000000000002', true);

SELECT is(
  (SELECT count(*)::integer FROM public.appointments),
  1,
  'doctor sees own assigned appointment'
);

SELECT throws_ok(
  format(
    'UPDATE public.appointments SET starts_at = %L, ends_at = %L WHERE clinic_id = %L',
    '2027-01-05 04:00:00+00',
    '2027-01-05 04:30:00+00',
    current_setting('test.clinic_a')
  ),
  '42501',
  NULL,
  'doctor cannot reschedule appointment time directly'
);

SELECT lives_ok(
  format(
    'UPDATE public.appointments SET status = %L WHERE clinic_id = %L',
    'checked_in',
    current_setting('test.clinic_a')
  ),
  'doctor can update status of own appointment'
);

RESET ROLE;

SET LOCAL ROLE anon;

SELECT throws_ok(
  $$SELECT count(*) FROM public.patients$$,
  '42501',
  NULL,
  'anon cannot read patients table directly'
);

SELECT throws_ok(
  $$SELECT count(*) FROM public.appointments$$,
  '42501',
  NULL,
  'anon cannot read appointments table directly'
);

SELECT is(
  (SELECT slug FROM public.get_public_clinic_by_slug('clinic-a-test')),
  'clinic-a-test',
  'anon can resolve active clinic profile by slug RPC'
);

SELECT is(
  (SELECT count(*)::integer FROM public.get_public_booking_confirmation(
    'clinic-a-test',
    '00000000-0000-4000-8000-000000000099'::uuid,
    'invalid-token'
  )),
  0,
  'confirmation RPC rejects invalid token'
);

SELECT * FROM finish();
ROLLBACK;
