import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { ClinicReportsView } from "@/features/reports/components/ClinicReportsView";
import {
  getClinicReportsData,
  type ReportRangeDays,
} from "@/features/reports/queries/reports-queries";
import { getActiveClinicContext } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Laporan Analitik Klinik",
};

interface ReportsPageProps {
  searchParams: Promise<{ days?: string }>;
}

function parseRangeDays(raw?: string): ReportRangeDays {
  if (raw === "90") return 90;
  if (raw === "365") return 365;
  return 30;
}

export default async function ReportsPage({ searchParams }: ReportsPageProps) {
  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/login");
  }

  if (context.role !== "clinic_admin") {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const rangeDays = parseRangeDays(params.days);
  const data = await getClinicReportsData(context.clinicId, rangeDays);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan Analitik Klinik"
        description={`Pantau pendapatan, utilisasi dokter, layanan terpopuler, dan ekspor CSV untuk ${context.clinicName}.`}
      />
      <ClinicReportsView clinicSlug={context.clinicSlug} data={data} />
    </div>
  );
}
