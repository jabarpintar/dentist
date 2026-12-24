import Link from "next/link";
import { DailyBarChart, HorizontalBreakdownChart } from "@/components/shared/DashboardCharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickAppointmentActions } from "@/features/clinics/components/QuickAppointmentActions";
import type { DoctorDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";

interface DoctorDashboardViewProps {
  context: ActiveClinicContext;
  data: DoctorDashboardData;
}

export function DoctorDashboardView({ context, data }: DoctorDashboardViewProps) {
  const doctorName = data.doctorProfile?.full_name ?? "Dokter";

  return (
    <>
      <PageHeader
        title={`Halo, ${doctorName}`}
        description={
          data.doctorProfile
            ? `Agenda praktik Anda hari ini di ${context.clinicName} · ${context.clinicTimezone}`
            : `Akun Anda terdaftar sebagai Dokter di ${context.clinicName}.`
        }
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/schedules">Atur Jadwal &amp; Izin Libur</Link>
          </Button>
        }
      />

      {!data.doctorProfile ? (
        <Alert>
          <AlertDescription>
            Akun staf Anda belum ditautkan ke profil dokter. Minta Admin Klinik untuk menautkan akun
            Anda di menu <strong>Dokter</strong> agar antrean pasien tampil di sini.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pasien Anda Hari Ini</CardDescription>
                <CardTitle className="text-3xl">{data.todayAppointments.length}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground">
                {data.doctorProfile.specialty ?? "Praktik Umum"}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Blok Jam Praktik Mingguan</CardDescription>
                <CardTitle className="text-3xl">{data.weeklySchedulesCount}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button asChild variant="link" className="h-auto p-0 text-xs">
                  <Link href="/dashboard/schedules">Lihat jadwal mingguan</Link>
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Override / Hari Libur Mendatang</CardDescription>
                <CardTitle className="text-3xl">{data.upcomingOverridesCount}</CardTitle>
              </CardHeader>
              <CardContent>
                <Button asChild variant="link" className="h-auto p-0 text-xs">
                  <Link href="/dashboard/schedules">Kelola pengecualian jadwal</Link>
                </Button>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <DailyBarChart
              title="Beban Kunjungan Anda (7 Hari ke Depan)"
              description="Jumlah pasien terjadwal pada praktik Anda."
              points={data.dailyLoad}
            />
            <HorizontalBreakdownChart
              title="Ringkasan Status Kunjungan (30 Hari)"
              description="Proporsi kunjungan selesai, terjadwal, dan batal."
              items={data.statusBreakdown}
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Antrean Pasien Hari Ini</CardTitle>
              <CardDescription>
                Perbarui status kunjungan pasien secara langsung saat pemeriksaan berlangsung.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {data.todayAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Tidak ada pasien terjadwal untuk Anda hari ini.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {data.todayAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                    >
                      <div className="space-y-1 text-sm">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-foreground">
                            {formatTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                            {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                          </span>
                          <Badge variant="secondary">
                            {APPOINTMENT_STATUS_LABELS[appt.status]}
                          </Badge>
                        </div>
                        <p className="font-medium text-foreground">
                          {appt.patient_name} · {appt.service_name}
                        </p>
                        <p className="text-xs text-muted-foreground">{appt.patient_phone}</p>
                      </div>
                      <QuickAppointmentActions
                        appointmentId={appt.id}
                        currentStatus={appt.status}
                      />
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Jadwal Mendatang</CardTitle>
                <CardDescription>Kunjungan berikutnya setelah hari ini.</CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard/appointments">Semua Janji Temu</Link>
              </Button>
            </CardHeader>
            <CardContent>
              {data.upcomingAppointments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Belum ada janji temu terjadwal untuk beberapa hari ke depan.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {data.upcomingAppointments.map((appt) => (
                    <div
                      key={appt.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0 text-sm"
                    >
                      <div>
                        <p className="font-medium text-foreground">
                          {appt.patient_name} · {appt.service_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                          {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                        </p>
                      </div>
                      <Badge variant="outline">{APPOINTMENT_STATUS_LABELS[appt.status]}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
