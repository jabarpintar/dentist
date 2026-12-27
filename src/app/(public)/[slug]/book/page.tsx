import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { BoutiqueBookingExperience } from "@/features/booking/components/BoutiqueBookingExperience";
import { PublicBookingForm } from "@/features/booking/components/PublicBookingForm";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";
import { getTodayIsoInTimezone } from "@/lib/utils/date";

export const metadata: Metadata = {
  title: "Booking Online",
};

export default async function PublicBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ service?: string; doctor?: string; date?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const supabase = await createSupabaseServerClient();
  const [clinic, catalog, userRes] = await Promise.all([
    getPublicClinicBySlug(slug),
    getPublicClinicCatalog(slug),
    supabase.auth.getUser(),
  ]);

  if (!clinic || !catalog) {
    notFound();
  }

  const user = userRes.data.user;
  const fullNameFromMeta =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user?.user_metadata?.name === "string"
        ? user.user_metadata.name
        : "";
  const signedInPatient = user
    ? {
        email: user.email ?? "",
        fullName: fullNameFromMeta,
      }
    : null;

  const minDate = getTodayIsoInTimezone(clinic.timezone);
  const isRehani = clinic.slug === "rehani-dental-boutique";
  const backHref = isRehani ? "/" : `/${clinic.slug}`;

  return (
    <div className="space-y-4">
      <div>
        <Button asChild variant="ghost" size="sm">
          <Link href={backHref}>← Kembali ke {clinic.name}</Link>
        </Button>
      </div>
      {isRehani ? (
        <BoutiqueBookingExperience
          clinic={clinic}
          catalog={catalog}
          minDate={minDate}
          initialServiceId={query.service}
          initialDoctorId={query.doctor}
          initialDate={query.date}
          signedInPatient={signedInPatient}
          compact
        />
      ) : (
        <PublicBookingForm
          clinic={clinic}
          catalog={catalog}
          minDate={minDate}
          initialServiceId={query.service}
          initialDoctorId={query.doctor}
          signedInPatient={signedInPatient}
        />
      )}
    </div>
  );
}
