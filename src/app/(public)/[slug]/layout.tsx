import type * as React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarCheck2, Sparkles } from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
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
  const isRehani = clinic.slug === "rehani-dental-boutique";
  const homeHref = isRehani ? "/" : `/${clinic.slug}`;

  return (
    <div className={`min-h-screen bg-background text-foreground ${isRehani ? "theme-boutique" : ""}`}>
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-3.5">
          <Link href={homeHref} className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            {logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`Logo ${clinic.name}`}
                className="h-9 w-9 shrink-0 rounded-lg border border-border object-cover sm:h-10 sm:w-10"
              />
            ) : isRehani ? (
              <RehaniLogo variant="dark" compact />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary sm:h-10 sm:w-10">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
            )}
            {isRehani && !logoUrl ? null : (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold tracking-tight text-foreground sm:text-base">
                  {clinic.name}
                </p>
                <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
                  {clinic.address ? `${clinic.address} · ` : ""}
                  {clinic.timezone}
                </p>
              </div>
            )}
          </Link>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <Link
              href="/portal"
              className="rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:text-sm"
            >
              Jadwal Saya
            </Link>
            <Link
              href={`/${clinic.slug}/book`}
              className={
                isRehani
                  ? "hidden h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] sm:inline-flex"
                  : "hidden h-9 items-center justify-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-medium text-primary-foreground shadow-xs transition-all hover:bg-primary/90 active:scale-[0.98] sm:inline-flex"
              }
            >
              <CalendarCheck2
                className={isRehani ? "h-4 w-4 text-[#DFC180]" : "h-4 w-4"}
                aria-hidden="true"
              />
              <span>Buat Janji</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-6 sm:px-6 sm:pb-12 sm:pt-8">{children}</main>
    </div>
  );
}
