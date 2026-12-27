import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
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
import { BookingConfirmationActions } from "@/features/booking/components/BookingConfirmationActions";
import {
  getPublicBookingConfirmation,
  getPublicBookingRescheduleContext,
} from "@/features/booking/queries/booking-queries";
import { APPOINTMENT_STATUS_LABELS } from "@/lib/constants/clinic";
import {
  addDaysToIsoDate,
  formatDateTimeInTimezone,
  formatTimeInTimezone,
  getTodayIsoInTimezone,
} from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Konfirmasi Janji Temu",
};

export default async function PublicBookingConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; appointmentId: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ slug, appointmentId }, query] = await Promise.all([params, searchParams]);
  const token = query.token ?? "";

  const [confirmation, rescheduleContext] = await Promise.all([
    getPublicBookingConfirmation(slug, appointmentId, token),
    getPublicBookingRescheduleContext(slug, appointmentId, token),
  ]);
  if (!confirmation) {
    notFound();
  }

  const minDate = getTodayIsoInTimezone(confirmation.clinic_timezone);
  const rescheduleConfig = rescheduleContext
    ? {
        doctorId: rescheduleContext.doctor_id,
        serviceId: rescheduleContext.service_id,
        minDate,
        maxDate: addDaysToIsoDate(minDate, rescheduleContext.max_booking_advance_days),
      }
    : null;

  const shortBookingCode = `RHB-${confirmation.appointment_id.replace(/-/g, "").slice(0, 6).toUpperCase()}`;

  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Janji Temu Diterima</CardTitle>
          <Badge variant="secondary">{APPOINTMENT_STATUS_LABELS[confirmation.status]}</Badge>
        </div>
        <CardDescription>
          Simpan kode booking &amp; tautan halaman ini untuk melihat detail, mengubah jadwal, atau
          membatalkan kunjungan. Kode booking:{" "}
          <span className="font-mono text-sm font-semibold text-foreground">{shortBookingCode}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <dl className="grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Nama Pasien</dt>
            <dd className="font-medium text-foreground">{confirmation.patient_name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Dokter</dt>
            <dd className="font-medium text-foreground">{confirmation.doctor_name}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Layanan</dt>
            <dd className="font-medium text-foreground">
              {confirmation.service_name} ({confirmation.duration_minutes} menit)
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">
              Tanggal &amp; Waktu ({confirmation.clinic_timezone})
            </dt>
            <dd className="font-medium text-foreground">
              {formatDateTimeInTimezone(confirmation.starts_at, confirmation.clinic_timezone)} –{" "}
              {formatTimeInTimezone(confirmation.ends_at, confirmation.clinic_timezone)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Klinik</dt>
            <dd className="font-medium text-foreground">{confirmation.clinic_name}</dd>
          </div>
          {confirmation.clinic_address ? (
            <div>
              <dt className="text-muted-foreground">Alamat</dt>
              <dd className="font-medium text-foreground">{confirmation.clinic_address}</dd>
            </div>
          ) : null}
          {confirmation.clinic_phone ? (
            <div>
              <dt className="text-muted-foreground">Telepon Klinik</dt>
              <dd className="font-medium text-foreground">{confirmation.clinic_phone}</dd>
            </div>
          ) : null}
        </dl>

        <BookingConfirmationActions
          clinicSlug={confirmation.clinic_slug}
          clinicTimezone={confirmation.clinic_timezone}
          appointmentId={confirmation.appointment_id}
          bookingToken={token}
          status={confirmation.status}
          rescheduleConfig={rescheduleConfig}
          calendarEvent={{
            uid: confirmation.appointment_id,
            title: `${confirmation.service_name} — ${confirmation.clinic_name}`,
            description: `Patient: ${confirmation.patient_name}\nDoctor: ${confirmation.doctor_name}\nService: ${confirmation.service_name} (${confirmation.duration_minutes} min)\nReference: ${confirmation.appointment_id}`,
            location: confirmation.clinic_address,
            startsAtIso: confirmation.starts_at,
            endsAtIso: confirmation.ends_at,
          }}
        />
      </CardContent>
      <CardFooter className="flex flex-wrap justify-between gap-2">
        <Button asChild variant="outline" size="sm">
          <Link
            href={
              confirmation.clinic_slug === "rehani-dental-boutique"
                ? "/"
                : `/${confirmation.clinic_slug}`
            }
          >
            Kembali ke Halaman Klinik
          </Link>
        </Button>
        <Button asChild size="sm">
          <Link href={`/${confirmation.clinic_slug}/book`}>Buat Janji Lainnya</Link>
        </Button>
      </CardFooter>
    </Card>
  );
}
