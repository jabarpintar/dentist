import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { getRehaniDoctorPortrait } from "@/lib/constants/rehani-doctors";
import { getClinicAssetPublicUrl } from "@/lib/supabase/storage";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";
import { formatCurrencyAmount } from "@/lib/utils/date";

function getDoctorInitials(fullName: string): string {
  const cleaned = fullName.replace(/^drg\.\s*/i, "").trim();
  const [first, second] = cleaned.split(/\s+/).filter(Boolean);
  if (!first) return "DR";
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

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
    alternates: {
      canonical: slug === "rehani-dental-boutique" ? "/" : `/${slug}`,
    },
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

      <section className="relative overflow-hidden rounded-2xl border border-primary/15 bg-gradient-to-br from-primary/10 via-background to-background p-5 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-background/80 px-3 py-1 text-xs font-medium text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Booking Online Tanpa Biaya di Muka</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              {clinic.name}
            </h1>

            {clinic.description ? (
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                {clinic.description}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2 pt-1 text-xs text-muted-foreground">
              {clinic.address ? (
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 py-1">
                  <MapPin className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>{clinic.address}</span>
                </span>
              ) : null}
              {clinic.phone ? (
                <a
                  href={`tel:${clinic.phone}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 py-1 transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Phone className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>{clinic.phone}</span>
                </a>
              ) : null}
              {clinic.email ? (
                <a
                  href={`mailto:${clinic.email}`}
                  className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/80 px-2.5 py-1 transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  <Mail className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  <span>{clinic.email}</span>
                </a>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Tanpa antre lama
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Konfirmasi instan
              </span>
            </div>
          </div>

          <div className="shrink-0">
            <Button asChild size="lg" className="h-11 w-full sm:w-auto">
              <Link href={`/${clinic.slug}/book`}>
                <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
                <span>Jadwalkan Kunjungan</span>
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Layanan Perawatan</h2>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Pilih tindakan yang sesuai untuk melihat jadwal dokter yang tersedia.
            </p>
          </div>
        </div>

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
                <Card
                  key={service.id}
                  className="flex flex-col justify-between transition-all duration-150 hover:border-primary/40 hover:shadow-sm"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-base leading-snug">{service.name}</CardTitle>
                      <Badge variant="secondary" className="shrink-0 tabular-nums">
                        {service.duration_minutes} menit
                      </Badge>
                    </div>
                    {price ? (
                      <CardDescription className="font-semibold text-foreground tabular-nums">
                        Estimasi {price}
                      </CardDescription>
                    ) : null}
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-4">
                    {service.description ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {service.description}
                      </p>
                    ) : (
                      <div />
                    )}
                    <div>
                      <Button asChild size="sm" variant="outline" className="h-10 w-full sm:w-auto">
                        <Link href={`/${clinic.slug}/book?service=${service.id}`}>
                          <span>Pilih Layanan Ini</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
        <div>
          <h2 className="text-lg font-semibold tracking-tight sm:text-xl">Tim Dokter Kami</h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Ditangani langsung oleh dokter gigi berpengalaman.
          </p>
        </div>

        {catalog.doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada dokter yang tersedia saat ini.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {catalog.doctors.map((doctor) => {
              const portrait =
                clinic.slug === "rehani-dental-boutique"
                  ? getRehaniDoctorPortrait(doctor.full_name)
                  : null;
              return (
                <Card
                  key={doctor.id}
                  className="flex flex-col justify-between transition-all duration-150 hover:border-primary/40 hover:shadow-sm"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center gap-3">
                      {portrait ? (
                        <Image
                          src={portrait.src}
                          alt={doctor.full_name}
                          width={56}
                          height={56}
                          className={`h-14 w-14 shrink-0 rounded-full border border-border object-cover ${portrait.objectPosition}`}
                        />
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                          {getDoctorInitials(doctor.full_name)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <CardTitle className="truncate text-base">{doctor.full_name}</CardTitle>
                        {doctor.specialty ? (
                          <CardDescription className="truncate">{doctor.specialty}</CardDescription>
                        ) : null}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-1 flex-col justify-between gap-4">
                    {doctor.bio ? (
                      <p className="text-sm leading-relaxed text-muted-foreground">{doctor.bio}</p>
                    ) : (
                      <div />
                    )}
                    <Button asChild size="sm" variant="outline" className="h-10 w-full sm:w-auto">
                      <Link href={`/${clinic.slug}/book?doctor=${doctor.id}`}>
                        <span>Jadwalkan dengan {doctor.full_name}</span>
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border/80 bg-background/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <Button asChild className="h-11 w-full shadow-sm">
          <Link href={`/${clinic.slug}/book`}>
            <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Jadwalkan Kunjungan Sekarang</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
