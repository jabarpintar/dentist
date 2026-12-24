import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PublicBookingForm } from "@/features/booking/components/PublicBookingForm";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";
import { getTodayIsoInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Jadwalkan Kunjungan",
};

export default async function PublicBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; doctor?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const [clinic, catalog] = await Promise.all([
    getPublicClinicBySlug(slug),
    getPublicClinicCatalog(slug),
  ]);

  if (!clinic || !catalog) {
    notFound();
  }

  const minDate = getTodayIsoInTimezone(clinic.timezone);

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={`/${clinic.slug}`}>← Kembali ke {clinic.name}</Link>
        </Button>
      </div>
      <PublicBookingForm
        clinic={clinic}
        catalog={catalog}
        minDate={minDate}
        initialServiceId={query.service}
        initialDoctorId={query.doctor}
      />
    </div>
  );
}
