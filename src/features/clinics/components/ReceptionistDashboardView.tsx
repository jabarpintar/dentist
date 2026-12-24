import Link from "next/link";
import { HorizontalBreakdownChart } from "@/components/shared/DashboardCharts";
import { PageHeader } from "@/components/shared/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickAppointmentActions } from "@/features/clinics/components/QuickAppointmentActions";
import type { ReceptionistDashboardData } from "@/features/clinics/queries/dashboard-queries";
import type { ActiveClinicContext } from "@/lib/auth/session";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import { formatDateTimeInTimezone, formatTimeInTimezone } from "@/lib/utils/date";
import { buildWhatsAppReminderUrl } from "@/lib/utils/whatsapp";

interface ReceptionistDashboardViewProps {
  context: ActiveClinicContext;
  data: ReceptionistDashboardData;
}

export function ReceptionistDashboardView({ context, data }: ReceptionistDashboardViewProps) {
  return (
    <>
      <PageHeader
        title="Meja Depan (Front Desk)"
        description={`Pantau kedatangan pasien, konfirmasi booking masuk, dan kirim pengingat WhatsApp · ${context.clinicName}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/patients">Direktori Pasien</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/dashboard/appointments">Booking Walk-in &amp; Jadwal</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Jadwal Hari Ini</CardDescription>
            <CardTitle className="text-3xl">{data.todayTotal}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Semua dokter · {context.clinicTimezone}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Perlu Konfirmasi</CardDescription>
            <CardTitle className="text-3xl">{data.pendingTotal}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Booking online &amp; manual berstatus menunggu
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Sudah Check-in</CardDescription>
            <CardTitle className="text-3xl">{data.checkedInTotal}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Sedang menunggu atau ditangani dokter
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Selesai Hari Ini</CardDescription>
            <CardTitle className="text-3xl">{data.completedTodayTotal}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Kunjungan yang telah tuntas
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <HorizontalBreakdownChart
          title="Distribusi Antrean Hari Ini per Dokter"
          description="Memudahkan pemetaan beban kursi dokter hari ini."
          items={data.todayByDoctor}
          emptyText="Belum ada antrean dokter untuk hari ini."
        />
        <HorizontalBreakdownChart
          title="Sumber Booking (30 Hari Terakhir)"
          description="Perbandingan booking online mandiri vs input resepsionis."
          items={data.sourceBreakdown}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Perlu Konfirmasi ({data.pendingAppointments.length})
          </CardTitle>
          <CardDescription>
            Konfirmasi jadwal atau kirim pengingat WhatsApp agar pasien datang tepat waktu.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {data.pendingAppointments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Semua janji temu mendatang sudah terkonfirmasi. Kerja bagus!
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.pendingAppointments.map((appt) => {
                const waUrl = buildWhatsAppReminderUrl({
                  patientPhone: appt.patient_phone,
                  patientName: appt.patient_name,
                  clinicName: context.clinicName,
                  doctorName: appt.doctor_name,
                  serviceName: appt.service_name,
                  formattedDateTime: formatDateTimeInTimezone(
                    appt.starts_at,
                    context.clinicTimezone
                  ),
                  clinicTimezone: context.clinicTimezone,
                });

                return (
                  <div
                    key={appt.id}
                    className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-foreground">
                          {formatDateTimeInTimezone(appt.starts_at, context.clinicTimezone)} –{" "}
                          {formatTimeInTimezone(appt.ends_at, context.clinicTimezone)}
                        </span>
                        <Badge variant="outline">
                          {appt.source === "public_booking" ? "Booking Online" : "Manual"}
                        </Badge>
                      </div>
                      <p className="text-foreground">
                        <span className="font-medium">{appt.patient_name}</span> (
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
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Antrean Kedatangan Hari Ini</CardTitle>
            <CardDescription>Urutan jadwal seluruh dokter untuk hari ini.</CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/appointments">Buka Tampilan Kalender</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {data.todayAppointments.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Belum ada janji temu yang terjadwal untuk hari ini.
            </p>
          ) : (
            <div className="divide-y divide-border">
              {data.todayAppointments.map((appt) => {
                const waUrl = buildWhatsAppReminderUrl({
                  patientPhone: appt.patient_phone,
                  patientName: appt.patient_name,
                  clinicName: context.clinicName,
                  doctorName: appt.doctor_name,
                  serviceName: appt.service_name,
                  formattedDateTime: formatDateTimeInTimezone(
                    appt.starts_at,
                    context.clinicTimezone
                  ),
                  clinicTimezone: context.clinicTimezone,
                });

                return (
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
                      <p className="text-foreground">
                        <span className="font-medium">{appt.patient_name}</span> ·{" "}
                        {appt.service_name} · {appt.doctor_name}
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
          )}
        </CardContent>
      </Card>
    </>
  );
}
