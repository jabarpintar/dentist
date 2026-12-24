import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PatientEmrWorkspace } from "@/features/emr/components/PatientEmrWorkspace";
import { getPatientEmrDetail } from "@/features/emr/queries/emr-queries";
import { getActiveClinicContext } from "@/lib/auth/session";
import { getTodayIsoInTimezone } from "@/lib/utils/date";
import { uuidSchema } from "@/lib/validation/primitives";

export const metadata: Metadata = {
  title: "Rekam Medis Pasien",
};

export default async function PatientEmrPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = await params;
  const parsedId = uuidSchema.safeParse(patientId);
  if (!parsedId.success) {
    notFound();
  }

  const context = await getActiveClinicContext();
  if (!context) {
    redirect("/onboarding");
  }

  if (context.role !== "clinic_admin" && context.role !== "doctor") {
    return (
      <>
        <PageHeader
          title="Rekam Medis Pasien"
          description="Akses catatan klinis dibatasi demi privasi data medis pasien."
          actions={
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/patients">← Kembali ke Direktori Pasien</Link>
            </Button>
          }
        />
        <Alert variant="destructive">
          <AlertDescription>
            Hanya Dokter dan Admin Klinik yang memiliki izin untuk membaca atau mencatat rekam medis
            pasien.
          </AlertDescription>
        </Alert>
      </>
    );
  }

  const detail = await getPatientEmrDetail(context.clinicId, parsedId.data);
  if (!detail) {
    notFound();
  }

  const todayIso = getTodayIsoInTimezone(context.clinicTimezone);

  return (
    <>
      <PageHeader
        title={`Rekam Medis · ${detail.patient.full_name}`}
        description={`${detail.patient.phone}${detail.patient.email ? ` · ${detail.patient.email}` : ""}`}
        actions={
          <Button asChild variant="outline" size="sm">
            <Link href="/dashboard/patients">← Kembali ke Pasien</Link>
          </Button>
        }
      />
      <PatientEmrWorkspace
        detail={detail}
        clinicName={context.clinicName}
        todayIso={todayIso}
      />
    </>
  );
}
