import Link from "next/link";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  FileHeart,
  Stethoscope,
  Users,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { QuickAppointmentActions } from "@/features/clinics/components/QuickAppointmentActions";
import type { DoctorDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { cn } from "@/lib/utils/cn";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";
import type { AppointmentStatus } from "@/types/database.types";

interface DoctorDashboardViewProps {
  context: ActiveClinicContext;
  data: DoctorDashboardData;
}

const STATUS_RAIL: Record<AppointmentStatus, { bar: string; badge: string }> = {
  checked_in: {
    bar: "bg-indigo-500",
    badge: "border-indigo-200 bg-indigo-50 text-indigo-800",
  },
  confirmed: {
    bar: "bg-emerald-500",
    badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  pending: {
    bar: "bg-amber-400",
    badge: "border-amber-200 bg-amber-50 text-amber-800",
  },
  completed: {
    bar: "bg-[#9B7532]",
    badge: "border-[#DFC180]/70 bg-[#FAF7F2] text-[#7A5B24]",
  },
  cancelled: {
    bar: "bg-rose-400",
    badge: "border-rose-200 bg-rose-50 text-rose-800",
  },
  no_show: {
    bar: "bg-rose-400",
    badge: "border-rose-200 bg-rose-50 text-rose-800",
  },
};

export function DoctorDashboardView({ context, data }: DoctorDashboardViewProps) {
  const doctorName = data.doctorProfile?.full_name ?? "Dokter";

  const activeToday = data.todayAppointments.filter((a) => a.status !== "cancelled");
  const completedToday = activeToday.filter((a) => a.status === "completed").length;
  const progressPct =
    activeToday.length > 0 ? Math.round((completedToday / activeToday.length) * 100) : 0;

  const nextPatient =
    activeToday.find((a) => a.status === "checked_in") ??
    activeToday.find((a) => a.status === "confirmed") ??
    activeToday.find((a) => a.status === "pending") ??
    null;

  const maxLoad = Math.max(...data.dailyLoad.map((p) => p.value), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7DFD3] pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
            Workspace Klinis Dokter · {context.clinicName}
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-[#1C1B19] sm:text-3xl">
            Halo, {doctorName}
          </h1>
          <p className="text-xs text-[#6B655D] sm:text-sm">
            {data.doctorProfile?.specialty
              ? `${data.doctorProfile.specialty} · Agenda praktik & rekam medis hari ini`
              : `Agenda praktik & akses cepat rekam medis pasien hari ini`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/patients"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D7CCBC] bg-white px-4 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
          >
            <Users className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
            <span>Direktori EMR</span>
          </Link>
          <Link
            href="/dashboard/schedules"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
          >
            <CalendarClock className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            <span>Jadwal &amp; Cuti</span>
          </Link>
        </div>
      </div>

      {!data.doctorProfile ? (
        <Alert>
          <AlertDescription>
            Akun staf Anda belum ditautkan ke profil dokter. Minta Admin Klinik untuk menautkan akun
            Anda di menu <strong>Dokter</strong> agar antrean pasien tampil di sini.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-12">
            <section className="flex flex-col justify-between rounded-3xl border border-[#2F2D29] bg-[#1C1B19] p-6 text-[#FAF7F2] shadow-sm lg:col-span-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFC180]">
                    <Stethoscope className="h-4 w-4" aria-hidden="true" />
                    <span>Next Patient Up</span>
                  </span>
                  {nextPatient ? (
                    <span className="rounded-full border border-[#DFC180]/40 bg-[#DFC180]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DFC180]">
                      {APPOINTMENT_STATUS_LABELS[nextPatient.status]}
                    </span>
                  ) : null}
                </div>

                {nextPatient ? (
                  <div className="space-y-3">
                    <div>
                      <p className="font-mono text-xs text-[#CFC8BC] tabular-nums">
                        {formatTimeInTimezone(nextPatient.starts_at, context.clinicTimezone)} –{" "}
                        {formatTimeInTimezone(nextPatient.ends_at, context.clinicTimezone)} WIB ·{" "}
                        {nextPatient.duration_minutes} menit
                      </p>
                      <h2 className="mt-1 font-serif text-2xl font-medium text-[#FAF7F2] sm:text-3xl">
                        {nextPatient.patient_name}
                      </h2>
                      <p className="mt-1 text-sm text-[#DFD8CE]">{nextPatient.service_name}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <Link
                        href={`/dashboard/patients/${nextPatient.patient_id}`}
                        className="inline-flex h-11 items-center gap-2 rounded-full bg-[#DFC180] px-5 text-xs font-semibold text-[#1C1B19] transition-colors hover:bg-[#E7CE95]"
                      >
                        <FileHeart className="h-4 w-4" aria-hidden="true" />
                        <span>Buka EMR &amp; Odontogram</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2 py-4">
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                      <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-[#FAF7F2]">
                      Tidak ada antrean aktif saat ini
                    </h2>
                    <p className="text-xs leading-relaxed text-[#BFB8AC]">
                      Seluruh pasien terjadwal hari ini sudah tuntas atau belum ada jadwal masuk.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="grid gap-4 lg:col-span-6">
              <div className="rounded-3xl border border-[#E7DFD3] bg-white p-5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1C1B19]">Progres Sesi Hari Ini</span>
                  <span className="font-medium text-[#726B62] tabular-nums">
                    {completedToday} / {activeToday.length} selesai ({progressPct}%)
                  </span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-[#EFE7DA]">
                  <div
                    className="h-full rounded-full bg-[#1C1B19] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
                  <p className="text-[11px] font-medium text-[#726B62]">Pasien Hari Ini</p>
                  <p className="mt-1.5 font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
                    {activeToday.length}
                  </p>
                </div>
                <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
                  <p className="text-[11px] font-medium text-[#726B62]">Sesi Mingguan</p>
                  <p className="mt-1.5 font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
                    {data.weeklySchedulesCount}
                  </p>
                </div>
                <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
                  <p className="text-[11px] font-medium text-[#726B62]">Cuti / Override</p>
                  <p className="mt-1.5 font-serif text-2xl font-medium text-[#9B7532] tabular-nums sm:text-3xl">
                    {data.upcomingOverridesCount}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8DC] pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                  My Today Timeline
                </p>
                <h2 className="font-serif text-xl font-medium text-[#1C1B19]">
                  Daftar Pasien Anda Hari Ini ({data.todayAppointments.length})
                </h2>
              </div>
              <Link
                href="/dashboard/appointments"
                className="text-xs font-semibold text-[#1C1B19] hover:text-[#9B7532]"
              >
                Lihat Semua Jadwal →
              </Link>
            </div>

            {data.todayAppointments.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#DFD5C5] bg-[#FAF7F2] px-5 py-8 text-center text-sm text-[#6B655D]">
                Belum ada pasien terjadwal pada praktik Anda untuk hari ini.
              </div>
            ) : (
              <div className="space-y-3">
                {data.todayAppointments.map((appt) => {
                  const rail = STATUS_RAIL[appt.status];
                  return (
                    <div
                      key={appt.id}
                      className="relative flex flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-[#E7DFD3] bg-[#FAF7F2]/70 p-4 pl-5 transition-colors hover:border-[#C59D4E]/70 hover:bg-white sm:flex-row sm:items-center"
                    >
                      <span
                        aria-hidden="true"
                        className={cn("absolute inset-y-0 left-0 w-1.5", rail.bar)}
                      />

                      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-5">
                        <div className="min-w-[110px] shrink-0">
                          <p className="inline-flex items-center gap-1 font-mono text-sm font-semibold text-[#1C1B19] tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                            {formatTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                            {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                          </p>
                          <p className="text-[11px] text-[#726B62] tabular-nums">
                            {appt.duration_minutes} menit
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
                                rail.badge
                              )}
                            >
                              {APPOINTMENT_STATUS_LABELS[appt.status]}
                            </span>
                          </div>
                          <p className="text-xs text-[#5A554E]">
                            {appt.service_name}
                            {appt.patient_phone ? ` · ${appt.patient_phone}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/dashboard/patients/${appt.patient_id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#D4C7B4] bg-white px-3 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
                        >
                          <FileHeart className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                          <span>EMR</span>
                        </Link>
                        <QuickAppointmentActions
                          appointmentId={appt.id}
                          currentStatus={appt.status}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-12">
            <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6 lg:col-span-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                Beban 7 Hari ke Depan
              </p>
              <h2 className="mt-1 font-serif text-lg font-medium text-[#1C1B19]">
                Kepadatan Jadwal Praktik
              </h2>
              <div className="mt-5 flex h-36 items-end gap-2">
                {data.dailyLoad.map((point) => {
                  const pct = Math.round((point.value / maxLoad) * 100);
                  return (
                    <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-[#1C1B19] tabular-nums">
                        {point.value}
                      </span>
                      <div className="flex h-24 w-full items-end rounded-xl bg-[#FAF7F2] p-1">
                        <div
                          className="w-full rounded-lg bg-[#1C1B19] transition-all"
                          style={{ height: `${Math.max(pct, point.value > 0 ? 14 : 4)}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-[#726B62] tabular-nums">{point.label}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                    Agenda Mendatang
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-medium text-[#1C1B19]">
                    Pasien Setelah Hari Ini
                  </h2>
                </div>
                <Link
                  href="/dashboard/appointments"
                  className="text-xs font-semibold text-[#1C1B19] hover:text-[#9B7532]"
                >
                  Semua →
                </Link>
              </div>

              {data.upcomingAppointments.length === 0 ? (
                <p className="text-sm text-[#6B655D]">
                  Belum ada janji temu terjadwal untuk beberapa hari ke depan.
                </p>
              ) : (
                <div className="divide-y divide-[#EFE8DC]">
                  {data.upcomingAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#1C1B19]">
                          {appt.patient_name} · {appt.service_name}
                        </p>
                        <p className="text-xs text-[#6B655D] tabular-nums">
                          {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                          {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                        </p>
                      </div>
                      <Link
                        href={`/dashboard/patients/${appt.patient_id}`}
                        className="rounded-full border border-[#DFD5C5] bg-[#FAF7F2] px-3 py-1 text-xs font-medium text-[#1C1B19] hover:border-[#1C1B19]"
                      >
                        EMR →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
