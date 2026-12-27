"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, CalendarCheck2, Check, Loader2 } from "lucide-react";
import {
  createPublicBookingV2Action,
  getPublicAvailableSlotsAction,
  getPublicNextAvailableDatesAction,
  type NextAvailableDate,
  type PublicAvailableSlot,
} from "@/features/booking/actions/booking-actions";
import {
  indonesianWhatsAppSchema,
  type PublicClinicCatalog,
} from "@/features/booking/schemas/booking-schemas";
import { getRehaniServicePresentation } from "@/lib/constants/rehani-services";
import type { PublicClinicProfile } from "@/lib/tenant/resolve-slug";
import { cn } from "@/lib/utils/cn";
import {
  formatCurrencyAmount,
  formatTimeInTimezone,
} from "@/lib/utils/date";

export const REHANI_SELECT_BOOKING_EVENT = "rehani:select-booking";

export interface RehaniSelectBookingDetail {
  serviceId?: string;
  doctorId?: string;
  date?: string;
}

interface BoutiqueBookingExperienceProps {
  clinic: PublicClinicProfile;
  catalog: PublicClinicCatalog;
  minDate: string;
  initialServiceId?: string;
  initialDoctorId?: string;
  initialDate?: string;
  signedInPatient?: {
    email: string;
    fullName: string;
  } | null;
  compact?: boolean;
}

interface ConfirmedBookingSummary {
  appointmentId: string;
  bookingCode: string;
  bookingToken: string;
  clinicSlug: string;
  patientName: string;
  serviceName: string;
  doctorName: string;
  dateLabel: string;
  timeLabel: string;
  durationMinutes: number;
  priceLabel: string | null;
}

const WEEKDAY_SHORT_ID = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const MONTH_SHORT_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

function parseIsoDateParts(isoDate: string): { year: number; month: number; day: number; dow: number } | null {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return null;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  const dow = new Date(Date.UTC(year, month - 1, day, 12, 0, 0)).getUTCDay();
  return { year, month, day, dow };
}

function formatDateChipLabel(isoDate: string, currentYear: number): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const weekday = WEEKDAY_SHORT_ID[parts.dow] ?? "";
  const month = MONTH_SHORT_ID[parts.month - 1] ?? "";
  const yearSuffix = parts.year !== currentYear ? ` ${parts.year}` : "";
  return `${weekday}, ${parts.day} ${month}${yearSuffix}`;
}

function formatDateFullLabel(isoDate: string): string {
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return isoDate;
  const weekday = WEEKDAY_SHORT_ID[parts.dow] ?? "";
  const month = MONTH_SHORT_ID[parts.month - 1] ?? "";
  return `${weekday}, ${parts.day} ${month} ${parts.year}`;
}

function getRehaniHoursLabelForDate(isoDate: string, clinicSlug: string): string | null {
  if (clinicSlug !== "rehani-dental-boutique") return null;
  const parts = parseIsoDateParts(isoDate);
  if (!parts) return null;
  if (parts.dow === 0) return "12.00–16.00";
  if (parts.dow === 6) return "08.00–20.00";
  return "08.00–19.30";
}

function formatRupiahStart(amount: number | null, currency: string): string | null {
  const formatted = formatCurrencyAmount(amount, currency);
  if (!formatted) return null;
  return formatted.replace(/\s+/g, "");
}

function createClientIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function isValidIsoDateParam(value?: string): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export function BoutiqueBookingExperience({
  clinic,
  catalog,
  minDate,
  initialServiceId,
  initialDoctorId,
  initialDate,
  signedInPatient,
  compact = false,
}: BoutiqueBookingExperienceProps) {
  const currentYear = React.useMemo(() => parseIsoDateParts(minDate)?.year ?? new Date().getFullYear(), [minDate]);

  const orderedServices = React.useMemo(() => {
    const pairedServiceIds = new Set(catalog.doctor_services.map((pair) => pair.service_id));
    return catalog.services
      .filter((service) => pairedServiceIds.has(service.id))
      .map((service, index) => ({
        service,
        order:
          clinic.slug === "rehani-dental-boutique"
            ? getRehaniServicePresentation(service.name, index).order
            : index,
      }))
      .sort((a, b) => a.order - b.order || a.service.name.localeCompare(b.service.name, "id"))
      .map((entry) => entry.service);
  }, [catalog, clinic.slug]);

  const getDoctorsForService = React.useCallback(
    (serviceId: string) => {
      const allowedIds = new Set(
        catalog.doctor_services
          .filter((pair) => pair.service_id === serviceId)
          .map((pair) => pair.doctor_id)
      );
      return catalog.doctors
        .filter((doctor) => allowedIds.has(doctor.id))
        .sort((a, b) => a.full_name.localeCompare(b.full_name, "id") || a.id.localeCompare(b.id));
    },
    [catalog]
  );

  const resolvedInitialServiceId = React.useMemo(() => {
    if (initialServiceId && orderedServices.some((s) => s.id === initialServiceId)) {
      return initialServiceId;
    }
    return orderedServices[0]?.id ?? "";
  }, [initialServiceId, orderedServices]);

  const resolvedInitialDoctorId = React.useMemo(() => {
    if (!initialDoctorId || initialDoctorId === "all") return "all";
    const eligible = getDoctorsForService(resolvedInitialServiceId);
    return eligible.some((d) => d.id === initialDoctorId) ? initialDoctorId : "all";
  }, [initialDoctorId, resolvedInitialServiceId, getDoctorsForService]);

  const resolvedInitialDate =
    isValidIsoDateParam(initialDate) && initialDate >= minDate ? initialDate : minDate;

  const [selectedServiceId, setSelectedServiceId] = React.useState<string>(resolvedInitialServiceId);
  const [selectedDoctorId, setSelectedDoctorId] = React.useState<string>(resolvedInitialDoctorId);
  const [selectedDate, setSelectedDate] = React.useState<string>(resolvedInitialDate);
  const [selectedSlot, setSelectedSlot] = React.useState<PublicAvailableSlot | null>(null);

  const [nextDates, setNextDates] = React.useState<NextAvailableDate[]>([]);
  const [datesLoading, setDatesLoading] = React.useState(false);
  const [datesError, setDatesError] = React.useState<string | null>(null);

  const [slots, setSlots] = React.useState<PublicAvailableSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = React.useState(false);
  const [slotsError, setSlotsError] = React.useState<string | null>(null);
  const [refreshTick, setRefreshTick] = React.useState(0);

  const [patientName, setPatientName] = React.useState(signedInPatient?.fullName ?? "");
  const [patientPhone, setPatientPhone] = React.useState("");
  const [patientNotes, setPatientNotes] = React.useState("");
  const [privacyConsent, setPrivacyConsent] = React.useState(false);
  const [reminderConsent, setReminderConsent] = React.useState(false);

  const [nameTouched, setNameTouched] = React.useState(false);
  const [phoneTouched, setPhoneTouched] = React.useState(false);
  const [privacyError, setPrivacyError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [confirmed, setConfirmed] = React.useState<ConfirmedBookingSummary | null>(null);
  const [isSubmitting, startSubmitTransition] = React.useTransition();

  const idempotencyKeyRef = React.useRef<string>(createClientIdempotencyKey());
  const dateUserLockedRef = React.useRef<boolean>(isValidIsoDateParam(initialDate));

  const eligibleDoctors = React.useMemo(
    () => getDoctorsForService(selectedServiceId),
    [selectedServiceId, getDoctorsForService]
  );

  const selectedService = orderedServices.find((s) => s.id === selectedServiceId);
  const selectedDoctorObj =
    selectedDoctorId === "all"
      ? null
      : eligibleDoctors.find((d) => d.id === selectedDoctorId) ?? null;

  // Listen to selection triggers from service & doctor cards on the landing page.
  React.useEffect(() => {
    function handleSelectEvent(event: Event) {
      const custom = event as CustomEvent<RehaniSelectBookingDetail>;
      const detail = custom.detail;
      if (!detail) return;

      if (detail.serviceId && orderedServices.some((s) => s.id === detail.serviceId)) {
        setSelectedServiceId(detail.serviceId);
        const allowed = getDoctorsForService(detail.serviceId);
        if (detail.doctorId && allowed.some((d) => d.id === detail.doctorId)) {
          setSelectedDoctorId(detail.doctorId);
        } else {
          setSelectedDoctorId((prev) =>
            prev === "all" || allowed.some((d) => d.id === prev) ? prev : "all"
          );
        }
      } else if (detail.doctorId) {
        if (detail.doctorId === "all") {
          setSelectedDoctorId("all");
        } else if (eligibleDoctors.some((d) => d.id === detail.doctorId)) {
          setSelectedDoctorId(detail.doctorId);
        }
      }

      if (isValidIsoDateParam(detail.date) && detail.date >= minDate) {
        dateUserLockedRef.current = true;
        setSelectedDate(detail.date);
      }

      setSelectedSlot(null);
      setConfirmed(null);
      setFormError(null);
      idempotencyKeyRef.current = createClientIdempotencyKey();
    }

    window.addEventListener(REHANI_SELECT_BOOKING_EVENT, handleSelectEvent);
    return () => window.removeEventListener(REHANI_SELECT_BOOKING_EVENT, handleSelectEvent);
  }, [orderedServices, eligibleDoctors, getDoctorsForService, minDate]);

  // Fetch upcoming available dates deterministically.
  React.useEffect(() => {
    if (!selectedServiceId) {
      setNextDates([]);
      return;
    }

    let cancelled = false;
    setDatesLoading(true);
    setDatesError(null);

    void getPublicNextAvailableDatesAction({
      slug: clinic.slug,
      service_id: selectedServiceId,
      doctor_id: selectedDoctorId === "all" ? "all" : selectedDoctorId,
      from_date: minDate,
    }).then((result) => {
      if (cancelled) return;
      setDatesLoading(false);
      if (!result.ok) {
        setDatesError(result.message);
        return;
      }
      setNextDates(result.data);
      // Only auto-pick the earliest open date when user has NOT locked a date explicitly via click or URL.
      const firstDate = result.data[0]?.available_date;
      if (!dateUserLockedRef.current && firstDate) {
        setSelectedDate((current) =>
          result.data.some((d) => d.available_date === current) ? current : firstDate
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [clinic.slug, selectedServiceId, selectedDoctorId, minDate, refreshTick]);

  // Fetch deterministic available slots for the exact selected date, service, and doctor (or "all").
  React.useEffect(() => {
    if (!selectedServiceId || !selectedDate) {
      setSlots([]);
      return;
    }

    let cancelled = false;
    setSlotsLoading(true);
    setSlotsError(null);

    void getPublicAvailableSlotsAction({
      slug: clinic.slug,
      service_id: selectedServiceId,
      doctor_id: selectedDoctorId === "all" ? "all" : selectedDoctorId,
      date: selectedDate,
    }).then((result) => {
      if (cancelled) return;
      setSlotsLoading(false);
      if (!result.ok) {
        setSlots([]);
        setSlotsError(result.message);
        return;
      }
      setSlots(result.data);
      setSelectedSlot((current) =>
        current && result.data.some((s) => s.starts_at === current.starts_at && s.ends_at === current.ends_at)
          ? current
          : null
      );
    });

    return () => {
      cancelled = true;
    };
  }, [clinic.slug, selectedServiceId, selectedDoctorId, selectedDate, refreshTick]);

  function handleSelectService(nextId: string) {
    setSelectedServiceId(nextId);
    const allowed = getDoctorsForService(nextId);
    if (selectedDoctorId !== "all" && !allowed.some((d) => d.id === selectedDoctorId)) {
      setSelectedDoctorId("all");
    }
    setSelectedSlot(null);
    setConfirmed(null);
    setFormError(null);
    idempotencyKeyRef.current = createClientIdempotencyKey();
  }

  function handleSelectDoctor(nextDoctorId: string) {
    setSelectedDoctorId(nextDoctorId);
    setSelectedSlot(null);
    setConfirmed(null);
    setFormError(null);
    idempotencyKeyRef.current = createClientIdempotencyKey();
  }

  function handleSelectDate(nextDate: string) {
    dateUserLockedRef.current = true;
    setSelectedDate(nextDate);
    setSelectedSlot(null);
    setConfirmed(null);
    setFormError(null);
    idempotencyKeyRef.current = createClientIdempotencyKey();
  }

  function handleSelectSlot(slot: PublicAvailableSlot) {
    setSelectedSlot(slot);
    setConfirmed(null);
    setFormError(null);
    idempotencyKeyRef.current = createClientIdempotencyKey();
  }

  const nameValid = patientName.trim().length >= 3;
  const phoneParse = indonesianWhatsAppSchema.safeParse(patientPhone);
  const phoneValid = phoneParse.success;
  const canSubmit = Boolean(selectedSlot && selectedService && nameValid && phoneValid && privacyConsent && !isSubmitting);

  const displayDates = React.useMemo(() => {
    const map = new Map<string, { iso: string; hours: string | null; isAvailable: boolean; slotCount: number }>();
    for (const item of nextDates) {
      map.set(item.available_date, {
        iso: item.available_date,
        hours: getRehaniHoursLabelForDate(item.available_date, clinic.slug),
        isAvailable: true,
        slotCount: item.slot_count,
      });
    }
    if (selectedDate && !map.has(selectedDate)) {
      map.set(selectedDate, {
        iso: selectedDate,
        hours: getRehaniHoursLabelForDate(selectedDate, clinic.slug),
        isAvailable: false,
        slotCount: 0,
      });
    }
    return Array.from(map.values()).sort((a, b) => a.iso.localeCompare(b.iso));
  }, [nextDates, selectedDate, clinic.slug]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNameTouched(true);
    setPhoneTouched(true);
    setFormError(null);
    setPrivacyError(null);

    if (!selectedSlot || !selectedService) {
      setFormError("Silakan pilih jam kunjungan yang masih tersedia.");
      return;
    }
    if (!nameValid || !phoneValid) {
      return;
    }
    if (!privacyConsent) {
      setPrivacyError("Silakan setujui kebijakan privasi dan syarat booking terlebih dahulu.");
      return;
    }

    startSubmitTransition(async () => {
      const result = await createPublicBookingV2Action({
        slug: clinic.slug,
        service_id: selectedService.id,
        doctor_id: selectedDoctorId === "all" ? "all" : selectedDoctorId,
        starts_at: selectedSlot.starts_at,
        patient_name: patientName.trim(),
        patient_phone: patientPhone.trim(),
        patient_email: signedInPatient?.email ?? "",
        patient_notes: patientNotes.trim(),
        idempotency_key: idempotencyKeyRef.current,
        privacy_consent: true,
        whatsapp_reminder_consent: reminderConsent,
      });

      if (!result.ok) {
        setFormError(result.message);
        if (result.code === "CONFLICT") {
          setSelectedSlot(null);
          setRefreshTick((tick) => tick + 1);
          idempotencyKeyRef.current = createClientIdempotencyKey();
        }
        return;
      }

      const priceLabel = formatRupiahStart(
        selectedService.display_price_amount,
        selectedService.display_price_currency
      );

      setConfirmed({
        appointmentId: result.data.appointment_id,
        bookingCode: result.data.booking_code,
        bookingToken: result.data.booking_token,
        clinicSlug: result.data.clinic_slug,
        patientName: patientName.trim(),
        serviceName: selectedService.name,
        doctorName: result.data.doctor_name,
        dateLabel: formatDateFullLabel(selectedDate),
        timeLabel: `${formatTimeInTimezone(result.data.starts_at, clinic.timezone)} – ${formatTimeInTimezone(result.data.ends_at, clinic.timezone)} WIB`,
        durationMinutes: selectedService.duration_minutes,
        priceLabel,
      });
      setRefreshTick((tick) => tick + 1);
    });
  }

  if (orderedServices.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-8 text-center">
        <p className="font-serif text-xl text-[#211A13]">Daftar jadwal sedang diperbarui.</p>
        <p className="mt-2 text-sm text-[#6B5D4C]">
          Silakan hubungi admin WhatsApp kami di {clinic.phone ?? "0811-1181-3052"} untuk informasi
          jadwal kunjungan.
        </p>
      </div>
    );
  }

  const selectedPriceLabel = selectedService
    ? formatRupiahStart(selectedService.display_price_amount, selectedService.display_price_currency)
    : null;
  const selectedHoursHint = getRehaniHoursLabelForDate(selectedDate, clinic.slug);

  return (
    <div
      className={cn(
        "rounded-[30px] border border-[#E3D7C0] bg-[#FFFDF8] shadow-[0_24px_60px_rgba(74,54,28,0.10)]",
        compact ? "p-5 sm:p-7" : "p-5 sm:p-8 lg:p-10"
      )}
    >
      <div className="grid gap-8 lg:grid-cols-[1.55fr_1fr] lg:gap-11">
        <div className="min-w-0 space-y-7">
          {/* Step 1: Service */}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#211A13] text-xs font-extrabold text-[#FAF6EE]">
                1
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#211A13]">Layanan</h3>
              <span className="text-xs text-[#6B5D4C] sm:ml-auto">
                Harga “mulai dari”, final setelah pemeriksaan
              </span>
            </div>

            <div role="radiogroup" aria-label="Pilih layanan" className="grid gap-2.5">
              {orderedServices.map((service) => {
                const isSelected = service.id === selectedServiceId;
                const price = formatRupiahStart(
                  service.display_price_amount,
                  service.display_price_currency
                );
                return (
                  <button
                    key={service.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectService(service.id)}
                    className={cn(
                      "flex min-h-[60px] w-full flex-col gap-2 rounded-2xl border-[1.5px] bg-white px-4 py-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
                      isSelected
                        ? "border-[#8A6420] bg-[#FDF6E3] shadow-[0_0_0_1px_#8A6420]"
                        : "border-[#E3D7C0] hover:border-[#C9B896]"
                    )}
                  >
                    <div className="flex items-start gap-3 sm:items-center">
                      <span
                        className={cn(
                          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 sm:mt-0",
                          isSelected ? "border-[#8A6420]" : "border-[#C9B896]"
                        )}
                        aria-hidden="true"
                      >
                        {isSelected ? (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#8A6420]" />
                        ) : null}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold leading-snug text-[#211A13]">
                          {service.name}
                        </p>
                        <p className="text-xs text-[#6B5D4C] tabular-nums">
                          Durasi ±{service.duration_minutes} menit
                        </p>
                      </div>
                    </div>

                    {price ? (
                      <div className="pl-8 text-left sm:shrink-0 sm:pl-0 sm:text-right">
                        <span className="block text-[11px] text-[#6B5D4C]">mulai</span>
                        <span className="whitespace-nowrap text-sm font-extrabold text-[#8A6420] tabular-nums">
                          {price}
                        </span>
                      </div>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Doctor */}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#211A13] text-xs font-extrabold text-[#FAF6EE]">
                2
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#211A13]">Dokter</h3>
              <span className="text-xs text-[#6B5D4C] sm:ml-auto">
                “Semua dokter” = slot tercepat
              </span>
            </div>

            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Pilih dokter">
              <button
                type="button"
                aria-pressed={selectedDoctorId === "all"}
                onClick={() => handleSelectDoctor("all")}
                className={cn(
                  "min-h-[48px] rounded-full border-[1.5px] px-4 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2",
                  selectedDoctorId === "all"
                    ? "border-[#211A13] bg-[#211A13] text-white"
                    : "border-[#E3D7C0] bg-white text-[#211A13] hover:border-[#C9B896]"
                )}
              >
                <span className="block leading-tight">Semua dokter</span>
                <span
                  className={cn(
                    "block text-[11px] font-medium leading-tight",
                    selectedDoctorId === "all" ? "text-[#E9C877]" : "text-[#6B5D4C]"
                  )}
                >
                  slot tercepat ({eligibleDoctors.length})
                </span>
              </button>

              {eligibleDoctors.map((doctor) => {
                const isSelected = selectedDoctorId === doctor.id;
                return (
                  <button
                    key={doctor.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleSelectDoctor(doctor.id)}
                    className={cn(
                      "min-h-[48px] rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2",
                      isSelected
                        ? "border-[#211A13] bg-[#211A13] text-white"
                        : "border-[#E3D7C0] bg-white text-[#211A13] hover:border-[#C9B896]"
                    )}
                  >
                    {doctor.full_name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Date */}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#211A13] text-xs font-extrabold text-[#FAF6EE]">
                3
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#211A13]">Tanggal</h3>
              <span className="text-xs text-[#6B5D4C] sm:ml-auto">
                {selectedHoursHint
                  ? `Jam klinik ${selectedHoursHint} WIB`
                  : `Zona waktu ${clinic.timezone}`}
              </span>
            </div>

            {datesError ? (
              <p className="mb-2 text-xs font-medium text-[#B3372E]">{datesError}</p>
            ) : null}

            <div className="flex flex-wrap gap-2.5" role="group" aria-label="Pilih tanggal">
              {datesLoading && displayDates.length === 0 ? (
                <div className="inline-flex items-center gap-2 rounded-2xl border border-[#E3D7C0] bg-white px-4 py-3 text-xs text-[#6B5D4C]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Memuat tanggal tersedia…</span>
                </div>
              ) : (
                displayDates.map((item) => {
                  const isSelected = selectedDate === item.iso;
                  return (
                    <button
                      key={item.iso}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectDate(item.iso)}
                      className={cn(
                        "min-h-[52px] min-w-[98px] rounded-2xl border-[1.5px] px-3.5 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2",
                        isSelected
                          ? "border-[#211A13] bg-[#211A13] text-white"
                          : item.isAvailable
                            ? "border-[#E3D7C0] bg-white text-[#211A13] hover:border-[#C9B896]"
                            : "border-dashed border-[#D8C9A8] bg-[#F1ECE1] text-[#6B5D4C]"
                      )}
                    >
                      <span className="block text-xs font-bold leading-tight">
                        {formatDateChipLabel(item.iso, currentYear)}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[11px] font-medium leading-tight tabular-nums",
                          isSelected ? "text-[#E9C877]" : "text-[#6B5D4C]"
                        )}
                      >
                        {item.isAvailable
                          ? item.hours ?? `${item.slotCount} slot`
                          : "Tidak tersedia"}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Step 4: Time slots */}
          <div>
            <div className="mb-3.5 flex flex-wrap items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#211A13] text-xs font-extrabold text-[#FAF6EE]">
                4
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#211A13]">Jam kunjungan</h3>
              <span className="text-xs text-[#6B5D4C] tabular-nums sm:ml-auto">
                {slotsLoading
                  ? "Memeriksa jadwal…"
                  : `${slots.length} slot tersedia · ${clinic.timezone}`}
              </span>
            </div>

            {slotsError ? (
              <div className="rounded-2xl border border-[#EFC4C0] bg-[#FAECEA] px-4 py-3 text-sm text-[#B3372E]">
                {slotsError}
              </div>
            ) : slotsLoading ? (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5">
                {Array.from({ length: 8 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-[56px] animate-pulse rounded-2xl border border-[#E3D7C0] bg-[#F3ECDD]/70"
                    aria-hidden="true"
                  />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D8C9A8] bg-[#FAF6EE] px-4 py-5 text-sm text-[#5C4632]">
                <p className="font-semibold text-[#211A13]">
                  Belum ada slot kosong untuk pilihan tanggal &amp; dokter ini.
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#6B5D4C]">
                  Tanggal pilihan Anda tidak kami ubah secara otomatis. Silakan pilih tanggal lain di
                  atas atau pilih opsi <strong>“Semua dokter”</strong> untuk melihat slot tercepat.
                </p>
              </div>
            ) : (
              <div
                className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-5"
                role="group"
                aria-label="Pilih jam kunjungan"
              >
                {slots.map((slot) => {
                  const isSelected =
                    selectedSlot?.starts_at === slot.starts_at &&
                    selectedSlot?.ends_at === slot.ends_at;
                  const isLow =
                    selectedDoctorId === "all" &&
                    eligibleDoctors.length > 1 &&
                    slot.available_doctor_count === 1;
                  const timeLabel = formatTimeInTimezone(slot.starts_at, clinic.timezone);

                  return (
                    <button
                      key={`${slot.starts_at}-${slot.doctor_id}`}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleSelectSlot(slot)}
                      className={cn(
                        "min-h-[56px] rounded-2xl border-[1.5px] px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2",
                        isSelected
                          ? "border-[#211A13] bg-[#211A13] text-white"
                          : isLow
                            ? "border-[#E3C98A] bg-[#FDF8EA] text-[#211A13] hover:border-[#A87C2F]"
                            : "border-[#E3D7C0] bg-white text-[#211A13] hover:border-[#C9B896]"
                      )}
                    >
                      <span className="block text-sm font-bold tabular-nums">{timeLabel}</span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[10px] font-semibold leading-tight",
                          isSelected
                            ? "text-[#E9C877]"
                            : isLow
                              ? "text-[#96690F]"
                              : "text-[#1E7A4F]"
                        )}
                      >
                        {isLow ? "Tersisa 1 dokter" : "Tersedia"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6B5D4C]">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-[3px] border border-[#D8C9A8] bg-white" />
                Tersedia
              </span>
              {selectedDoctorId === "all" && eligibleDoctors.length > 1 ? (
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-2.5 w-2.5 rounded-[3px] border border-[#E3C98A] bg-[#FDF8EA]" />
                  Tersisa 1 dokter
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2.5 w-2.5 rounded-[3px] border border-[#211A13] bg-[#211A13]" />
                Dipilih
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Dark Summary & Patient Form */}
        <aside
          aria-label="Ringkasan booking"
          className="self-start rounded-3xl border border-[#3A2D1E] bg-[#211A13] p-6 text-[#F3ECDD] lg:sticky lg:top-24 lg:p-7"
        >
          <h3 className="font-serif text-2xl font-medium text-[#FAF6EE]">Ringkasan</h3>

          <dl className="mt-4 divide-y divide-dashed divide-[#D9C9A6]/30 text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#CBBFA9]">Layanan</dt>
              <dd className="text-right font-semibold text-[#FAF6EE]">
                {selectedService?.name ?? "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#CBBFA9]">Dokter</dt>
              <dd className="text-right font-semibold text-[#FAF6EE]">
                {selectedDoctorId === "all"
                  ? selectedSlot
                    ? selectedSlot.doctor_name
                    : "Semua dokter (slot tercepat)"
                  : (selectedDoctorObj?.full_name ?? "—")}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#CBBFA9]">Tanggal</dt>
              <dd className="text-right font-semibold text-[#FAF6EE] tabular-nums">
                {selectedDate ? formatDateFullLabel(selectedDate) : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#CBBFA9]">Jam</dt>
              <dd className="text-right font-semibold text-[#FAF6EE] tabular-nums">
                {selectedSlot
                  ? `${formatTimeInTimezone(selectedSlot.starts_at, clinic.timezone)} – ${formatTimeInTimezone(selectedSlot.ends_at, clinic.timezone)} WIB`
                  : "Belum dipilih"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#CBBFA9]">Durasi</dt>
              <dd className="text-right font-semibold text-[#FAF6EE] tabular-nums">
                {selectedService ? `${selectedService.duration_minutes} menit` : "—"}
              </dd>
            </div>
            <div className="flex justify-between gap-4 pt-3 text-base">
              <dt className="text-[#CBBFA9]">Estimasi mulai</dt>
              <dd className="text-right font-bold text-[#E9C877] tabular-nums">
                {selectedPriceLabel ? `mulai ${selectedPriceLabel}` : "Konfirmasi di klinik"}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#E7F3EC] px-3.5 py-2.5 text-xs font-semibold text-[#14532D]">
            <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Tanpa biaya di muka. Bayar di klinik setelah pemeriksaan &amp; tindakan.</span>
          </div>

          {confirmed ? (
            <div
              role="status"
              className="mt-5 space-y-3 rounded-2xl border border-[#BFE0CD] bg-[#E7F3EC] p-4 text-[#211A13]"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#14532D]">
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Permintaan Booking Diterima</span>
              </div>
              <p className="font-serif text-2xl font-bold tracking-wider text-[#14532D] tabular-nums">
                {confirmed.bookingCode}
              </p>
              <p className="text-xs leading-relaxed text-[#211A13]">
                <strong>{confirmed.patientName}</strong> · {confirmed.serviceName}
                <br />
                {confirmed.doctorName}
                <br />
                {confirmed.dateLabel} · {confirmed.timeLabel}
                {confirmed.priceLabel ? ` · mulai ${confirmed.priceLabel}` : ""}
              </p>
              <p className="text-[11px] leading-relaxed text-[#14532D]">
                Simpan kode booking &amp; tautan konfirmasi Anda untuk mengubah atau membatalkan
                jadwal melalui menu “Jadwal Saya”.
              </p>
              <div className="flex flex-wrap gap-2 pt-1">
                <Link
                  href={`/${confirmed.clinicSlug}/booking/${confirmed.appointmentId}?token=${encodeURIComponent(confirmed.bookingToken)}`}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full bg-[#211A13] px-4 text-xs font-semibold text-[#FAF6EE] transition-colors hover:bg-[#8A6420]"
                >
                  Buka Halaman Konfirmasi
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmed(null);
                    setSelectedSlot(null);
                    idempotencyKeyRef.current = createClientIdempotencyKey();
                  }}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border border-[#14532D]/35 bg-white px-4 text-xs font-semibold text-[#14532D]"
                >
                  Buat Janji Lain
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-3.5">
              {formError ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#FFB4A8]/50 bg-[#B3372E]/20 px-3.5 py-2.5 text-xs text-[#FFD6CF]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor={`booking-name-${compact ? "page" : "home"}`}
                  className="mb-1.5 block text-xs font-bold text-[#FAF6EE]"
                >
                  Nama pasien
                </label>
                <input
                  id={`booking-name-${compact ? "page" : "home"}`}
                  type="text"
                  autoComplete="name"
                  value={patientName}
                  onChange={(event) => setPatientName(event.target.value)}
                  onBlur={() => setNameTouched(true)}
                  placeholder="cth. Sari Dewi"
                  aria-invalid={nameTouched && !nameValid}
                  className={cn(
                    "min-h-[48px] w-full rounded-xl border-[1.5px] bg-white px-3.5 text-sm text-[#211A13] placeholder:text-[#8B8378] focus:outline-none focus:ring-2 focus:ring-[#E9C877]",
                    nameTouched && !nameValid ? "border-[#B3372E]" : "border-[#CFC0A2]"
                  )}
                />
                {nameTouched && !nameValid ? (
                  <p className="mt-1 text-xs font-semibold text-[#FFB4A8]">
                    Nama wajib diisi (minimal 3 huruf).
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor={`booking-phone-${compact ? "page" : "home"}`}
                  className="mb-1.5 block text-xs font-bold text-[#FAF6EE]"
                >
                  Nomor WhatsApp aktif
                </label>
                <input
                  id={`booking-phone-${compact ? "page" : "home"}`}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  value={patientPhone}
                  onChange={(event) => setPatientPhone(event.target.value)}
                  onBlur={() => setPhoneTouched(true)}
                  placeholder="cth. 0812-3456-7890"
                  aria-invalid={phoneTouched && !phoneValid}
                  className={cn(
                    "min-h-[48px] w-full rounded-xl border-[1.5px] bg-white px-3.5 text-sm text-[#211A13] placeholder:text-[#8B8378] focus:outline-none focus:ring-2 focus:ring-[#E9C877]",
                    phoneTouched && !phoneValid ? "border-[#B3372E]" : "border-[#CFC0A2]"
                  )}
                />
                {phoneTouched && !phoneValid ? (
                  <p className="mt-1 text-xs font-semibold text-[#FFB4A8]">
                    Format nomor WhatsApp belum valid. Gunakan nomor Indonesia, contoh 0812-3456-7890.
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor={`booking-notes-${compact ? "page" : "home"}`}
                  className="mb-1.5 block text-xs font-bold text-[#FAF6EE]"
                >
                  Keluhan singkat <span className="font-normal text-[#CBBFA9]">(opsional)</span>
                </label>
                <input
                  id={`booking-notes-${compact ? "page" : "home"}`}
                  type="text"
                  maxLength={300}
                  value={patientNotes}
                  onChange={(event) => setPatientNotes(event.target.value)}
                  placeholder="cth. cek karang gigi rutin"
                  className="min-h-[46px] w-full rounded-xl border-[1.5px] border-[#CFC0A2] bg-white px-3.5 text-sm text-[#211A13] placeholder:text-[#8B8378] focus:outline-none focus:ring-2 focus:ring-[#E9C877]"
                />
              </div>

              <div className="space-y-2.5 pt-1 text-xs leading-relaxed text-[#E8DCC4]">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={privacyConsent}
                    onChange={(event) => {
                      setPrivacyConsent(event.target.checked);
                      if (event.target.checked) setPrivacyError(null);
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#E9C877]"
                  />
                  <span>
                    Saya menyetujui{" "}
                    <Link
                      href="/privasi"
                      className="font-semibold text-[#E9C877] underline underline-offset-2 hover:text-white"
                    >
                      kebijakan privasi
                    </Link>{" "}
                    dan{" "}
                    <Link
                      href="/syarat-booking"
                      className="font-semibold text-[#E9C877] underline underline-offset-2 hover:text-white"
                    >
                      syarat booking
                    </Link>
                    .
                  </span>
                </label>
                {privacyError ? (
                  <p className="font-semibold text-[#FFB4A8]">{privacyError}</p>
                ) : null}

                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={reminderConsent}
                    onChange={(event) => setReminderConsent(event.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[#E9C877]"
                  />
                  <span>
                    Saya bersedia menerima pengingat jadwal melalui WhatsApp. (Opsional)
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={!canSubmit}
                className="mt-2 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#FAF6EE] px-6 text-sm font-bold text-[#211A13] transition-colors hover:bg-[#E9C877] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9C877] focus-visible:ring-offset-2 focus-visible:ring-offset-[#211A13] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Mengunci Slot…</span>
                  </>
                ) : (
                  <span>Konfirmasi Booking</span>
                )}
              </button>

              <p className="text-center text-[11px] leading-relaxed text-[#CBBFA9]">
                Perubahan atau pembatalan online tersedia minimal 2 jam sebelum jam kunjungan.
                Lihat{" "}
                <Link
                  href="/kebijakan-pembatalan"
                  className="underline underline-offset-2 hover:text-white"
                >
                  kebijakan reschedule
                </Link>
                .
              </p>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
