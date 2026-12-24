import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { getClinicAssetPublicUrl } from "@/lib/supabase/storage";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";
import { formatCurrencyAmount } from "@/lib/utils/date";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const clinic = await getPublicClinicBySlug(slug);
  if (!clinic) {
    return { title: "Klinik Tidak Ditemukan" };
  }
  const description = clinic.description ?? `Jadwalkan kunjungan dokter gigi di ${clinic.name}.`;
  const logoUrl = getClinicAssetPublicUrl(clinic.logo_path);

  return {
    title: clinic.name,
    description,
    openGraph: {
      title: clinic.name,
      description,
      type: "website",
      ...(logoUrl ? { images: [{ url: logoUrl, alt: `${clinic.name} logo` }] } : {}),
    },
  };
}

export default async function PublicClinicHomePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [clinic, catalog] = await Promise.all([
    getPublicClinicBySlug(slug),
    getPublicClinicCatalog(slug),
  ]);

  if (!clinic || !catalog) {
    notFound();
  }

  const logoUrl = getClinicAssetPublicUrl(clinic.logo_path);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: clinic.name,
    description: clinic.description ?? undefined,
    telephone: clinic.phone ?? undefined,
    email: clinic.email ?? undefined,
    address: clinic.address ?? undefined,
    image: logoUrl ?? undefined,
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <section className="rounded-lg border border-border bg-background p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{clinic.name}</h1>
            {clinic.description ? (
              <p className="max-w-2xl text-sm text-muted-foreground">{clinic.description}</p>
            ) : null}
            <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
              {clinic.address ? <span>{clinic.address}</span> : null}
              {clinic.phone ? <span>{clinic.phone}</span> : null}
              {clinic.email ? <span>{clinic.email}</span> : null}
            </div>
          </div>
          <Button asChild>
            <Link href={`/${clinic.slug}/book`}>Jadwalkan Kunjungan</Link>
          </Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">Layanan Perawatan</h2>
        {catalog.services.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada layanan yang tersedia saat ini.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {catalog.services.map((service) => {
              const price = formatCurrencyAmount(
                service.display_price_amount,
                service.display_price_currency
              );
              return (
                <Card key={service.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base">{service.name}</CardTitle>
                      <Badge variant="outline">{service.duration_minutes} menit</Badge>
                    </div>
                    {price ? (
                      <CardDescription className="font-medium text-foreground">
                        Estimasi {price}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex flex-col justify-between gap-3">
                    {service.description ? (
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                    ) : null}
                    <div>
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/${clinic.slug}/book?service=${service.id}`}>
                          Pilih Layanan Ini
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight">Tim Dokter Kami</h2>
        {catalog.doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada dokter yang tersedia saat ini.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {catalog.doctors.map((doctor) => (
              <Card key={doctor.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">{doctor.full_name}</CardTitle>
                  {doctor.specialty ? <CardDescription>{doctor.specialty}</CardDescription> : null}
                </CardHeader>
                <CardContent className="space-y-3">
                  {doctor.bio ? (
                    <p className="text-sm text-muted-foreground">{doctor.bio}</p>
                  ) : null}
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/${clinic.slug}/book?doctor=${doctor.id}`}>
                      Jadwalkan dengan {doctor.full_name}
                    </Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
