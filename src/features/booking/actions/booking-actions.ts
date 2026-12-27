"use server";

import { revalidatePath } from "next/cache";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { fail, mapPostgresError, type ActionResult } from "@/types/action";
import type { AppointmentStatus } from "@/types/database.types";
import {
  cancelPublicBookingSchema,
  createPublicBookingSchema,
  createPublicBookingV2Schema,
  fetchAvailableSlotsSchema,
  fetchNextAvailableDatesSchema,
  fetchPublicAvailableSlotsSchema,
  fetchPublicNextDatesSchema,
  lookupPublicBookingSchema,
  reschedulePublicBookingSchema,
  type CancelPublicBookingInput,
  type CreatePublicBookingInput,
  type CreatePublicBookingV2Input,
  type FetchAvailableSlotsInput,
  type FetchNextAvailableDatesInput,
  type FetchPublicAvailableSlotsInput,
  type FetchPublicNextDatesInput,
  type LookupPublicBookingInput,
  type ReschedulePublicBookingInput,
} from "@/features/booking/schemas/booking-schemas";

export interface AvailableSlot {
  starts_at: string;
  ends_at: string;
}

export interface PublicAvailableSlot {
  starts_at: string;
  ends_at: string;
  doctor_id: string;
  doctor_name: string;
  available_doctor_count: number;
}

export interface NextAvailableDate {
  available_date: string;
  slot_count: number;
  first_slot_starts_at: string;
}

export interface LookupBookingResult {
  appointment_id: string;
  booking_code: string;
  booking_token: string;
  clinic_name: string;
  clinic_slug: string;
  clinic_timezone: string;
  clinic_address: string | null;
  clinic_phone: string | null;
  doctor_name: string;
  service_name: string;
  duration_minutes: number;
  patient_name: string;
  starts_at: string;
  ends_at: string;
  status: AppointmentStatus;
}

function isMissingRpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST202" ||
    error.code === "42883" ||
    Boolean(error.message && /could not find the function/i.test(error.message))
  );
}

function formatFallbackBookingCode(appointmentId: string): string {
  return `RHB-${appointmentId.replace(/-/g, "").slice(0, 6).toUpperCase()}`;
}

export async function getAvailableSlotsAction(
  input: FetchAvailableSlotsInput
): Promise<ActionResult<AvailableSlot[]>> {
  const parsed = fetchAvailableSlotsSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Silakan pilih layanan, dokter, dan tanggal yang valid.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_available_slots", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_date: parsed.data.date,
  });

  if (error) {
    return mapPostgresError(error);
  }

  const sorted = [...(data ?? [])].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return {
    ok: true,
    data: sorted,
  };
}

