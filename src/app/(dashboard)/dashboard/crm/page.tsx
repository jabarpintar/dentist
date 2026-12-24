import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { CrmWorkspace } from "@/features/crm/components/CrmWorkspace";
import { getClinicCrmData } from "@/features/crm/queries/crm-queries";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getTodayIsoInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "CRM & Recall Pasien",
};

export default async function DashboardCrmPage() {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  const data = await getClinicCrmData(context.clinicId);
  const todayIso = getTodayIsoInTimezone(context.clinicTimezone);
  const canManage = context.role === "clinic_admin" || context.role === "receptionist";

  return (
    <>
      <PageHeader
        title="CRM &amp; Retensi Pasien"
        description="Pantau segmen pasien, kelola tag preferensi, dan kirim pengingat kontrol berkala via WhatsApp."
      />
      <CrmWorkspace
        data={data}
        clinicName={context.clinicName}
        clinicSlug={context.clinicSlug}
        todayIso={todayIso}
        canManage={canManage}
      />
    </>
  );
}
