INSERT INTO public.clinics (
  id,
  name,
  slug,
  timezone,
  phone,
  email,
  address,
  description,
  slot_interval_minutes,
  min_booking_notice_minutes,
  max_booking_advance_days,
  is_active
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    'Smile Dental Studio',
    'smile-dental',
    'Asia/Jakarta',
    '+6281200001111',
    'hello@smiledental.example',
    'Jl. Kemang Raya No. 12, Jakarta Selatan',
    'Modern preventive and restorative dental care.',
    30,
    60,
    60,
    true
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    'Bright Care Dental',
    'bright-care',
    'Asia/Jakarta',
    '+6281200002222',
    'hello@brightcare.example',
    'Jl. Riau No. 45, Bandung',
    'Family-friendly dental clinic in central Bandung.',
    30,
    60,
    60,
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.doctors (id, clinic_id, full_name, specialty, bio, is_active)
VALUES
  (
    '11111111-aaaa-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    'drg. Nadia Pratama',
    'General Dentist',
    'Focused on gentle preventive and cosmetic dental care.',
    true
  ),
  (
    '22222222-aaaa-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    'drg. Bima Santoso',
    'Orthodontist',
    'Specialist in braces and aligner consultations.',
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.services (
  id,
  clinic_id,
  name,
  description,
  duration_minutes,
  display_price_amount,
  display_price_currency,
  is_active
)
VALUES
  (
    '11111111-bbbb-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    'Dental Checkup & Consultation',
    'Comprehensive oral examination and consultation.',
    30,
    150000.00,
    'IDR',
    true
  ),
  (
    '11111111-cccc-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    'Scaling & Polishing',
    'Ultrasonic plaque removal and polishing.',
    60,
    400000.00,
    'IDR',
    true
  ),
  (
    '22222222-bbbb-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    'Orthodontic Consultation',
    'Initial assessment for braces or aligners.',
    30,
    200000.00,
    'IDR',
    true
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.doctor_services (clinic_id, doctor_id, service_id)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    '11111111-aaaa-4111-8111-111111111111',
    '11111111-bbbb-4111-8111-111111111111'
  ),
  (
    '11111111-1111-4111-8111-111111111111',
    '11111111-aaaa-4111-8111-111111111111',
    '11111111-cccc-4111-8111-111111111111'
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '22222222-aaaa-4222-8222-222222222222',
    '22222222-bbbb-4222-8222-222222222222'
  )
ON CONFLICT (clinic_id, doctor_id, service_id) DO NOTHING;

INSERT INTO public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
SELECT
  '11111111-1111-4111-8111-111111111111',
  '11111111-aaaa-4111-8111-111111111111',
  dow,
  '09:00'::time,
  '17:00'::time,
  true
FROM generate_series(1, 5) AS dow
WHERE NOT EXISTS (
  SELECT 1
  FROM public.doctor_schedules ds
  WHERE ds.clinic_id = '11111111-1111-4111-8111-111111111111'
    AND ds.doctor_id = '11111111-aaaa-4111-8111-111111111111'
    AND ds.day_of_week = dow
);

INSERT INTO public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
SELECT
  '22222222-2222-4222-8222-222222222222',
  '22222222-aaaa-4222-8222-222222222222',
  dow,
  '10:00'::time,
  '18:00'::time,
  true
FROM generate_series(1, 6) AS dow
WHERE NOT EXISTS (
  SELECT 1
  FROM public.doctor_schedules ds
  WHERE ds.clinic_id = '22222222-2222-4222-8222-222222222222'
    AND ds.doctor_id = '22222222-aaaa-4222-8222-222222222222'
    AND ds.day_of_week = dow
);