export async function getPublicAvailableSlotsAction(
  input: FetchPublicAvailableSlotsInput
): Promise<ActionResult<PublicAvailableSlot[]>> {
  const parsed = fetchPublicAvailableSlotsSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Silakan pilih layanan, dokter, dan tanggal yang valid.",
      parsed.error.flatten().fieldErrors
    );
  }

  const catalog = await getPublicClinicCatalog(parsed.data.slug);
  if (!catalog) {
    return fail("NOT_FOUND", "Data klinik tidak ditemukan.");
  }

  const allowedDoctorIds = new Set(
    catalog.doctor_services
      .filter((pair) => pair.service_id === parsed.data.service_id)
      .map((pair) => pair.doctor_id)
  );

  const eligibleDoctors = catalog.doctors
    .filter((doc) => allowedDoctorIds.has(doc.id))
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "id") || a.id.localeCompare(b.id));

  if (eligibleDoctors.length === 0) {
    return { ok: true, data: [] };
  }

  const isAllDoctors = !parsed.data.doctor_id || parsed.data.doctor_id === "all";
  const targetDoctors = isAllDoctors
    ? eligibleDoctors
    : eligibleDoctors.filter((doc) => doc.id === parsed.data.doctor_id);

  if (targetDoctors.length === 0) {
    return { ok: true, data: [] };
  }

  const supabase = await createSupabaseServerClient();
  const responses = await Promise.all(
    targetDoctors.map(async (doctor) => {
      const { data, error } = await supabase.rpc("get_available_slots", {
        p_slug: parsed.data.slug,
        p_doctor_id: doctor.id,
        p_service_id: parsed.data.service_id,
        p_date: parsed.data.date,
      });
      if (error) {
        return { doctor, slots: null, error };
      }
      return { doctor, slots: data ?? [], error: null };
    })
  );

  const firstFailure = responses.find((res) => res.error !== null);
  if (firstFailure?.error) {
    return fail(
      "INTERNAL_ERROR",
      "Jadwal belum dapat dimuat saat ini. Silakan coba beberapa saat lagi."
    );
  }

  const aggregated = new Map<string, PublicAvailableSlot>();

  for (const response of responses) {
    if (!response.slots) continue;
    for (const slot of response.slots) {
      const key = `${slot.starts_at}|${slot.ends_at}`;
      const existing = aggregated.get(key);
      if (existing) {
        existing.available_doctor_count += 1;
      } else {
        aggregated.set(key, {
          starts_at: slot.starts_at,
          ends_at: slot.ends_at,
          doctor_id: response.doctor.id,
          doctor_name: response.doctor.full_name,
          available_doctor_count: 1,
        });
      }
    }
  }

  const sortedSlots = Array.from(aggregated.values()).sort(
    (a, b) =>
      a.starts_at.localeCompare(b.starts_at) ||
      a.doctor_name.localeCompare(b.doctor_name, "id") ||
      a.doctor_id.localeCompare(b.doctor_id)
  );

  return { ok: true, data: sortedSlots };
}

export async function getNextAvailableDatesAction(
  input: FetchNextAvailableDatesInput
): Promise<ActionResult<NextAvailableDate[]>> {
  const parsed = fetchNextAvailableDatesSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Silakan pilih layanan dan dokter yang valid.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_next_available_dates", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_from_date: parsed.data.from_date ?? null,
    p_scan_days: 21,
    p_limit: 5,
  });

  if (error) {
    return mapPostgresError(error);
  }

  return { ok: true, data: data ?? [] };
}

export async function getPublicNextAvailableDatesAction(
  input: FetchPublicNextDatesInput
): Promise<ActionResult<NextAvailableDate[]>> {
  const parsed = fetchPublicNextDatesSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Silakan pilih layanan dan dokter yang valid.");
  }

  const catalog = await getPublicClinicCatalog(parsed.data.slug);
  if (!catalog) {
    return fail("NOT_FOUND", "Data klinik tidak ditemukan.");
  }

  const allowedDoctorIds = new Set(
    catalog.doctor_services
      .filter((pair) => pair.service_id === parsed.data.service_id)
      .map((pair) => pair.doctor_id)
  );

  const eligibleDoctors = catalog.doctors
    .filter((doc) => allowedDoctorIds.has(doc.id))
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "id") || a.id.localeCompare(b.id));

  const isAllDoctors = !parsed.data.doctor_id || parsed.data.doctor_id === "all";
  const targetDoctors = isAllDoctors
    ? eligibleDoctors
    : eligibleDoctors.filter((doc) => doc.id === parsed.data.doctor_id);

  if (targetDoctors.length === 0) {
    return { ok: true, data: [] };
  }

  const supabase = await createSupabaseServerClient();
  const responses = await Promise.all(
    targetDoctors.map(async (doctor) => {
      const { data, error } = await supabase.rpc("get_next_available_dates", {
        p_slug: parsed.data.slug,
        p_doctor_id: doctor.id,
        p_service_id: parsed.data.service_id,
        p_from_date: parsed.data.from_date ?? null,
        p_scan_days: 21,
        p_limit: 7,
      });
      return { dates: data ?? [], error };
    })
  );

  if (responses.some((res) => res.error !== null)) {
    return fail(
      "INTERNAL_ERROR",
      "Tanggal tersedia belum dapat dimuat saat ini. Silakan coba lagi."
    );
  }

  const merged = new Map<string, NextAvailableDate>();
  for (const response of responses) {
    for (const item of response.dates) {
      const existing = merged.get(item.available_date);
      if (existing) {
        existing.slot_count += item.slot_count;
        if (item.first_slot_starts_at.localeCompare(existing.first_slot_starts_at) < 0) {
          existing.first_slot_starts_at = item.first_slot_starts_at;
        }
      } else {
        merged.set(item.available_date, {
          available_date: item.available_date,
          slot_count: item.slot_count,
          first_slot_starts_at: item.first_slot_starts_at,
        });
      }
    }
  }

  const sortedDates = Array.from(merged.values())
    .sort((a, b) => a.available_date.localeCompare(b.available_date))
    .slice(0, 7);

  return { ok: true, data: sortedDates };
}

