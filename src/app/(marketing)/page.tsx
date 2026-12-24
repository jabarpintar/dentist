import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  Clock,
  Coffee,
  Heart,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";

const BOOKING_HREF = "/rehani-dental-boutique/book";
const CLINIC_HREF = "/rehani-dental-boutique";

const TRUST_METRICS = [
  { value: "4,9 / 5", label: "Dari 636 Ulasan Google Maps" },
  { value: "7 Hari", label: "Buka Senin hingga Minggu" },
  { value: "60 Detik", label: "Booking Slot Jam Real-Time" },
  { value: "100%", label: "Estimasi Biaya Transparan" },
] as const;

const TREATMENTS = [
  {
    tag: "Paling Diminati",
    title: "Scaling & Polishing Ultra-Gentle",
    duration: "45 menit",
    price: "Mulai Rp 350.000",
    description:
      "Pembersihan karang gigi menyeluruh yang lembut dan nyaman, cocok bahkan untuk pasien dengan gigi sensitif atau baru pertama kali ke dokter gigi.",
    accent: "from-[#EFE7DA] to-[#FAF7F2]",
  },
  {
    tag: "Ortodonti",
    title: "Pemasangan Behel & Perawatan Ortodonti",
    duration: "60 menit",
    price: "Konsultasi Terjadwal",
    description:
      "Perapihan susunan gigi yang terencana langsung bersama drg. Rehani dengan jadwal kontrol rutin yang rapi dan pengingat otomatis via WhatsApp.",
    accent: "from-[#E8ECE7] to-[#FAF7F2]",
  },
  {
    tag: "Estetika",
    title: "Teeth Whitening & Restorasi Estetik",
    duration: "60 menit",
    price: "Mulai Rp 1.800.000",
    description:
      "Mencerahkan warna gigi secara alami tanpa rasa ngilu berlebih, disesuaikan dengan karakter senyum dan kesehatan enamel Anda.",
    accent: "from-[#F2EAE2] to-[#FAF7F2]",
  },
  {
    tag: "Keluarga & Anak",
    title: "Konsultasi Menyeluruh & Perawatan Anak",
    duration: "30 menit",
    price: "Rp 150.000",
    description:
      "Pemeriksaan komprehensif dengan penjelasan tenang dan edukatif. Pendekatan ramah anak yang membuat si kecil betah tanpa rasa takut.",
    accent: "from-[#ECE8E1] to-[#FAF7F2]",
  },
] as const;

const HOSPITALITY_PERKS = [
  {
    icon: Coffee,
    title: "Complimentary Coffee & Snack",
    description: "Nikmati pilihan kopi, minuman non-kopi, atau camilan hangat gratis di lounge kami.",
  },
  {
    icon: Heart,
    title: "Suasana Hangat & Kids Friendly",
    description: "Interior kayu dan sofa nyaman layaknya kafe butik — menenangkan untuk dewasa maupun anak.",
  },
  {
    icon: Sparkles,
    title: "Mushola & Sandal Indoor Rehani",
    description: "Tersedia mushola bersih dengan tempat wudhu serta sandal indoor khusus pasien.",
  },
  {
    icon: ShieldCheck,
    title: "Slot Jam Pasti Tanpa Antre Panjang",
    description: "Kunci jam kunjungan Anda secara online agar tidak perlu menunggu antrean manual.",
  },
] as const;

const DOCTORS = [
  {
    initials: "RS",
    name: "drg. Rehani Sempurnawati",
    role: "Founder & Dokter Gigi Utama",
    focus: "Ortodonti (Behel), Estetika & Konsultasi Menyeluruh",
    bio: "Dikenal dengan penjelasan yang detail, sabar, dan menenangkan sehingga setiap pasien memahami rencana perawatannya dengan jelas.",
  },
  {
    initials: "AS",
    name: "drg. Anisa Safitri",
    role: "Dokter Gigi",
    focus: "Perawatan Konservasi, Scaling & Kids-Friendly Care",
    bio: "Berpengalaman menangani pasien dewasa maupun anak-anak dengan sentuhan lembut dan pendekatan bebas cemas.",
  },
] as const;

