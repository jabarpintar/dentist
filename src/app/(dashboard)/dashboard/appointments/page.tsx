import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { AppointmentsManager } from "@/features/appointments/components/AppointmentsManager";
import {
  getAppointmentBookingContext,
  listClinicAppointments,
} from "@/features/appointments/queries/appointment-queries";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getTodayIsoInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Appointments",
};

export default async function DashboardAppointmentsPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const [appointments, bookingContext] = await Promise.all([
    listClinicAppointments(context.clinicId),
    getAppointmentBookingContext(context.clinicId),
  ]);

  const todayIso = getTodayIsoInTimezone(context.clinicTimezone);

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Manage clinic bookings, update appointment status, create walk-in bookings, and reschedule."
      />
      <AppointmentsManager
        appointments={appointments}
        bookingContext={bookingContext}
        clinicName={context.clinicName}
        clinicSlug={context.clinicSlug}
        clinicTimezone={context.clinicTimezone}
        role={context.role}
        todayIso={todayIso}
      />
    </>
  );
}
