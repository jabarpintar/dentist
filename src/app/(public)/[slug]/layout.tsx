import type * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getClinicAssetPublicUrl } from "@/lib/supabase/storage";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";

export default async function PublicClinicLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}>) {
  const { slug } = await params;
  const clinic = await getPublicClinicBySlug(slug);

  if (!clinic) {
    notFound();
  }

  const logoUrl = getClinicAssetPublicUrl(clinic.logo_path);

  return (
    <div className="min-h-screen bg-muted/20">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`${clinic.name} logo`}
                className="h-10 w-10 rounded-md border border-border object-cover"
              />
            ) : null}
            <div>
              <Link
                href={`/${clinic.slug}`}
                className="text-lg font-semibold tracking-tight text-foreground hover:underline"
              >
                {clinic.name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {clinic.address ? `${clinic.address} · ` : ""}
                {clinic.timezone}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 text-sm">
            {clinic.phone ? (
              <span className="hidden text-muted-foreground sm:inline">{clinic.phone}</span>
            ) : null}
            <Link
              href="/portal"
              className="text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              Portal Pasien
            </Link>
            <Link
              href={`/${clinic.slug}/book`}
              className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Buat Janji
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
