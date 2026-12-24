import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BriefcaseMedical,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  ExternalLink,
  Settings,
  Stethoscope,
  TrendingUp,
} from "lucide-react";
import type { AdminDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { cn } from "@/lib/utils/cn";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";
import type { AppointmentStatus } from "@/types/database.types";

interface AdminDashboardViewProps {
  context: ActiveClinicContext;
  data: AdminDashboardData;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

const STATUS_PILL: Record<AppointmentStatus, string> = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-emerald-200 bg-emerald-50 text-emerald-800",
  checked_in: "border-indigo-200 bg-indigo-50 text-indigo-800",
  completed: "border-[#DFC180]/70 bg-[#FAF7F2] text-[#7A5B24]",
  cancelled: "border-rose-200 bg-rose-50 text-rose-800",
  no_show: "border-rose-200 bg-rose-50 text-rose-800",
};

export function AdminDashboardView({ context, data }: AdminDashboardViewProps) {
  const isReadyForPublic =
    data.activeDoctorsCount > 0 &&
    data.activeServicesCount > 0 &&
    data.activeSchedulesCount > 0;

  const maxDaily = Math.max(...data.dailyTrend.map((p) => p.value), 1);
  const maxService = Math.max(...data.topServices.map((s) => s.value), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7DFD3] pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
            Executive Overview · {context.clinicName}
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-[#1C1B19] sm:text-3xl">
            Ringkasan Performa Klinik
          </h1>
          <p className="text-xs text-[#6B655D] sm:text-sm">
            Pantau pendapatan, okupansi jadwal, layanan terpopuler, dan kesiapan tim klinik Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/${context.clinicSlug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D7CCBC] bg-white px-4 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
            <span>Halaman Booking</span>
          </Link>
          <Link
            href="/dashboard/appointments"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
          >
            <CalendarCheck2 className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            <span>Kalender &amp; Janji</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-3xl border border-[#2F2D29] bg-[#1C1B19] p-6 text-[#FAF7F2] shadow-sm lg:col-span-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFC180]">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
                <span>Pendapatan 30 Hari</span>
              </span>
              <span className="rounded-full border border-[#DFC180]/35 bg-[#DFC180]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DFC180] tabular-nums">
                {data.paidInvoices30dCount} kuitansi lunas
              </span>
            </div>

            <div>
              <p className="font-serif text-3xl font-medium tracking-tight text-[#FAF7F2] tabular-nums sm:text-4xl">
                {formatIdr(data.paidRevenue30d)}
              </p>
              <p className="mt-1.5 text-xs text-[#CFC8BC] tabular-nums">
                Tagihan belum lunas:{" "}
                <strong className="text-[#FAF7F2]">{formatIdr(data.unpaidRevenueTotal)}</strong> (
                {data.unpaidInvoicesCount} kuitansi)
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 border-t border-white/10 pt-4">
            <Link
              href="/dashboard/reports"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#DFC180] px-5 text-xs font-semibold text-[#1C1B19] transition-colors hover:bg-[#E7CE95]"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>Laporan &amp; Ekspor CSV</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/billing"
              className="inline-flex h-10 items-center rounded-full border border-white/15 bg-white/5 px-4 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-white/10"
            >
              Buka Kasir
            </Link>
          </div>
        </section>

        <div className="grid gap-4 lg:col-span-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
              <p className="text-[11px] font-medium text-[#726B62]">Jadwal Hari Ini</p>
              <p className="mt-2 font-serif text-3xl font-medium text-[#1C1B19] tabular-nums">
                {data.todayCount}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378] tabular-nums">
                {data.upcomingWeekCount} dalam 7 hari
              </p>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
              <p className="text-[11px] font-medium text-[#726B62]">Perlu Konfirmasi</p>
              <p
                className={cn(
                  "mt-2 font-serif text-3xl font-medium tabular-nums",
                  data.pendingCount > 0 ? "text-amber-700" : "text-[#1C1B19]"
                )}
              >
                {data.pendingCount}
              </p>
              <Link
                href="/dashboard/appointments"
                className="mt-1 inline-block text-[11px] font-medium text-[#9B7532] hover:underline"
              >
                Tinjau →
              </Link>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
              <p className="text-[11px] font-medium text-[#726B62]">Total Pasien</p>
              <p className="mt-2 font-serif text-3xl font-medium text-[#1C1B19] tabular-nums">
                {data.totalPatientsCount}
              </p>
              <Link
                href="/dashboard/patients"
                className="mt-1 inline-block text-[11px] font-medium text-[#9B7532] hover:underline"
              >
                Direktori →
              </Link>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4">
              <p className="text-[11px] font-medium text-[#726B62]">Batal / No-Show</p>
              <p className="mt-2 font-serif text-3xl font-medium text-rose-700 tabular-nums">
                {data.cancelledOrNoShowRecentCount}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378]">30 hari terakhir</p>
            </div>
          </div>

          <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={cn(
                    "h-4 w-4",
                    isReadyForPublic ? "text-emerald-600" : "text-amber-600"
                  )}
                  aria-hidden="true"
                />
                <span className="text-xs font-semibold text-[#1C1B19]">
                  {isReadyForPublic
                    ? "Klinik Siap Terima Booking Online 24/7"
                    : "Lengkapi Master Data Klinik"}
                </span>
              </div>
              <Link
                href="/dashboard/settings"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9B7532] hover:underline"
              >
                <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pengaturan</span>
              </Link>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2.5 text-xs">
              <Link
                href="/dashboard/doctors"
                className="flex items-center justify-between rounded-2xl border border-[#EFE8DC] bg-[#FAF7F2] px-3 py-2.5 transition-colors hover:border-[#C59D4E]"
              >
                <span className="inline-flex items-center gap-1.5 text-[#5A554E]">
                  <Stethoscope className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                  Dokter
                </span>
                <strong className="text-[#1C1B19] tabular-nums">{data.activeDoctorsCount}</strong>
              </Link>

              <Link
                href="/dashboard/services"
                className="flex items-center justify-between rounded-2xl border border-[#EFE8DC] bg-[#FAF7F2] px-3 py-2.5 transition-colors hover:border-[#C59D4E]"
              >
                <span className="inline-flex items-center gap-1.5 text-[#5A554E]">
                  <BriefcaseMedical className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                  Layanan
                </span>
                <strong className="text-[#1C1B19] tabular-nums">{data.activeServicesCount}</strong>
              </Link>

              <Link
                href="/dashboard/schedules"
                className="flex items-center justify-between rounded-2xl border border-[#EFE8DC] bg-[#FAF7F2] px-3 py-2.5 transition-colors hover:border-[#C59D4E]"
              >
                <span className="inline-flex items-center gap-1.5 text-[#5A554E]">
                  <CalendarClock className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                  Jadwal
                </span>
                <strong className="text-[#1C1B19] tabular-nums">{data.activeSchedulesCount}</strong>
              </Link>
            </div>
          </section>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6 lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
            Tren 7 Hari Terakhir
          </p>
          <h2 className="mt-1 font-serif text-xl font-medium text-[#1C1B19]">
            Volume Kunjungan Harian
          </h2>
          <div className="mt-5 flex h-40 items-end gap-2.5">
            {data.dailyTrend.map((point) => {
              const pct = Math.round((point.value / maxDaily) * 100);
              return (
                <div key={point.label} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#1C1B19] tabular-nums">
                    {point.value}
                  </span>
                  <div className="flex h-28 w-full items-end rounded-xl bg-[#FAF7F2] p-1">
                    <div
                      className="w-full rounded-lg bg-[#1C1B19] transition-all"
                      style={{ height: `${Math.max(pct, point.value > 0 ? 12 : 4)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-[#726B62] tabular-nums">{point.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6 lg:col-span-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
            Layanan Paling Diminati
          </p>
          <h2 className="mt-1 font-serif text-xl font-medium text-[#1C1B19]">
            5 Tindakan Teratas (30 Hari)
          </h2>

          {data.topServices.length === 0 ? (
            <p className="mt-4 text-sm text-[#6B655D]">
              Belum ada data layanan dalam 30 hari terakhir.
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {data.topServices.map((item) => {
                const pct = Math.round((item.value / maxService) * 100);
                return (
                  <div key={item.label} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-[#1C1B19]">{item.label}</span>
                      <span className="shrink-0 font-semibold text-[#5A554E] tabular-nums">
                        {item.value} kunjungan
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#FAF7F2]">
                      <div
                        className="h-full rounded-full bg-[#C59D4E]"
                        style={{ width: `${Math.max(pct, 6)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE8DC] pb-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
              Agenda Terdekat
            </p>
            <h2 className="font-serif text-xl font-medium text-[#1C1B19]">
              Janji Temu Mendatang ({data.upcomingAppointments.length})
            </h2>
          </div>
          <Link
            href="/dashboard/appointments"
            className="text-xs font-semibold text-[#1C1B19] hover:text-[#9B7532]"
          >
            Lihat Semua Jadwal →
          </Link>
        </div>

        {data.upcomingAppointments.length === 0 ? (
          <p className="text-sm text-[#6B655D]">
            Belum ada janji temu mendatang. Bagikan tautan{" "}
            <strong className="text-[#1C1B19]">/{context.clinicSlug}</strong> agar pasien dapat
            mulai menjadwalkan kunjungan.
          </p>
        ) : (
          <div className="divide-y divide-[#EFE8DC]">
            {data.upcomingAppointments.map((appt) => (
              <div
                key={appt.id}
                className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div className="space-y-0.5 text-sm">
                  <p className="font-semibold text-[#1C1B19]">
                    {appt.patient_name} · {appt.service_name}
                  </p>
                  <p className="text-xs text-[#6B655D] tabular-nums">
                    {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                    {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)} ·{" "}
                    {appt.doctor_name}
                  </p>
                </div>
                <span
                  className={cn(
                    "inline-flex w-fit items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                    STATUS_PILL[appt.status]
                  )}
                >
                  {APPOINTMENT_STATUS_LABELS[appt.status]}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
