-- Add remaining active doctors for Rehani Dental Boutique (idempotent)
do $$
declare
  v_clinic_id uuid;
  v_doc_id uuid;
  v_svc record;
  v_day int;
begin
  select id into v_clinic_id from public.clinics where slug = 'rehani-dental-boutique';
  if v_clinic_id is null then
    return;
  end if;

  -- 1. drg. N. Isbandiah S.
  select id into v_doc_id from public.doctors
  where clinic_id = v_clinic_id and full_name = 'drg. N. Isbandiah S.';
  if v_doc_id is null then
    insert into public.doctors (clinic_id, full_name, specialty, bio, is_active)
    values (
      v_clinic_id,
      'drg. N. Isbandiah S.',
      'Dokter Gigi · Perawatan Umum & Konservasi',
      'Berpengalaman menangani pemeriksaan rutin, penambalan estetik, dan perawatan kesehatan gigi keluarga secara teliti dan ramah.',
      true
    )
    returning id into v_doc_id;

    for v_svc in select id from public.services where clinic_id = v_clinic_id and is_active = true loop
      insert into public.doctor_services (clinic_id, doctor_id, service_id)
      values (v_clinic_id, v_doc_id, v_svc.id)
      on conflict do nothing;
    end loop;

    for v_day in 1..6 loop
      insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
      values (v_clinic_id, v_doc_id, v_day, '08:00', '17:00', true);
    end loop;
  end if;

  -- 2. drg. Cindynissa Tamara
  select id into v_doc_id from public.doctors
  where clinic_id = v_clinic_id and full_name = 'drg. Cindynissa Tamara';
  if v_doc_id is null then
    insert into public.doctors (clinic_id, full_name, specialty, bio, is_active)
    values (
      v_clinic_id,
      'drg. Cindynissa Tamara',
      'Dokter Gigi · Estetika & Perawatan Preventif',
      'Fokus pada perawatan preventif, scaling ultra-gentle, dan estetika senyum dengan komunikasi yang hangat serta mudah dipahami.',
      true
    )
    returning id into v_doc_id;

    for v_svc in select id from public.services where clinic_id = v_clinic_id and is_active = true loop
      insert into public.doctor_services (clinic_id, doctor_id, service_id)
      values (v_clinic_id, v_doc_id, v_svc.id)
      on conflict do nothing;
    end loop;

    for v_day in 1..6 loop
      insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
      values (v_clinic_id, v_doc_id, v_day, '09:00', '19:00', true);
    end loop;
  end if;

  -- 3. drg. Yanuar Dwi Anggraini
  select id into v_doc_id from public.doctors
  where clinic_id = v_clinic_id and full_name = 'drg. Yanuar Dwi Anggraini';
  if v_doc_id is null then
    insert into public.doctors (clinic_id, full_name, specialty, bio, is_active)
    values (
      v_clinic_id,
      'drg. Yanuar Dwi Anggraini',
      'Dokter Gigi · Perawatan Keluarga & Restorasi',
      'Mendampingi pasien dewasa maupun anak dengan pendekatan tenang dan nyaman agar setiap sesi perawatan terasa menyenangkan.',
      true
    )
    returning id into v_doc_id;

    for v_svc in select id from public.services where clinic_id = v_clinic_id and is_active = true loop
      insert into public.doctor_services (clinic_id, doctor_id, service_id)
      values (v_clinic_id, v_doc_id, v_svc.id)
      on conflict do nothing;
    end loop;

    for v_day in 1..5 loop
      insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
      values (v_clinic_id, v_doc_id, v_day, '10:00', '19:30', true);
    end loop;
    insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
    values (v_clinic_id, v_doc_id, 0, '12:00', '16:00', true);
  end if;
end $$;
