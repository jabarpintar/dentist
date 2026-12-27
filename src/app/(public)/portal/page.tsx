import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  Clock,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import { BookingCodeLookupForm } from "@/features/booking/components/BookingCodeLookupForm";
import { listMyPatientAppointments } from "@/features/booking/queries/patient-portal-queries";
import { UserProfileWorkspace } from "@/features/profile/components/UserProfileWorkspace";
import { getCurrentUserProfile } from "@/features/profile/queries/profile-queries";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGoogleCalendarUrl } from "@/lib/utils/calendar";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Jadwal & Riwayat Saya",
  description:
    "Lihat jadwal kunjungan dokter gigi mendatang, ubah jadwal mandiri, atau pesan ulang kunjungan Anda dengan cepat.",
};

const PATIENT_BENEFITS = [
  {
    icon: CalendarCheck2,
    title: "Cek Jadwal Terdekat",
    description: "Pantau hari, jam, dokter, dan status konfirmasi kunjungan Anda dalam satu tempat.",
  },
  {
    icon: RefreshCw,
    title: "Ubah Jadwal Mandiri",
    description: "Perlu geser jam kunjungan? Atur ulang langsung dari ponsel tanpa menunggu balasan chat.",
  },
  {
    icon: ShieldCheck,
    title: "Booking Ulang Lebih Cepat",
    description: "Data profil Anda tersimpan aman sehingga pemesanan kontrol berikutnya jauh lebih praktis.",
  },
] as const;