export async function createPublicBookingAction(
  input: CreatePublicBookingInput
): Promise<
  ActionResult<{
    appointment_id: string;
    booking_token: string;
    clinic_slug: string;
  }>
> {
  const parsed = createPublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Silakan periksa kembali data booking Anda.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_public_booking", {
    p_slug: parsed.data.slug,
    p_doctor_id: parsed.data.doctor_id,
    p_service_id: parsed.data.service_id,
    p_starts_at: parsed.data.starts_at,
    p_patient_name: parsed.data.patient_name,
    p_patient_phone: parsed.data.patient_phone,
    p_patient_email: parsed.data.patient_email || null,
    p_patient_notes: parsed.data.patient_notes || null,
  });

  if (error) {
    if (error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "Nomor ini telah mencapai batas maksimal 3 jadwal aktif mendatang. Silakan hubungi admin klinik atau batalkan jadwal sebelumnya terlebih dahulu."
      );
    }
    if (error.code === "23P01") {
      return fail(
        "CONFLICT",
        "Slot jam tersebut baru saja terisi. Silakan pilih jam lain yang masih tersedia."
      );
    }
    return mapPostgresError(error);
  }

  const created = data?.[0];
  if (!created) {
    return fail("INTERNAL_ERROR", "Booking belum dapat diproses. Silakan coba lagi.");
  }

  return {
    ok: true,
    data: {
      appointment_id: created.appointment_id,
      booking_token: created.booking_token,
      clinic_slug: created.clinic_slug,
    },
  };
}

export async function createPublicBookingV2Action(
  input: CreatePublicBookingV2Input
): Promise<
  ActionResult<{
    appointment_id: string;
    booking_code: string;
    booking_token: string;
    doctor_id: string;
    doctor_name: string;
    starts_at: string;
    ends_at: string;
    clinic_slug: string;
  }>
