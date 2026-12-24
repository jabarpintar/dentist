import type { Metadata } from "next";
import Link from "next/link";
import { CalendarPlus, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signOutAction } from "@/features/auth/actions/auth-actions";
import { GoogleSignInButton } from "@/features/auth/components/GoogleSignInButton";
import { listMyPatientAppointments } from "@/features/booking/queries/patient-portal-queries";
import { UserProfileWorkspace } from "@/features/profile/components/UserProfileWorkspace";
import { getCurrentUserProfile } from "@/features/profile/queries/profile-queries";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { buildGoogleCalendarUrl } from "@/lib/utils/calendar";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Portal Pasien",
  description: "Kelola jadwal janji temu dan riwayat kunjungan dokter gigi Anda.",
};

export default async function PatientPortalPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="min-h-screen bg-muted/20">
        <header className="border-b border-border bg-background">
          <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
            <Link href="/" className="text-base font-semibold tracking-tight">
              dentist
            </Link>
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Masuk Staf Klinik</Link>
            </Button>
          </div>
        </header>

        <main className="mx-auto flex max-w-md flex-col justify-center px-4 py-16 sm:px-6">
          <Card>
            <CardHeader>
              <CardTitle>Portal Pasien</CardTitle>
              <CardDescription>
                Masuk dengan akun Gmail Anda untuk melihat jadwal janji temu mendatang, mengubah
                jadwal, atau memesan ulang kunjungan dengan cepat.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <GoogleSignInButton
                nextPath="/portal"
                variant="default"
                className="w-full"
                label="Masuk dengan Google (Gmail)"
              />
              <p className="text-center text-xs text-muted-foreground">
                Tidak wajib login untuk booking pertama kali—Anda tetap bisa langsung membuka link
                halaman klinik pilihan Anda.
              </p>
            </CardContent>
            <CardFooter className="justify-center border-t border-border pt-4 text-xs text-muted-foreground">
              <span>
                Anda staf atau dokter klinik?{" "}
                <Link href="/login" className="font-medium text-primary hover:underline">
                  Masuk di sini
                </Link>
              </span>
            </CardFooter>
          </Card>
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
    <div className="min-h-screen bg-muted/20">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <Link href="/" className="text-base font-semibold tracking-tight">
              Portal Pasien
            </Link>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="sm">
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Janji Temu Mendatang ({upcomingAppointments.length})
            </CardTitle>
            <CardDescription>
              Lihat jadwal terdekat Anda, simpan ke kalender, atau ubah jadwal bila diperlukan.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada janji temu mendatang yang terhubung dengan akun {user.email}.
              </p>
            ) : (
              <div className="divide-y divide-border">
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
                      className="flex flex-col justify-between gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-foreground">
                            {formatDateTimeInTimezone(appt.starts_at, appt.clinic_timezone)} –{" "}
                            {formatTimeInTimezone(appt.ends_at, appt.clinic_timezone)}
                          </span>
                          <Badge variant="secondary">
                            {APPOINTMENT_STATUS_LABELS[appt.status]}
                          </Badge>
                        </div>
                        <p className="font-medium text-foreground">
                          {appt.service_name} · {appt.doctor_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {appt.clinic_name}
                          {appt.clinic_address ? ` · ${appt.clinic_address}` : ""}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Button asChild variant="outline" size="sm">
                          <a href={calendarUrl} target="_blank" rel="noopener noreferrer">
                            <CalendarPlus className="h-4 w-4" />
                            <span>Kalender</span>
                          </a>
                        </Button>
                        <Button asChild size="sm">
                          <Link href={confirmationUrl}>Kelola Jadwal</Link>
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Riwayat Kunjungan ({pastAppointments.length})
            </CardTitle>
            <CardDescription>
              Daftar kunjungan sebelumnya dan tombol cepat untuk booking ulang di klinik yang sama.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {pastAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">Belum ada riwayat kunjungan.</p>
            ) : (
              <div className="divide-y divide-border">
                {pastAppointments.map((appt) => (
                  <div
                    key={appt.appointment_id}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {formatDateTimeInTimezone(appt.starts_at, appt.clinic_timezone)}
                        </span>
                        <Badge variant="outline">{APPOINTMENT_STATUS_LABELS[appt.status]}</Badge>
                      </div>
                      <p className="text-foreground">
                        {appt.service_name} · {appt.doctor_name}
                      </p>
                      <p className="text-xs text-muted-foreground">{appt.clinic_name}</p>
                    </div>

                    <Button asChild variant="outline" size="sm">
                      <Link href={`/${appt.clinic_slug}/book`}>Booking Ulang</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {userProfile ? (
          <UserProfileWorkspace profile={userProfile} roleLabel="Pasien" />
        ) : null}
      </main>
    </div>
  );
}
