"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarDays, Clock, Plus, Stethoscope } from "lucide-react";
import { QuickAppointmentActions } from "@/features/clinics/components/QuickAppointmentActions";
import type {
  FrontOfficeCalendarAppointment,
  FrontOfficeCalendarDay,
  FrontOfficeDoctorPulse,
} from "@/features/clinics/queries/dashboard-queries";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { cn } from "@/lib/utils/cn";
import { buildWhatsAppReminderUrl } from "@/lib/utils/whatsapp";
import type { AppointmentStatus } from "@/types/database.types";

interface FrontOfficeCalendarBoardProps {
  clinicName: string;
  clinicTimezone: string;
  todayIso: string;
  days: FrontOfficeCalendarDay[];
  appointments: FrontOfficeCalendarAppointment[];
  doctors: FrontOfficeDoctorPulse[];
}

const STATUS_STYLE: Record<AppointmentStatus, { bar: string; badge: string }> = {
  pending: {
    bar: "bg-amber-400",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  },
  confirmed: {
    bar: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  checked_in: {
    bar: "bg-indigo-500",
    badge: "bg-indigo-50 text-indigo-800 border-indigo-200",
  },
  completed: {
    bar: "bg-[#9B7532]",
    badge: "bg-[#FAF7F2] text-[#7A5B24] border-[#DFC180]/70",
  },
  cancelled: {
    bar: "bg-rose-400",
    badge: "bg-rose-50 text-rose-800 border-rose-200",
  },
  no_show: {
    bar: "bg-rose-400",
    badge: "bg-rose-50 text-rose-800 border-rose-200",
  },
};

export function FrontOfficeCalendarBoard({
  clinicName,
  clinicTimezone,
  todayIso,
  days,
  appointments,
  doctors,
}: FrontOfficeCalendarBoardProps) {
  const [selectedDate, setSelectedDate] = React.useState(todayIso);
  const [selectedDoctorId, setSelectedDoctorId] = React.useState<string>("all");
  const [selectedStatus, setSelectedStatus] = React.useState<string>("all");

  const filteredAppointments = React.useMemo(() => {
    return appointments.filter((appt) => {
      if (appt.dateIso !== selectedDate) return false;
      if (selectedDoctorId !== "all" && appt.doctor_id !== selectedDoctorId) return false;
      if (selectedStatus !== "all" && appt.status !== selectedStatus) return false;
      return true;
    });
  }, [appointments, selectedDate, selectedDoctorId, selectedStatus]);

  return (
    <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#EFE8DC] pb-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kalender Operasional 7 Hari</span>
          </div>
          <h2 className="font-serif text-xl font-medium text-[#1C1B19] sm:text-2xl">
            Timeline Jadwal &amp; Antrean Dokter
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/appointments"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-4 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
          >
            <Plus className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            <span>Booking Walk-in</span>
          </Link>
        </div>
      </div>

      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {days.map((day, idx) => {
          const isSelected = day.dateIso === selectedDate;
          const topLabel = idx === 0 ? "Hari Ini" : idx === 1 ? "Besok" : day.shortDay;
          return (
            <button
              key={day.dateIso}
              type="button"
              onClick={() => setSelectedDate(day.dateIso)}
              className={cn(
                "flex min-w-[78px] shrink-0 flex-col items-center rounded-2xl border px-3 py-2.5 text-center transition-all",
                isSelected
                  ? "border-[#1C1B19] bg-[#1C1B19] text-[#FAF7F2] shadow-xs"
                  : "border-[#E7DFD3] bg-[#FAF7F2] text-[#1C1B19] hover:border-[#C59D4E]"
              )}
            >
              <span
                className={cn(
                  "text-[10px] font-semibold uppercase tracking-wider",
                  isSelected ? "text-[#DFC180]" : "text-[#8B8378]"
                )}
              >
                {topLabel}
              </span>
              <span className="mt-0.5 font-serif text-lg font-medium leading-none tabular-nums">
                {day.dayNum}
              </span>
              <span
                className={cn(
                  "mt-1 text-[10px] tabular-nums",
                  isSelected ? "text-[#CFC8BC]" : "text-[#726B62]"
                )}
              >
                {day.count > 0 ? `${day.count} jadwal` : "Kosong"}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedDoctorId("all")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
              selectedDoctorId === "all"
                ? "border-[#1C1B19] bg-[#1C1B19] text-[#FAF7F2]"
                : "border-[#E7DFD3] bg-white text-[#5A554E] hover:border-[#C59D4E]"
            )}
          >
            Semua Dokter
          </button>
          {doctors.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setSelectedDoctorId(doc.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                selectedDoctorId === doc.id
                  ? "border-[#1C1B19] bg-[#1C1B19] text-[#FAF7F2]"
                  : "border-[#E7DFD3] bg-white text-[#5A554E] hover:border-[#C59D4E]"
              )}
            >
              {doc.full_name}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter status janji temu"
          value={selectedStatus}
          onChange={(event) => setSelectedStatus(event.target.value)}
          className="h-9 rounded-full border border-[#DFD5C5] bg-[#FAF7F2] px-3 text-xs font-medium text-[#1C1B19] focus:border-[#C59D4E] focus:outline-none"
        >
          <option value="all">Semua Status</option>
          <option value="pending">Perlu Konfirmasi</option>
          <option value="confirmed">Terkonfirmasi</option>
          <option value="checked_in">Sudah Check-in</option>
          <option value="completed">Selesai</option>
        </select>
      </div>

      <div className="mt-5">
        {filteredAppointments.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#DFD5C5] bg-[#FAF7F2] px-5 py-10 text-center">
            <p className="text-sm font-medium text-[#1C1B19]">
              Belum ada jadwal pasien pada tanggal dan filter ini.
            </p>
            <p className="mt-1 text-xs text-[#6B655D]">
              Slot masih longgar — Anda bisa memasukkan booking walk-in atau pilih hari lain di atas.
            </p>
            <Link
              href="/dashboard/appointments"
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 text-xs font-medium text-[#FAF7F2] hover:bg-[#2F2D29]"
            >
              <Plus className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
              <span>Buat Booking Walk-in</span>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredAppointments.map((appt) => {
              const style = STATUS_STYLE[appt.status];
              const waUrl = buildWhatsAppReminderUrl({
                patientPhone: appt.patient_phone,
                patientName: appt.patient_name,
                clinicName,
                doctorName: appt.doctor_name,
                serviceName: appt.service_name,
                formattedDateTime: appt.formattedDateTime,
                clinicTimezone,
              });

              return (
                <div
                  key={appt.id}
                  className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[#E7DFD3] bg-[#FAF7F2]/65 p-4 pl-5 transition-colors hover:border-[#C59D4E]/70 hover:bg-white sm:flex-row sm:items-center"
                >
                  <span
                    aria-hidden="true"
                    className={cn("absolute inset-y-0 left-0 w-1.5", style.bar)}
                  />

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-5">
                    <div className="min-w-[110px] shrink-0">
                      <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#1C1B19] tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                        {appt.startTimeLabel} – {appt.endTimeLabel}
                      </p>
                      <p className="text-[11px] text-[#726B62] tabular-nums">
                        {appt.duration_minutes} menit ·{" "}
                        {appt.source === "public_booking" ? "Online" : "Walk-in"}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1C1B19]">
                          {appt.patient_name}
                        </span>
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                            style.badge
                          )}
                        >
                          {APPOINTMENT_STATUS_LABELS[appt.status]}
                        </span>
                      </div>
                      <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A554E]">
                        <span className="font-medium text-[#1C1B19]">{appt.service_name}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Stethoscope className="h-3 w-3 text-[#9B7532]" aria-hidden="true" />
                          {appt.doctor_name}
                        </span>
                        {appt.patient_phone ? (
                          <>
                            <span>·</span>
                            <span className="tabular-nums">{appt.patient_phone}</span>
                          </>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    <QuickAppointmentActions
                      appointmentId={appt.id}
                      currentStatus={appt.status}
                      whatsappUrl={waUrl}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
