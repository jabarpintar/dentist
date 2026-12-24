import Link from "next/link";
import { DailyBarChart, HorizontalBreakdownChart } from "@/components/shared/DashboardCharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AdminDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";

interface AdminDashboardViewProps {
  context: ActiveClinicContext;
  data: AdminDashboardData;
}

export function AdminDashboardView({ context, data }: AdminDashboardViewProps) {
  const isReadyForPublic =
    data.activeDoctorsCount > 0 &&
    data.activeServicesCount > 0 &&
    data.activeSchedulesCount > 0;

  return (
    <>
      <PageHeader
        title={`Halo, Admin ${context.clinicName}`}
        description={`Ringkasan performa operasional klinik · Zona waktu ${context.clinicTimezone}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={`/${context.clinicSlug}`} target="_blank" rel="noopener noreferrer">
                Lihat Halaman Booking
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard/appointments">Kelola Janji Temu</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jadwal Hari Ini</CardDescription>
            <CardTitle className="text-3xl">{data.todayCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.upcomingWeekCount} janji temu dalam 7 hari ke depan
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Menunggu Konfirmasi</CardDescription>
            <CardTitle className="text-3xl">{data.pendingCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="link" className="h-auto p-0 text-xs">
              <Link href="/dashboard/appointments">Tinjau sekarang</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Pasien Terdaftar</CardDescription>
            <CardTitle className="text-3xl">{data.totalPatientsCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="link" className="h-auto p-0 text-xs">
              <Link href="/dashboard/patients">Buka direktori pasien</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Batal / Tidak Hadir (30 Hari)</CardDescription>
            <CardTitle className="text-3xl">{data.cancelledOrNoShowRecentCount}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {data.activeDoctorsCount} dokter · {data.activeServicesCount} layanan aktif
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <DailyBarChart
          title="Tren Kunjungan (7 Hari Terakhir)"
          description="Jumlah janji temu aktif/selesai per hari."
          points={data.dailyTrend}
        />
        <HorizontalBreakdownChart
          title="Distribusi Status (30 Hari)"
          description="Perbandingan status seluruh kunjungan klinik."
          items={data.statusBreakdown}
        />
        <HorizontalBreakdownChart
          title="Layanan Paling Diminati (30 Hari)"
          description="5 layanan teratas berdasarkan jumlah booking."
          items={data.topServices}
          emptyText="Belum ada data layanan dalam 30 hari terakhir."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Janji Temu Mendatang</CardTitle>
              <CardDescription>Daftar kunjungan terdekat di klinik Anda.</CardDescription>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/appointments">Lihat Semua</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {data.upcomingAppointments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Belum ada janji temu mendatang. Bagikan link /{context.clinicSlug} agar pasien dapat
                mulai menjadwalkan kunjungan.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {data.upcomingAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0 text-sm"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-foreground">
                        {appt.patient_name} · {appt.service_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                        {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)} ·{" "}
                        {appt.doctor_name}
                      </p>
                    </div>
                    <Badge variant="secondary">{APPOINTMENT_STATUS_LABELS[appt.status]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-base">Kesiapan Klinik</CardTitle>
              <Badge variant={isReadyForPublic ? "default" : "secondary"}>
                {isReadyForPublic ? "Siap Terima Booking" : "Perlu Dilengkapi"}
              </Badge>
            </div>
            <CardDescription>
              Pastikan master data lengkap agar slot tampil di /{context.clinicSlug}.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span>Dokter aktif</span>
              <Link href="/dashboard/doctors" className="font-medium text-primary hover:underline">
                {data.activeDoctorsCount} dokter
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span>Layanan aktif</span>
              <Link href="/dashboard/services" className="font-medium text-primary hover:underline">
                {data.activeServicesCount} layanan
              </Link>
            </div>
            <div className="flex items-center justify-between">
              <span>Blok jadwal mingguan</span>
              <Link
                href="/dashboard/schedules"
                className="font-medium text-primary hover:underline"
              >
                {data.activeSchedulesCount} blok
              </Link>
            </div>
            <div className="pt-2">
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/dashboard/settings">Atur Profil &amp; Jam Booking</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