> {
  const parsed = createPublicBookingV2Schema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Silakan periksa kembali kelengkapan formulir booking Anda.",
      parsed.error.flatten().fieldErrors
    );
  }

  const isAllDoctors = parsed.data.doctor_id === "all";
  const supabase = await createSupabaseServerClient();

  const v2Result = await supabase.rpc("create_public_booking_v2", {
    p_slug: parsed.data.slug,
    p_service_id: parsed.data.service_id,
    p_starts_at: parsed.data.starts_at,
    p_patient_name: parsed.data.patient_name,
    p_patient_phone: parsed.data.patient_phone,
    p_doctor_id: isAllDoctors ? null : parsed.data.doctor_id,
    p_patient_email: parsed.data.patient_email || null,
    p_patient_notes: parsed.data.patient_notes || null,
    p_idempotency_key: parsed.data.idempotency_key,
    p_privacy_consent: parsed.data.privacy_consent,
    p_whatsapp_reminder_consent: parsed.data.whatsapp_reminder_consent,
  });

  if (!v2Result.error && v2Result.data?.[0]) {
    const row = v2Result.data[0];
    return {
      ok: true,
      data: {
        appointment_id: row.appointment_id,
        booking_code: row.booking_code,
        booking_token: row.booking_token,
        doctor_id: row.doctor_id,
        doctor_name: row.doctor_name,
        starts_at: row.starts_at,
        ends_at: row.ends_at,
        clinic_slug: row.clinic_slug,
      },
    };
  }

  if (v2Result.error && !isMissingRpcError(v2Result.error)) {
    if (v2Result.error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "Nomor WhatsApp ini sudah memiliki 3 jadwal aktif mendatang. Silakan hubungi admin klinik atau kelola jadwal sebelumnya terlebih dahulu."
      );
    }
    if (v2Result.error.code === "23P01") {
      return fail(
        "CONFLICT",
        "Slot jam tersebut baru saja terisi oleh pasien lain. Data Anda tidak dihapus — silakan pilih slot terdekat yang masih tersedia."
      );
    }
    return fail("INTERNAL_ERROR", "Booking belum dapat diproses. Silakan coba beberapa saat lagi.");
  }

  // Fallback path for live DB prior to running 20261227000100_rehani_p0_booking_and_portal.sql
  const catalog = await getPublicClinicCatalog(parsed.data.slug);
  if (!catalog) {
    return fail("NOT_FOUND", "Data klinik tidak ditemukan.");
  }

  const allowedDoctorIds = new Set(
    catalog.doctor_services
      .filter((pair) => pair.service_id === parsed.data.service_id)
      .map((pair) => pair.doctor_id)
  );

  const candidates = catalog.doctors
    .filter((doc) => allowedDoctorIds.has(doc.id))
    .filter((doc) => isAllDoctors || doc.id === parsed.data.doctor_id)
    .sort((a, b) => a.full_name.localeCompare(b.full_name, "id") || a.id.localeCompare(b.id));

  if (candidates.length === 0) {
    return fail("VALIDATION_ERROR", "Dokter atau layanan yang dipilih belum tersedia.");
  }

  for (const doctor of candidates) {
    const attempt = await supabase.rpc("create_public_booking", {
      p_slug: parsed.data.slug,
      p_doctor_id: doctor.id,
      p_service_id: parsed.data.service_id,
      p_starts_at: parsed.data.starts_at,
      p_patient_name: parsed.data.patient_name,
      p_patient_phone: parsed.data.patient_phone,
      p_patient_email: parsed.data.patient_email || null,
      p_patient_notes: parsed.data.patient_notes || null,
    });

    if (!attempt.error && attempt.data?.[0]) {
      const created = attempt.data[0];
      return {
        ok: true,
        data: {
          appointment_id: created.appointment_id,
          booking_code: formatFallbackBookingCode(created.appointment_id),
          booking_token: created.booking_token,
          doctor_id: doctor.id,
          doctor_name: doctor.full_name,
          starts_at: created.starts_at,
          ends_at: created.ends_at,
          clinic_slug: created.clinic_slug,
        },
      };
    }

    if (attempt.error?.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "Nomor WhatsApp ini sudah memiliki 3 jadwal aktif mendatang. Silakan hubungi admin klinik atau kelola jadwal sebelumnya terlebih dahulu."
      );
    }
    if (attempt.error?.code === "23P01") {
      continue;
    }
    if (attempt.error) {
      return fail("INTERNAL_ERROR", "Booking belum dapat diproses. Silakan coba beberapa saat lagi.");
    }
  }

  return fail(
    "CONFLICT",
    "Slot jam tersebut baru saja terisi oleh pasien lain. Data Anda tidak dihapus — silakan pilih slot terdekat yang masih tersedia."
  );
}