const STEPS = [
  {
    number: "01",
    title: "Pilih Layanan & Dokter",
    description: "Lihat durasi dan estimasi biaya secara transparan sebelum menentukan kunjungan.",
  },
  {
    number: "02",
    title: "Kunci Jam Real-Time",
    description: "Pilih hari dan slot waktu yang tersedia — tanpa perlu menunggu balasan antrean manual.",
  },
  {
    number: "03",
    title: "Datang Nyaman Tanpa Antre",
    description: "Nikmati welcome drink di lounge, jalani perawatan, dan pantau riwayat di Portal Pasien.",
  },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "Tempatnya nyaman banget, kids friendly, perawat dan dokternya ramah semua. Dapat free minuman atau snack juga, tempatnya estetik banget!",
    author: "Nurul Fadillah",
    context: "Ulasan Terverifikasi Google Maps · 5★",
  },
  {
    quote:
      "Cabut gigi dan pasang behel di sini dengan drg. Rehani. Dokternya ramah dan enak diajak konsultasi. Ruang tunggunya cantik, ada mushola bersih, dapat kopi dan sandal indoor juga.",
    author: "Fitri Yulianty",
    context: "Ulasan Terverifikasi Google Maps · 5★",
  },
  {
    quote:
      "Staf luar biasa ramah, dokter sangat informatif menjelaskan kondisi gigi. Suasananya hangat seperti lounge, bukan klinik yang menegangkan.",
    author: "Pasien Rehani Dental Boutique",
    context: "Rating 4,9 dari 636 Ulasan",
  },
] as const;