export default async function PatientPortalPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="min-h-screen bg-[#FAF7F2] text-[#1C1B19]">
        <header className="sticky top-0 z-30 border-b border-[#E7DFD3]/80 bg-[#FAF7F2]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
            <Link href="/" aria-label="Beranda Rehani Dental Boutique">
              <RehaniLogo variant="dark" compact />
            </Link>
            <div className="flex items-center gap-2 sm:gap-3">
              <Link
                href="/rehani-dental-boutique/book"
                className="hidden rounded-full px-3.5 py-2 text-xs font-medium text-[#5A554E] transition-colors hover:bg-[#EFE7DA] hover:text-[#1C1B19] sm:inline-flex"
              >
                Buat Janji Tanpa Login
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-[#D7CCBC] bg-white px-3.5 py-2 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19]"
              >
                Masuk Staf
              </Link>
            </div>
          </div>
        </header>

        <main className="mx-auto grid max-w-5xl items-center gap-8 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-12">
          <div className="order-1 rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-6 shadow-sm sm:p-8 lg:order-2 lg:col-span-6">
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#8A6420]">
                Tanpa Wajib Login Gmail
              </p>
              <h1 className="font-serif text-2xl font-semibold tracking-tight text-[#211A13] sm:text-3xl">
                Cek Jadwal Saya
              </h1>
              <p className="text-sm leading-relaxed text-[#6B5D4C]">
                Masukkan kode booking dan nomor WhatsApp yang Anda gunakan saat mendaftar untuk
                melihat detail, mengubah jadwal, atau membatalkan kunjungan.
              </p>
            </div>

            <div className="mt-5">
              <BookingCodeLookupForm clinicSlug="rehani-dental-boutique" />
            </div>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <span className="w-full border-t border-[#E3D7C0]" />
              </div>
              <div className="relative flex justify-center text-[11px]">
                <span className="bg-[#FFFDF8] px-3 text-[#6B5D4C]">
                  Atau lihat seluruh riwayat dengan Google (Opsional)
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <GoogleSignInButton
                nextPath="/portal"
                variant="outline"
                className="h-11 w-full rounded-full border-[#C9B896] bg-white text-xs font-semibold text-[#211A13] hover:bg-[#F3ECDD]"
                label="Lanjutkan dengan Akun Google"
              />

              <Link
                href="/#booking"
                className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#E3D7C0] bg-[#FAF6EE] px-5 text-xs font-semibold text-[#211A13] transition-colors hover:border-[#211A13] hover:bg-white"
              >
                <span>Belum punya jadwal? Booking Online</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#8A6420]" aria-hidden="true" />
              </Link>

              <p className="text-center text-xs leading-relaxed text-[#6B5D4C]">
                Booking online tanpa biaya di muka. Pembayaran dilakukan di klinik setelah
                pemeriksaan.
              </p>
            </div>

            <div className="mt-6 border-t border-[#E3D7C0] pt-4 text-center text-xs text-[#6B5D4C]">
              Anda dokter atau staf klinik?{" "}
              <Link href="/login" className="font-semibold text-[#211A13] hover:text-[#8A6420] hover:underline">
                Masuk Workspace Klinik
              </Link>
            </div>
          </div>

          <div className="order-2 space-y-6 lg:order-1 lg:col-span-6">
            <div className="space-y-3">
              <h2 className="font-serif text-3xl font-medium leading-tight tracking-tight text-[#1C1B19] sm:text-4xl">
                Semua jadwal &amp; riwayat perawatan gigi Anda, rapi dalam satu layar.
              </h2>
              <p className="text-sm leading-relaxed text-[#5A554E] sm:text-base">
                Dirancang ramah untuk ponsel agar Anda tidak perlu mencari-cari ulang pesan chat
                saat ingin mengecek jam kunjungan atau jadwal kontrol.
              </p>
            </div>

            <div className="space-y-4">
              {PATIENT_BENEFITS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-2xl border border-[#E7DFD3] bg-white/80 p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FAF7F2] text-[#9B7532] ring-1 ring-[#E7DFD3]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold text-[#1C1B19]">{item.title}</p>
                      <p className="text-xs leading-relaxed text-[#5A554E]">{item.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const [appointments, userProfile] = await Promise.all([
    listMyPatientAppointments(),
    getCurrentUserProfile(),
  ]);
  const nowMs = Date.now();

  const upcomingAppointments = appointments
    .filter(
      (item) =>
        new Date(item.starts_at).getTime() >= nowMs &&
        (item.status === "pending" || item.status === "confirmed" || item.status === "checked_in")
    )
    .sort((a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime());

  const pastAppointments = appointments.filter(
    (item) => !upcomingAppointments.some((u) => u.appointment_id === item.appointment_id)
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1B19]">
      <header className="sticky top-0 z-30 border-b border-[#E7DFD3]/80 bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" aria-label="Beranda Rehani Dental Boutique">
              <RehaniLogo variant="dark" compact />
            </Link>
            <span className="hidden h-5 w-px bg-[#DFD5C5] sm:inline-block" aria-hidden="true" />
            <div className="hidden sm:block">
              <p className="text-xs font-semibold text-[#1C1B19]">Jadwal &amp; Riwayat Saya</p>
              <p className="text-[11px] text-[#726B62]">{user.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/rehani-dental-boutique/book"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1C1B19] px-4 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
            >
              <span>Buat Janji</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            </Link>
            <form action={signOutAction}>
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="h-9 rounded-full border-[#D7CCBC] bg-white px-3.5 text-xs"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Keluar</span>
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <div className="space-y-1">
          <h1 className="font-serif text-2xl font-medium tracking-tight text-[#1C1B19] sm:text-3xl">
            Jadwal &amp; Riwayat Saya
          </h1>
          <p className="text-xs text-[#6B655D] sm:text-sm">
            Masuk sebagai <strong className="text-[#1C1B19]">{user.email}</strong>
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
            <p className="text-xs text-[#726B62]">Jadwal Mendatang</p>
            <p className="mt-1 font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
              {upcomingAppointments.length}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E7DFD3] bg-white p-4 sm:p-5">
            <p className="text-xs text-[#726B62]">Riwayat Kunjungan</p>
            <p className="mt-1 font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
              {pastAppointments.length}
            </p>
          </div>
        </div>

        <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6">
          <div className="mb-4 space-y-1">
            <h2 className="font-serif text-xl font-medium text-[#1C1B19]">
              Janji Temu Mendatang ({upcomingAppointments.length})
            </h2>
            <p className="text-xs text-[#6B655D]">
              Lihat jadwal terdekat Anda, simpan ke Google Calendar, atau ubah jadwal bila
              diperlukan.
            </p>
          </div>

          {upcomingAppointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DFD5C5] bg-[#FAF7F2] p-6 text-center">
              <p className="text-sm font-medium text-[#1C1B19]">
                Belum ada jadwal kunjungan mendatang.
              </p>
              <p className="mt-1 text-xs text-[#6B655D]">
                Anda bisa memilih layanan dan jam dokter yang tersedia sekarang.
              </p>
              <Link
                href="/rehani-dental-boutique/book"
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-full bg-[#1C1B19] px-5 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
              >
                <span>Jadwalkan Kunjungan Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#EFE8DC]">
              {upcomingAppointments.map((appt) => {
                const confirmationUrl = `/${appt.clinic_slug}/booking/${appt.appointment_id}?token=${encodeURIComponent(appt.booking_token)}`;
                const calendarUrl = buildGoogleCalendarUrl({
                  uid: appt.appointment_id,
                  title: `${appt.service_name} — ${appt.clinic_name}`,
                  description: `Pasien: ${appt.patient_name}\nDokter: ${appt.doctor_name}\nLayanan: ${appt.service_name} (${appt.duration_minutes} menit)`,
                  location: appt.clinic_address,
                  startsAtIso: appt.starts_at,
                  endsAtIso: appt.ends_at,
                });

                return (
                  <div
                    key={appt.appointment_id}
                    className="flex flex-col justify-between gap-4 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1C1B19] tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-[#9B7532]" aria-hidden="true" />
                          {formatDateTimeInTimezone(appt.starts_at, appt.clinic_timezone)} –{" "}
                          {formatTimeInTimezone(appt.ends_at, appt.clinic_timezone)}
                        </span>
                        <Badge variant="secondary">
                          {APPOINTMENT_STATUS_LABELS[appt.status]}
                        </Badge>
                      </div>
                      <p className="font-medium text-[#1C1B19]">
                        {appt.service_name} · {appt.doctor_name}
                      </p>
                      <p className="text-xs text-[#6B655D]">
                        {appt.clinic_name}
                        {appt.clinic_address ? ` · ${appt.clinic_address}` : ""}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-10 rounded-full border-[#D7CCBC]"
                      >
                        <a href={calendarUrl} target="_blank" rel="noopener noreferrer">
                          <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                          <span>Kalender</span>
                        </a>
                      </Button>
                      <Button
                        asChild
                        size="sm"
                        className="h-10 rounded-full bg-[#1C1B19] text-[#FAF7F2] hover:bg-[#2F2D29]"
                      >
                        <Link href={confirmationUrl}>Kelola Jadwal</Link>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[#E7DFD3] bg-white p-5 sm:p-6">
          <div className="mb-4 space-y-1">
            <h2 className="font-serif text-xl font-medium text-[#1C1B19]">
              Riwayat Kunjungan ({pastAppointments.length})
            </h2>
            <p className="text-xs text-[#6B655D]">
              Daftar kunjungan sebelumnya dan tombol cepat untuk booking ulang di klinik yang sama.
            </p>
          </div>

          {pastAppointments.length === 0 ? (
            <p className="text-sm text-[#6B655D]">Belum ada riwayat kunjungan sebelumnya.</p>
          ) : (
            <div className="divide-y divide-[#EFE8DC]">
              {pastAppointments.map((appt) => (
                <div
                  key={appt.appointment_id}
                  className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#1C1B19] tabular-nums">
                        {formatDateTimeInTimezone(appt.starts_at, appt.clinic_timezone)}
                      </span>
                      <Badge variant="outline">{APPOINTMENT_STATUS_LABELS[appt.status]}</Badge>
                    </div>
                    <p className="text-[#1C1B19]">
                      {appt.service_name} · {appt.doctor_name}
                    </p>
                    <p className="text-xs text-[#6B655D]">{appt.clinic_name}</p>
                  </div>

                  <Button
                    asChild
                    variant="outline"
                    size="sm"
                    className="h-10 rounded-full border-[#D7CCBC]"
                  >
                    <Link href={`/${appt.clinic_slug}/book`}>Booking Ulang</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        {userProfile ? (
          <UserProfileWorkspace profile={userProfile} roleLabel="Pasien" />
        ) : null}
      </main>
    </div>
  );
}
