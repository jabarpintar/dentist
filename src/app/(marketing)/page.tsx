import Link from "next/link";
import {
  BriefcaseMedical,
  Building2,
  CalendarCheck2,
  CalendarClock,
  Globe,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Building2,
    title: "Workspace Klinik Terisolasi",
    description:
      "Setiap klinik memiliki ruang kerja tersendiri yang aman dengan isolasi data tingkat database.",
  },
  {
    icon: Globe,
    title: "Halaman Booking Khusus Klinik Anda",
    description:
      "Bagikan link /{slug} di bio Instagram, Google Maps, atau WhatsApp agar pasien bisa booking langsung tanpa ribet.",
  },
  {
    icon: CalendarClock,
    title: "Jadwal Dokter Fleksibel",
    description:
      "Atur beberapa sesi praktik per hari, hari libur khusus, hingga jeda sterilisasi kursi antar pasien.",
  },
  {
    icon: CalendarCheck2,
    title: "Bebas Bentrok Jadwal",
    description:
      "Slot tersedia dihitung real-time sesuai zona waktu klinik dan durasi layanan dengan proteksi anti-double booking.",
  },
  {
    icon: BriefcaseMedical,
    title: "Manajemen Dokter & Layanan",
    description:
      "Kelola profil dokter gigi, durasi tindakan, estimasi biaya, serta layanan yang ditangani masing-masing dokter.",
  },
  {
    icon: ShieldCheck,
    title: "Akses Berbasis Peran Tim",
    description:
      "Dashboard dan hak akses terpisah untuk Admin Klinik, Dokter, dan Resepsionis agar operasional lebih rapi.",
  },
] as const;

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            dentist
          </Link>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/portal">Portal Pasien</Link>
            </Button>
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Masuk Staf</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">Daftarkan Klinik</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        <section className="py-16 sm:py-24">
          <div className="max-w-3xl space-y-6">
            <Badge variant="secondary">Platform Booking &amp; Jadwal Klinik Gigi</Badge>
            <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Booking online dan atur jadwal dokter gigi jadi jauh lebih rapi.
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground sm:text-lg">
              Siapkan workspace khusus untuk tim klinik Anda—mulai dari jadwal dokter, daftar
              layanan, antrean harian, hingga halaman booking publik yang nyaman diakses pasien
              dari ponsel.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button asChild size="lg">
                <Link href="/signup">Buat Workspace Klinik</Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/login">Masuk ke Dashboard</Link>
              </Button>
            </div>
          </div>
        </section>

        <section className="border-t border-border py-16">
          <div className="mb-10 max-w-2xl space-y-2">
            <h2 className="text-2xl font-semibold tracking-tight">
              Semua yang dibutuhkan operasional klinik gigi
            </h2>
            <p className="text-sm text-muted-foreground">
              Dirancang agar pasien mudah menjadwalkan kunjungan dan resepsionis bekerja lebih cepat.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title}>
                  <CardHeader className="pb-3">
                    <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-sm leading-relaxed">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-muted-foreground">
          <span>dentist · Sistem Booking &amp; Jadwal Klinik Gigi</span>
          <div className="flex items-center gap-4">
            <Link href="/login" className="hover:text-foreground">
              Masuk Staf
            </Link>
            <Link href="/signup" className="hover:text-foreground">
              Daftar Klinik
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