export default function MarketingHomePage() {
  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1B19] selection:bg-[#C59D4E]/25">
      <header className="sticky top-0 z-40 border-b border-[#E7DFD3]/80 bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Rehani Dental Boutique Beranda">
            <RehaniLogo variant="dark" compact />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-medium text-[#5A554E] md:flex"
          >
            <a href="#perawatan" className="transition-colors hover:text-[#1C1B19]">
              Perawatan
            </a>
            <a href="#pengalaman" className="transition-colors hover:text-[#1C1B19]">
              Pengalaman
            </a>
            <a href="#dokter" className="transition-colors hover:text-[#1C1B19]">
              Tim Dokter
            </a>
            <a href="#ulasan" className="transition-colors hover:text-[#1C1B19]">
              Ulasan
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/portal"
              className="hidden rounded-full px-3 py-2 text-xs font-medium text-[#5A554E] transition-colors hover:bg-[#EFE7DA] hover:text-[#1C1B19] sm:inline-flex"
            >
              Portal Pasien
            </Link>
            <Link
              href="/login"
              className="rounded-full px-3 py-2 text-xs font-medium text-[#5A554E] transition-colors hover:bg-[#EFE7DA] hover:text-[#1C1B19]"
            >
              Masuk Staf
            </Link>
            <Link
              href={BOOKING_HREF}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#1C1B19] px-4 text-xs font-medium text-[#FAF7F2] shadow-xs transition-all hover:bg-[#2F2D29] active:scale-[0.98] sm:px-5 sm:text-sm"
            >
              <span>Buat Janji</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#DFC180]" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="pb-24 sm:pb-0">
        <section className="relative overflow-hidden border-b border-[#E7DFD3]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#C59D4E]/10 blur-3xl"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:py-24">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DFC180]/60 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#7A5B24]">
                <Star className="h-3.5 w-3.5 fill-[#C59D4E] text-[#C59D4E]" aria-hidden="true" />
                <span>Elegance, Care, and Sincerity · Sukabumi</span>
              </div>

              <h1 className="font-serif text-4xl font-medium leading-[1.12] tracking-tight text-[#1C1B19] sm:text-5xl lg:text-[56px]">
                Perawatan gigi yang hangat, tenang, dan tanpa rasa cemas.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#5A554E] sm:text-lg">
                Rasakan pengalaman klinik gigi butik dengan suasana lounge yang nyaman, estimasi
                biaya transparan sejak awal, serta pemesanan jadwal dokter secara real-time tanpa
                antre panjang.
              </p>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
                <Link
                  href={BOOKING_HREF}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1C1B19] px-7 text-sm font-medium text-[#FAF7F2] shadow-sm transition-all hover:bg-[#2F2D29] active:scale-[0.98]"
                >
                  <CalendarCheck2 className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
                  <span>Jadwalkan Kunjungan</span>
                </Link>
                <Link
                  href={CLINIC_HREF}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-[#D7CCBC] bg-white/70 px-6 text-sm font-medium text-[#1C1B19] transition-colors hover:bg-white"
                >
                  <span>Lihat Layanan &amp; Dokter</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <p className="text-xs text-[#726B62]">
                Konfirmasi instan 24/7 · Free coffee &amp; snack lounge · Kids friendly · Mushola bersih
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[28px] border border-[#2F2D29] bg-[#1C1B19] p-6 text-[#FAF7F2] shadow-xl sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#C59D4E]/20 blur-2xl"
                />
                <div className="relative space-y-6">
                  <div className="flex items-center justify-between gap-3">
                    <RehaniLogo variant="light" />
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#DFC180]/40 bg-[#DFC180]/10 px-2.5 py-1 text-xs font-medium text-[#DFC180]">
                      <Star className="h-3 w-3 fill-[#DFC180]" aria-hidden="true" />
                      4,9 (636)
                    </span>
                  </div>

                  <div className="h-px w-full bg-gradient-to-r from-[#C59D4E]/60 via-[#C59D4E]/20 to-transparent" />

                  <div className="space-y-3">
                    <p className="text-xs font-medium uppercase tracking-[0.16em] text-[#DFC180]">
                      Jadwal Praktik Mingguan
                    </p>
                    <div className="space-y-2 text-sm text-[#E9E3D9] tabular-nums">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#B8B0A4]">Senin – Jumat</span>
                        <span>08.00 – 19.30 WIB</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#B8B0A4]">Sabtu</span>
                        <span>08.00 – 20.00 WIB</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#B8B0A4]">Minggu</span>
                        <span>12.00 – 16.00 WIB</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-xs">
                    <div className="flex items-start gap-2.5 text-xs text-[#DFD8CE]">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#DFC180]" aria-hidden="true" />
                      <span>
                        Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat
                      </span>
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5 text-xs text-[#DFD8CE]">
                      <Phone className="h-4 w-4 shrink-0 text-[#DFC180]" aria-hidden="true" />
                      <a href="tel:081111813052" className="hover:text-white hover:underline">
                        0811-1181-3052
                      </a>
                    </div>
                  </div>

                  <Link
                    href={BOOKING_HREF}
                    className="flex h-11 w-full items-center justify-between rounded-full bg-[#DFC180] px-5 text-sm font-semibold text-[#1C1B19] transition-colors hover:bg-[#E7CE95]"
                  >
                    <span>Cek Slot Tersedia Hari Ini</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-[#E7DFD3] bg-white/70">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-[#E7DFD3] sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {TRUST_METRICS.map((metric) => (
              <div key={metric.label} className="px-4 py-6 sm:px-6 sm:py-8">
                <p className="font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-[#6B655D] sm:text-sm">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="perawatan" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                Perawatan Unggulan
              </p>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                Dirancang lembut dengan estimasi biaya yang jelas sejak awal.
              </h2>
            </div>
            <Link
              href={CLINIC_HREF}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B19] hover:text-[#9B7532]"
            >
              <span>Lihat semua layanan</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {TREATMENTS.map((item) => (
              <article
                key={item.title}
                className={`group flex flex-col justify-between rounded-3xl border border-[#E7DFD3] bg-gradient-to-br ${item.accent} p-6 transition-all duration-200 hover:border-[#C59D4E]/60 hover:shadow-md sm:p-8`}
              >
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="rounded-full border border-[#DFC180]/70 bg-white/80 px-3 py-1 font-medium text-[#7A5B24]">
                      {item.tag}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#6B655D] tabular-nums">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      {item.duration} · <strong className="text-[#1C1B19]">{item.price}</strong>
                    </span>
                  </div>

                  <h3 className="font-serif text-2xl font-medium leading-snug text-[#1C1B19]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#5A554E]">{item.description}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E7DFD3]/80">
                  <Link
                    href={BOOKING_HREF}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B19] transition-colors group-hover:text-[#9B7532]"
                  >
                    <span>Pilih perawatan ini</span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="pengalaman" className="border-y border-[#E7DFD3] bg-[#F3ECE1]/70 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-12 max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                Standar Hospitality Butik
              </p>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                Lebih mirip lounge hangat daripada klinik yang menegangkan.
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {HOSPITALITY_PERKS.map((perk) => {
                const Icon = perk.icon;
                return (
                  <div
                    key={perk.title}
                    className="rounded-2xl border border-[#E7DFD3] bg-white p-6"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FAF7F2] text-[#9B7532] ring-1 ring-[#E7DFD3]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-4 font-serif text-lg font-medium text-[#1C1B19]">
                      {perk.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#5A554E]">
                      {perk.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="mt-14 grid gap-6 border-t border-[#DFD5C5] pt-12 md:grid-cols-3">
              {STEPS.map((step) => (
                <div key={step.number} className="space-y-2">
                  <span className="font-serif text-3xl font-medium text-[#C59D4E]">
                    {step.number}
                  </span>
                  <h3 className="text-base font-semibold text-[#1C1B19]">{step.title}</h3>
                  <p className="text-sm leading-relaxed text-[#5A554E]">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="dokter" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mb-10 max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
              Tim Dokter Kami
            </p>
            <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
              Ditangani oleh dokter yang mendengarkan, bukan sekadar memeriksa.
            </h2>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {DOCTORS.map((doc) => (
              <div
                key={doc.name}
                className="flex flex-col justify-between rounded-3xl border border-[#E7DFD3] bg-white p-6 sm:p-8"
              >
                <div className="space-y-4">
                  <div className="flex items-center gap-4">
                    <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#1C1B19] font-serif text-lg font-medium text-[#DFC180]">
                      {doc.initials}
                    </span>
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-[#9B7532]">
                        {doc.role}
                      </p>
                      <h3 className="font-serif text-2xl font-medium text-[#1C1B19]">
                        {doc.name}
                      </h3>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-[#6B655D]">{doc.focus}</p>
                  <p className="text-sm leading-relaxed text-[#5A554E]">{doc.bio}</p>
                </div>

                <div className="mt-6 pt-4 border-t border-[#EFE8DC]">
                  <Link
                    href={BOOKING_HREF}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B19] hover:text-[#9B7532]"
                  >
                    <span>Lihat jadwal praktik</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="ulasan" className="border-t border-[#E7DFD3] bg-white/70 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                  Cerita Pasien
                </p>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                  Pengalaman nyata dari pasien kami.
                </h2>
              </div>
              <p className="text-sm text-[#6B655D]">4,9 / 5 dari 636 ulasan Google Maps</p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <figure
                  key={item.author}
                  className="flex flex-col justify-between rounded-3xl border border-[#E7DFD3] bg-[#FAF7F2] p-6"
                >
                  <blockquote className="font-serif text-lg leading-relaxed text-[#1C1B19]">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6 border-t border-[#E7DFD3] pt-4">
                    <p className="text-sm font-semibold text-[#1C1B19]">{item.author}</p>
                    <p className="text-xs text-[#726B62]">{item.context}</p>
                  </figcaption>
                </figure>
              ))}
            </div>

            <div className="mt-14 overflow-hidden rounded-[28px] bg-[#1C1B19] px-6 py-10 text-[#FAF7F2] sm:px-12 sm:py-14">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#DFC180]">
                    Rehani Dental Boutique · Kota Sukabumi
                  </p>
                  <h2 className="font-serif text-3xl font-medium leading-tight sm:text-4xl">
                    Siap merasakan perawatan gigi yang lebih tenang hari ini?
                  </h2>
                  <p className="text-sm text-[#CFC8BC]">
                    Pilih jam kunjungan paling nyaman secara real-time — konfirmasi instan tanpa
                    antre manual.
                  </p>
                </div>
                <Link
                  href={BOOKING_HREF}
                  className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[#DFC180] px-7 text-sm font-semibold text-[#1C1B19] transition-colors hover:bg-[#E7CE95]"
                >
                  <span>Jadwalkan Kunjungan</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E7DFD3] bg-[#FAF7F2] py-12">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          <div className="space-y-3">
            <RehaniLogo variant="dark" />
            <p className="text-xs leading-relaxed text-[#6B655D]">
              Elegance, Care, and Sincerity. Klinik gigi butik dengan layanan ramah keluarga dan
              sistem reservasi digital real-time.
            </p>
          </div>

          <div className="space-y-2 text-xs text-[#6B655D]">
            <p className="font-semibold text-[#1C1B19]">Lokasi &amp; Jam Operasional</p>
            <p>Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123</p>
            <p>Senin–Jumat 08.00–19.30 · Sabtu 08.00–20.00 · Minggu 12.00–16.00</p>
            <p>Telepon / WhatsApp: 0811-1181-3052</p>
          </div>

          <div className="space-y-2 text-xs text-[#6B655D]">
            <p className="font-semibold text-[#1C1B19]">Akses Cepat</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Link href={BOOKING_HREF} className="hover:text-[#1C1B19] hover:underline">
                Buat Janji Temu
              </Link>
              <Link href="/portal" className="hover:text-[#1C1B19] hover:underline">
                Portal Pasien
              </Link>
              <Link href="/login" className="hover:text-[#1C1B19] hover:underline">
                Masuk Staf Klinik
              </Link>
              <Link href="/signup" className="hover:text-[#1C1B19] hover:underline">
                Daftarkan Klinik
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7DFD3] bg-[#FAF7F2]/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <Link
          href={BOOKING_HREF}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1C1B19] text-sm font-medium text-[#FAF7F2] shadow-sm"
        >
          <CalendarCheck2 className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
          <span>Jadwalkan Kunjungan Sekarang</span>
        </Link>
      </div>
    </div>
  );
}
