-- Seed live showcase tenant for Rehani Dental Boutique (idempotent)
do $$
declare
  v_clinic_id uuid;
  v_dr_rehani_id uuid;
  v_dr_anisa_id uuid;
  v_svc_konsul_id uuid;
  v_svc_scaling_id uuid;
  v_svc_behel_id uuid;
  v_svc_cabut_id uuid;
  v_svc_whitening_id uuid;
  v_demo_admin_id uuid;
  v_day int;
begin
  select id into v_clinic_id from public.clinics where slug = 'rehani-dental-boutique';

  if v_clinic_id is null then
    insert into public.clinics (
      name,
      slug,
      timezone,
      phone,
      email,
      address,
      description,
      google_review_url,
      slot_interval_minutes,
      buffer_minutes,
      min_booking_notice_minutes,
      max_booking_advance_days,
      is_active
    ) values (
      'Rehani Dental Boutique',
      'rehani-dental-boutique',
      'Asia/Jakarta',
      '0811-1181-3052',
      'hello@rehanidental.id',
      'Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123',
      'Elegance, Care, and Sincerity. Klinik gigi butik dengan suasana lounge hangat, free coffee & snack, ramah anak, serta booking jadwal real-time tanpa antre panjang.',
      'https://maps.app.goo.gl/cnibyecztCWs2jS16',
      30,
      10,
      60,
      60,
      true
    )
    returning id into v_clinic_id;

    insert into public.doctors (clinic_id, full_name, specialty, bio, is_active)
    values (
      v_clinic_id,
      'drg. Rehani Sempurnawati',
      'Founder & Dokter Gigi Utama · Ortodonti & Estetika',
      'Dikenal dengan penjelasan yang detail, sabar, dan menenangkan untuk perawatan behel, estetika senyum, serta konsultasi menyeluruh.',
      true
    )
    returning id into v_dr_rehani_id;

    insert into public.doctors (clinic_id, full_name, specialty, bio, is_active)
    values (
      v_clinic_id,
      'drg. Anisa Safitri',
      'Dokter Gigi · Konservasi & Kids-Friendly Care',
      'Berpengalaman menangani pasien dewasa maupun anak-anak dengan sentuhan lembut, informatif, dan pendekatan bebas cemas.',
      true
    )
    returning id into v_dr_anisa_id;

    insert into public.services (clinic_id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active)
    values (
      v_clinic_id,
      'Konsultasi & Pemeriksaan Menyeluruh',
      'Pemeriksaan kondisi gigi & gusi lengkap dengan penjelasan rencana perawatan secara tenang dan transparan.',
      30,
      150000,
      'IDR',
      true
    )
    returning id into v_svc_konsul_id;

    insert into public.services (clinic_id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active)
    values (
      v_clinic_id,
      'Scaling & Polishing Ultra-Gentle',
      'Pembersihan karang gigi menyeluruh yang lembut dan nyaman, cocok untuk gigi sensitif.',
      45,
      350000,
      'IDR',
      true
    )
    returning id into v_svc_scaling_id;

    insert into public.services (clinic_id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active)
    values (
      v_clinic_id,
      'Pemasangan Behel & Perawatan Ortodonti',
      'Perapihan susunan gigi terencana bersama dokter gigi dengan kontrol berkala terjadwal.',
      60,
      4500000,
      'IDR',
      true
    )
    returning id into v_svc_behel_id;

    insert into public.services (clinic_id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active)
    values (
      v_clinic_id,
      'Pencabutan Gigi Nyaman & Kids Friendly',
      'Tindakan pencabutan gigi dengan pendekatan lembut, steril, dan minim rasa cemas untuk dewasa maupun anak.',
      45,
      450000,
      'IDR',
      true
    )
    returning id into v_svc_cabut_id;

    insert into public.services (clinic_id, name, description, duration_minutes, display_price_amount, display_price_currency, is_active)
    values (
      v_clinic_id,
      'Teeth Whitening & Restorasi Estetik',
      'Mencerahkan warna gigi secara alami tanpa rasa ngilu berlebih.',
      60,
      1800000,
      'IDR',
      true
    )
    returning id into v_svc_whitening_id;

    insert into public.doctor_services (clinic_id, doctor_id, service_id) values
      (v_clinic_id, v_dr_rehani_id, v_svc_konsul_id),
      (v_clinic_id, v_dr_rehani_id, v_svc_scaling_id),
      (v_clinic_id, v_dr_rehani_id, v_svc_behel_id),
      (v_clinic_id, v_dr_rehani_id, v_svc_cabut_id),
      (v_clinic_id, v_dr_rehani_id, v_svc_whitening_id),
      (v_clinic_id, v_dr_anisa_id, v_svc_konsul_id),
      (v_clinic_id, v_dr_anisa_id, v_svc_scaling_id),
      (v_clinic_id, v_dr_anisa_id, v_svc_cabut_id),
      (v_clinic_id, v_dr_anisa_id, v_svc_whitening_id);

    -- Mon (1) - Fri (5): 08:00 - 19:30, Sat (6): 08:00 - 20:00, Sun (0): 12:00 - 16:00
    for v_day in 1..5 loop
      insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
      values
        (v_clinic_id, v_dr_rehani_id, v_day, '08:00', '19:30', true),
        (v_clinic_id, v_dr_anisa_id, v_day, '08:00', '19:30', true);
    end loop;

    insert into public.doctor_schedules (clinic_id, doctor_id, day_of_week, start_time, end_time, is_active)
    values
      (v_clinic_id, v_dr_rehani_id, 6, '08:00', '20:00', true),
      (v_clinic_id, v_dr_anisa_id, 6, '08:00', '20:00', true),
      (v_clinic_id, v_dr_rehani_id, 0, '12:00', '16:00', true),
      (v_clinic_id, v_dr_anisa_id, 0, '12:00', '16:00', true);
  end if;

  -- Link existing demo admin account so the user can switch branches via ClinicSwitcher
  select id into v_demo_admin_id from auth.users where email = 'admin@smilecare.test' limit 1;
  if v_demo_admin_id is not null then
    insert into public.clinic_members (clinic_id, user_id, role, is_active)
    values (v_clinic_id, v_demo_admin_id, 'clinic_admin', true)
    on conflict (clinic_id, user_id) do nothing;
  end if;
end $$;
