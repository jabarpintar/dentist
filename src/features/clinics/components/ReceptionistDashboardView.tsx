import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  Plus,
  ReceiptText,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { FrontOfficeCalendarBoard } from "@/features/clinics/components/FrontOfficeCalendarBoard";
import { QuickAppointmentActions } from "@/features/clinics/components/QuickAppointmentActions";
import type { ReceptionistDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";
import { buildWhatsAppReminderUrl } from "@/lib/utils/whatsapp";

interface ReceptionistDashboardViewProps {
  context: ActiveClinicContext;
  data: ReceptionistDashboardData;
}

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ReceptionistDashboardView({ context, data }: ReceptionistDashboardViewProps) {
  const todoItems = [
    {
      title: "Konfirmasi booking masuk",
      subtitle:
        data.pendingTotal > 0
          ? `${data.pendingTotal} janji temu menunggu konfirmasi & pengingat WA`
          : "Semua booking sudah terkonfirmasi rapi",
      count: data.pendingTotal,
      urgent: data.pendingTotal > 0,
      href: "#antrean-konfirmasi",
      actionLabel: data.pendingTotal > 0 ? "Proses" : "Beres",
      icon: BellRing,
    },
    {
      title: "Check-in kedatangan hari ini",
      subtitle:
        data.confirmedTodayTotal > 0
          ? `${data.confirmedTodayTotal} pasien terkonfirmasi menunggu check-in`
          : "Belum ada pasien terkonfirmasi yang belum check-in",
      count: data.confirmedTodayTotal,
      urgent: data.confirmedTodayTotal > 0,
      href: "#kalender-operasional",
      actionLabel: "Lihat",
      icon: UserCheck,
    },
    {
      title: "Tagihan belum lunas di Kasir",
      subtitle:
        data.unpaidInvoicesCount > 0
          ? `${data.unpaidInvoicesCount} kuitansi · total ${formatIdr(data.unpaidInvoicesTotal)}`
          : "Tidak ada tagihan tertunda hari ini",
      count: data.unpaidInvoicesCount,
      urgent: data.unpaidInvoicesCount > 0,
      href: "/dashboard/billing",
      actionLabel: "Kasir",
      icon: ReceiptText,
    },
    {
      title: "Follow-up CRM & aftercare",
      subtitle:
        data.dueFollowupsCount > 0
          ? `${data.dueFollowupsCount} pasien jatuh tempo untuk disapa via WA`
          : "Semua tindak lanjut pasien sudah terjadwal aman",
      count: data.dueFollowupsCount,
      urgent: data.dueFollowupsCount > 0,
      href: "/dashboard/crm",
      actionLabel: "CRM",
      icon: HeartHandshake,
    },
  ] as const;

  const activeTodoCount = todoItems.filter((item) => item.urgent).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E7DFD3] pb-5 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
            Front Office Command Center · {context.clinicName}
          </p>
          <h1 className="font-serif text-2xl font-medium tracking-tight text-[#1C1B19] sm:text-3xl">
            Operasional Meja Depan Hari Ini
          </h1>
          <p className="text-xs text-[#6B655D] sm:text-sm">
            Pantau prioritas tugas hari ini, kalender 7 hari, kedatangan pasien, dan kasir dalam satu layar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/billing"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D7CCBC] bg-white px-4 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
          >
            <ReceiptText className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
            <span>Buka Kasir</span>
          </Link>
          <Link
            href="/dashboard/appointments"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-5 text-xs font-medium text-[#FAF7F2] shadow-xs transition-colors hover:bg-[#2F2D29]"
          >
            <Plus className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            <span>Booking Walk-in</span>
          </Link>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-3xl border border-[#2F2D29] bg-[#1C1B19] p-5 text-[#FAF7F2] shadow-sm sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#DFC180]">
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                <span>What to Do Today</span>
              </div>
              <span className="rounded-full border border-[#DFC180]/40 bg-[#DFC180]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#DFC180] tabular-nums">
                {activeTodoCount > 0 ? `${activeTodoCount} prioritas` : "Semua beres"}
              </span>
            </div>

            <h2 className="mt-2 font-serif text-xl font-medium text-[#FAF7F2]">
              Daftar Tugas Sigap Resepsionis
            </h2>

            <div className="mt-4 space-y-2.5">
              {todoItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.title}
                    href={item.href}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3 transition-colors hover:border-[#DFC180]/50 hover:bg-white/10"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={
                          item.urgent
                            ? "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/20 text-amber-300"
                            : "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"
                        }
                      >
                        {item.urgent ? (
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#FAF7F2]">{item.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-[#BFB8AC]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-[#DFC180] group-hover:bg-[#DFC180] group-hover:text-[#1C1B19]">
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <div className="grid gap-5 lg:col-span-7">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
              <p className="text-[11px] font-medium text-[#726B62]">Jadwal Hari Ini</p>
              <p className="mt-2 font-serif text-3xl font-medium text-[#1C1B19] tabular-nums">
                {data.todayTotal}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378]">Total kunjungan aktif</p>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
              <p className="text-[11px] font-medium text-[#726B62]">Perlu Konfirmasi</p>
              <p className="mt-2 font-serif text-3xl font-medium text-amber-700 tabular-nums">
                {data.pendingTotal}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378]">Menunggu respons</p>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
              <p className="text-[11px] font-medium text-[#726B62]">Sudah Check-in</p>
              <p className="mt-2 font-serif text-3xl font-medium text-indigo-700 tabular-nums">
                {data.checkedInTotal}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378]">Di ruang tunggu/kursi</p>
            </div>

            <div className="rounded-3xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
              <p className="text-[11px] font-medium text-[#726B62]">Selesai Hari Ini</p>
              <p className="mt-2 font-serif text-3xl font-medium text-emerald-700 tabular-nums">
                {data.completedTodayTotal}
              </p>
              <p className="mt-1 text-[11px] text-[#8B8378]">Tindakan tuntas</p>
            </div>
          </div>

          <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                  Live Doctor Pulse
                </p>
                <h2 className="font-serif text-lg font-medium text-[#1C1B19]">
                  Beban Kursi Dokter Hari Ini
                </h2>
              </div>
              <Link
                href="/dashboard/schedules"
                className="text-xs font-semibold text-[#1C1B19] hover:text-[#9B7532]"
              >
                Lihat Jam Praktik →
              </Link>
            </div>

            {data.activeDoctors.length === 0 ? (
              <p className="mt-3 text-xs text-[#6B655D]">Belum ada dokter aktif terdaftar.</p>
            ) : (
              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {data.activeDoctors.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#EFE8DC] bg-[#FAF7F2] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#9B7532] ring-1 ring-[#E7DFD3]">
                        <Stethoscope className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="truncate text-xs font-semibold text-[#1C1B19]">
                        {doc.full_name}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#5A554E] ring-1 ring-[#E7DFD3] tabular-nums">
                      {doc.todayCount} pasien
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <div id="kalender-operasional">
        <FrontOfficeCalendarBoard
          clinicName={context.clinicName}
          clinicTimezone={context.clinicTimezone}
          todayIso={data.todayIso}
          days={data.calendarDays}
          appointments={data.calendarAppointments}
          doctors={data.activeDoctors}
        />
      </div>

      {data.pendingAppointments.length > 0 ? (
        <section
          id="antrean-konfirmasi"
          className="rounded-3xl border border-amber-200/80 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-700">
                Perlu Tindakan Cepat
              </p>
              <h2 className="font-serif text-xl font-medium text-[#1C1B19]">
                Booking Menunggu Konfirmasi ({data.pendingAppointments.length})
              </h2>
            </div>
          </div>

          <div className="divide-y divide-[#EFE8DC]">
            {data.pendingAppointments.map((appt) => {
              const waUrl = buildWhatsAppReminderUrl({
                patientPhone: appt.patient_phone,
                patientName: appt.patient_name,
                clinicName: context.clinicName,
                doctorName: appt.doctor_name,
                serviceName: appt.service_name,
                formattedDateTime: formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone),
                clinicTimezone: context.clinicTimezone,
              });

              return (
                <div
                  key={appt.id}
                  className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#1C1B19] tabular-nums">
                        {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                        {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                      </span>
                      <span className="rounded-full border border-[#DFD5C5] bg-[#FAF7F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#5A554E]">
                        {appt.source === "public_booking" ? "Booking Online" : "Walk-in"}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A554E] sm:text-sm">
                      <strong className="text-[#1C1B19]">{appt.patient_name}</strong> (
                      {appt.patient_phone}) · {appt.service_name} · {appt.doctor_name}
                    </p>
                  </div>
                  <QuickAppointmentActions
                    appointmentId={appt.id}
                    currentStatus={appt.status}
                    whatsappUrl={waUrl}
                  />
                </div>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
