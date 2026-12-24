import Link from "next/link";
import { CalendarCheck2, ShieldCheck, Sparkles, Stethoscope } from "lucide-react";

const AUTH_HIGHLIGHTS = [
  {
    icon: CalendarCheck2,
    title: "Booking Online 24/7 Real-Time",
    description: "Slot dokter otomatis tervalidasi tanpa bentrok jadwal dan dilengkapi pengingat WhatsApp.",
  },
  {
    icon: Stethoscope,
    title: "Rekam Medis & Odontogram Digital",
    description: "Peta 32 gigi FDI permanen, lampiran rontgen privat, dan slip resep siap cetak.",
  },
  {
    icon: ShieldCheck,
    title: "Keamanan Multi-Cabang & RLS",
    description: "Data setiap klinik terisolasi ketat dengan kontrol akses berbasis peran (Admin, Dokter, Resepsionis).",
  },
] as const;

export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-12">
      <div className="flex flex-col justify-between px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12 lg:py-8">
        <header className="flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-foreground transition-opacity hover:opacity-80"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight">dentist</span>
          </Link>

          <Link
            href="/portal"
            className="text-xs font-medium text-muted-foreground transition-colors hover:text-primary sm:text-sm"
          >
            Portal Pasien →
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8 sm:py-10">
          {children}
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            Koneksi terenkripsi &amp; isolasi data per klinik
          </span>
          <span>© {new Date().getFullYear()} dentist</span>
        </footer>
      </div>

      <aside
        aria-label="Keunggulan platform dentist"
        className="relative hidden overflow-hidden bg-gradient-to-br from-teal-700 via-teal-600 to-emerald-700 p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between xl:p-12"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.7) 1px, transparent 0)",
            backgroundSize: "24px 24px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-emerald-300/20 blur-3xl"
        />

        <div className="relative space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-emerald-300" aria-hidden="true" />
            <span>Platform Operasional Klinik Gigi Modern</span>
          </div>

          <div className="space-y-3">
            <h2 className="text-2xl font-semibold leading-snug tracking-tight xl:text-3xl">
              Kelola jadwal dokter, rekam medis, dan pasien dalam satu sistem yang cepat.
            </h2>
            <p className="text-sm leading-relaxed text-teal-50/90">
              Dirancang khusus untuk klinik gigi di Indonesia — nyaman diakses dari komputer resepsionis maupun ponsel dokter saat praktik.
            </p>
          </div>

          <ul className="space-y-4 pt-2">
            {AUTH_HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
                    <Icon className="h-4 w-4 text-white" aria-hidden="true" />
                  </span>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium text-white">{item.title}</p>
                    <p className="text-xs leading-relaxed text-teal-50/80">{item.description}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="relative rounded-xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
          <p className="text-xs font-medium text-white">Siap untuk klinik tunggal hingga multi-cabang</p>
          <p className="mt-1 text-xs leading-relaxed text-teal-50/80">
            Satu akun untuk memantau performa cabang, kasir &amp; kuitansi digital, hingga recall pasien otomatis via WhatsApp.
          </p>
        </div>
      </aside>
    </div>
  );
}
