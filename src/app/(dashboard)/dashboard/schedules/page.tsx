import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { SchedulesManager } from "@/features/schedules/components/SchedulesManager";
import { getClinicScheduleData } from "@/features/schedules/queries/schedule-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Jadwal Praktik",
};

export default async function DashboardSchedulesPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const scheduleData = await getClinicScheduleData(context.clinicId);

  return (
    <>
      <PageHeader
        title="Jadwal Praktik Dokter"
        description="Atur jam praktik mingguan rutin serta hari libur atau jam khusus pada tanggal tertentu."
      />
      <SchedulesManager
        doctors={scheduleData.doctors}
        weeklySchedules={scheduleData.weeklySchedules}
        overrides={scheduleData.overrides}
        clinicTimezone={context.clinicTimezone}
        role={context.role}
        memberId={context.memberId}
        doctorCanManageOwnOverrides={scheduleData.doctorCanManageOwnOverrides}
      />
    </>
  );
}