export async function lookupPublicBookingByCodeAction(
  input: LookupPublicBookingInput
): Promise<ActionResult<LookupBookingResult>> {
  const parsed = lookupPublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail(
      "VALIDATION_ERROR",
      "Periksa kembali kode booking dan nomor WhatsApp Anda.",
      parsed.error.flatten().fieldErrors
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("lookup_public_booking_by_code", {
    p_slug: parsed.data.slug,
    p_booking_code: parsed.data.booking_code.trim().toUpperCase(),
    p_patient_phone: parsed.data.patient_phone,
  });

  if (error) {
    if (isMissingRpcError(error)) {
      return fail(
        "INTERNAL_ERROR",
        "Pencarian kode booking sedang disiapkan. Sementara waktu, silakan buka tautan konfirmasi yang Anda terima atau masuk dengan akun Google di bawah."
      );
    }
    if (error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "Terlalu banyak percobaan pencarian gagal. Silakan tunggu 15 menit atau hubungi admin WhatsApp klinik."
      );
    }
    return fail("INTERNAL_ERROR", "Jadwal belum dapat dicari saat ini. Silakan coba lagi.");
  }

  const found = data?.[0];
  if (!found) {
    return fail(
      "NOT_FOUND",
      "Jadwal tidak ditemukan. Pastikan kode booking dan nomor WhatsApp sama persis dengan saat Anda mendaftar."
    );
  }

  return { ok: true, data: found };
}

export async function cancelPublicBookingAction(
  input: CancelPublicBookingInput
): Promise<ActionResult<{ appointment_id: string }>> {
  const parsed = cancelPublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Permintaan pembatalan tidak valid.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("cancel_public_booking", {
    p_slug: parsed.data.slug,
    p_appointment_id: parsed.data.appointment_id,
    p_booking_token: parsed.data.booking_token,
  });

  if (error) {
    if (error.code === "22023") {
      return fail(
        "VALIDATION_ERROR",
        "Pembatalan online hanya tersedia untuk jadwal menunggu konfirmasi atau terkonfirmasi minimal 2 jam sebelum jam kunjungan. Untuk perubahan mendadak, silakan hubungi WhatsApp admin."
      );
    }
    return mapPostgresError(error);
  }

  const cancelled = data?.[0];
  if (!cancelled) {
    return fail("NOT_FOUND", "Data konfirmasi booking tidak ditemukan.");
  }

  revalidatePath(`/${parsed.data.slug}/booking/${parsed.data.appointment_id}`);
  return { ok: true, data: { appointment_id: cancelled.appointment_id } };
}

export async function reschedulePublicBookingAction(
  input: ReschedulePublicBookingInput
): Promise<ActionResult<{ appointment_id: string; starts_at: string; ends_at: string }>> {
  const parsed = reschedulePublicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return fail("VALIDATION_ERROR", "Silakan pilih jadwal jam baru yang valid.");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("reschedule_public_booking", {
    p_slug: parsed.data.slug,
    p_appointment_id: parsed.data.appointment_id,
    p_booking_token: parsed.data.booking_token,
    p_new_starts_at: parsed.data.new_starts_at,
  });

  if (error) {
    if (error.code === "P0001") {
      return fail(
        "RATE_LIMITED",
        "Nomor ini sudah mencapai batas maksimal 3 jadwal aktif mendatang. Silakan hubungi admin klinik."
      );
    }
    if (error.code === "23P01") {
      return fail(
        "CONFLICT",
        "Slot jam tersebut baru saja terisi. Silakan pilih slot lain yang tersedia."
      );
    }
    if (error.code === "22023") {
      return fail(
        "VALIDATION_ERROR",
        "Perubahan jadwal online hanya tersedia minimal 2 jam sebelum jam kunjungan. Untuk perubahan mendadak, silakan hubungi WhatsApp admin."
      );
    }
    return mapPostgresError(error);
  }

  const rescheduled = data?.[0];
  if (!rescheduled) {
    return fail("NOT_FOUND", "Data konfirmasi booking tidak ditemukan.");
  }

  revalidatePath(`/${parsed.data.slug}/booking/${parsed.data.appointment_id}`);
  return { ok: true, data: rescheduled };
}
