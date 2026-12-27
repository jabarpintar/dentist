import Image from "next/image";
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
import { BoutiqueGallery } from "@/components/shared/BoutiqueGallery";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { LocationMapPreview } from "@/components/shared/LocationMapPreview";
import { MobileNavMenu } from "@/components/shared/MobileNavMenu";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { HeroInlineBookingBar } from "@/features/booking/components/HeroInlineBookingBar";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { RehaniConciergeWidget } from "@/features/concierge/components/RehaniConciergeWidget";
import { getRehaniDoctorPortrait } from "@/lib/constants/rehani-doctors";
import { getPublicClinicBySlug } from "@/lib/tenant/resolve-slug";
import { formatCurrencyAmount } from "@/lib/utils/date";
import { getSiteUrl } from "@/lib/utils/site-url";

export const revalidate = 300;

const CLINIC_SLUG = "rehani-dental-boutique";
const BOOKING_HREF = `/${CLINIC_SLUG}/book`;
const CLINIC_HREF = `/${CLINIC_SLUG}`;
const DEFAULT_CLINIC_NAME = "Rehani Dental Boutique";
const DEFAULT_CLINIC_ADDRESS =
  "Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123";
const DEFAULT_CLINIC_PHONE = "0811-1181-3052";

const GALLERY_HIGHLIGHTS = [
  {
    src: "/images/rehani/wide-lounge.jpg",
    alt: "Ruang tunggu luas Rehani Dental Boutique dengan panel kayu fluted-wood dan lantai herringbone",
    eyebrow: "Warm Boutique Lounge",
    title: "Ruang Tunggu Fluted-Wood & Lantai Herringbone",
    description:
      "Dirancang hangat layaknya lounge hotel butik agar setiap pasien merasa rileks sejak pertama melangkah masuk.",
  },
  {
    src: "/images/rehani/arch-hallway.jpg",
    alt: "Arsitektur lengkungan dinding bercahaya hangat di Rehani Dental Boutique Sukabumi",
    eyebrow: "Serene Architecture",
    title: "Lengkungan Bercahaya, Mushola & Sandal Indoor",
    description:
      "Dilengkapi mushola bersih dengan tempat wudhu serta sandal indoor khusus Rehani demi kenyamanan dan higienitas.",
  },
  {
    src: "/images/rehani/dental-suite.jpg",
    alt: "Ruang perawatan gigi modern dan steril di Rehani Dental Boutique",
    eyebrow: "Modern Sterile Suite",
    title: "Ruang Perawatan Modern, Tenang & Kids Friendly",
    description:
      "Kursi dental modern dengan layar edukasi intraoral, pencahayaan lembut, dan standar sterilisasi instrumen yang ketat.",
  },
] as const;

const HOSPITALITY_ITEMS = [
  { icon: Coffee, label: "Free Coffee, Non-Coffee & Snack" },
  { icon: Heart, label: "Ramah Anak (Kids Friendly)" },
  { icon: Sparkles, label: "Mushola & Sandal Indoor Rehani" },
  { icon: ShieldCheck, label: "Tanpa Antre Manual · Slot Pasti" },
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
    author: "Rina Kusuma",
    context: "Ulasan Terverifikasi Google Maps · 5★",
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "Apakah perlu membayar biaya di muka saat booking online?",
    answer:
      "Tidak perlu. Rehani Dental Boutique tidak pernah memungut biaya di muka sebelum pemeriksaan. Pembayaran dilakukan di klinik setelah pemeriksaan dan tindakan selesai sesuai layanan yang diberikan.",
  },
  {
    question: "Apakah perawatan scaling atau cabut gigi di sini terasa sakit?",
    answer:
      "Tim dokter kami menggunakan pendekatan lembut, komunikatif, dan bertahap. Setiap langkah dijelaskan terlebih dahulu agar Anda merasa tenang dan minim rasa ngilu atau cemas.",
  },
  {
    question: "Apakah klinik ramah untuk anak-anak (kids friendly)?",
    answer:
      "Sangat ramah anak. Ruang tunggu kami hangat seperti lounge keluarga, dilengkapi free minuman/snack, dan dokter kami terbiasa mendampingi kunjungan pertama anak dengan sabar.",
  },
  {
    question: "Metode pembayaran apa saja yang diterima di klinik?",
    answer:
      "Kami menerima pembayaran tunai, transfer/QRIS, kartu debit, dan kartu kredit. Kuitansi digital rapi juga dapat langsung dikirimkan ke WhatsApp Anda.",
  },
  {
    question: "Bagaimana jika saya mendadak perlu mengubah atau membatalkan jadwal?",
    answer:
      "Setelah booking berhasil, Anda mendapatkan tautan konfirmasi pribadi untuk menjadwal ulang (reschedule) atau membatalkan kunjungan secara mandiri kapan saja, atau hubungi admin resmi kami di 0811-1181-3052.",
  },
] as const;

function getDoctorInitials(fullName: string): string {
  const cleaned = fullName.replace(/^drg\.\s*/i, "").trim();
  const [first, second] = cleaned.split(/\s+/).filter(Boolean);
  if (!first) return "DR";
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

export default async function MarketingHomePage() {
  const [clinic, catalog] = await Promise.all([
    getPublicClinicBySlug(CLINIC_SLUG),
    getPublicClinicCatalog(CLINIC_SLUG),
  ]);
  const services = catalog?.services ?? [];
  const doctors = catalog?.doctors ?? [];
  const doctorServices = catalog?.doctor_services ?? [];
  const siteUrl = getSiteUrl();

  const clinicName = clinic?.name ?? DEFAULT_CLINIC_NAME;
  const clinicAddress = clinic?.address ?? DEFAULT_CLINIC_ADDRESS;
  const clinicPhone = clinic?.phone ?? DEFAULT_CLINIC_PHONE;
  const clinicPhoneHref = clinicPhone.replace(/[^0-9+]/g, "");

  const trustMetrics = [
    { value: "4,9 / 5", label: "Dari 636 Ulasan Google Maps" },
    {
      value: `${doctors.length > 0 ? doctors.length : 5} Dokter`,
      label: "Tim Dokter Gigi Berpengalaman",
    },
    { value: "7 Hari", label: "Buka Senin hingga Minggu" },
    { value: "Bayar di Klinik", label: "Tanpa Biaya di Muka" },
  ] as const;

  const founderDoctor =
    doctors.find((doc) => doc.full_name.toLowerCase().includes("rehani")) ?? doctors[0];
  const teamDoctors = doctors.filter((doc) => doc.id !== founderDoctor?.id);

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dentist",
        "@id": `${siteUrl}/#dentist`,
        name: clinicName,
        url: siteUrl,
        image: `${siteUrl}/opengraph-image`,
        description:
          clinic?.description ??
          "Klinik gigi butik modern di Kota Sukabumi dengan suasana lounge hangat, estimasi biaya transparan, dan booking jadwal dokter real-time tanpa antre.",
        telephone: clinicPhone,
        priceRange: "Rp150.000 - Rp3.500.000",
        hasMap: "https://maps.app.goo.gl/cnibyecztCWs2jS16",
        address: {
          "@type": "PostalAddress",
          streetAddress: "Jl. Bhayangkara No. 24A, Gunungpuyuh",
          addressLocality: "Kota Sukabumi",
          addressRegion: "Jawa Barat",
          postalCode: "43123",
          addressCountry: "ID",
        },
        geo: {
          "@type": "GeoCoordinates",
          latitude: -6.9154,
          longitude: 106.9155,
        },
        openingHoursSpecification: [
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            opens: "08:00",
            closes: "19:30",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Saturday",
            opens: "08:00",
            closes: "20:00",
          },
          {
            "@type": "OpeningHoursSpecification",
            dayOfWeek: "Sunday",
            opens: "12:00",
            closes: "16:00",
          },
        ],
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          reviewCount: "636",
          bestRating: "5",
          worstRating: "1",
        },
        ...(services.length > 0
          ? {
              availableService: services.map((service) => ({
                "@type": "MedicalProcedure",
                name: service.name,
                ...(service.description ? { description: service.description } : {}),
              })),
            }
          : {}),
      },
      {
        "@type": "FAQPage",
        "@id": `${siteUrl}/#faq`,
        mainEntity: FAQ_ITEMS.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      },
    ],
  };

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1C1B19] selection:bg-[#C59D4E]/25">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <header className="sticky top-0 z-40 border-b border-[#E7DFD3]/80 bg-[#FAF7F2]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link href="/" aria-label="Rehani Dental Boutique Beranda">
            <RehaniLogo variant="dark" compact />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-7 text-sm font-medium text-[#5A554E] md:flex"
          >
            <a href="#suasana" className="transition-colors hover:text-[#1C1B19]">
              Suasana
            </a>
            <a href="#perawatan" className="transition-colors hover:text-[#1C1B19]">
              Perawatan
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
              Jadwal Saya
            </Link>
            <Link
              href="/login"
              className="hidden rounded-full px-3 py-2 text-xs font-medium text-[#5A554E] transition-colors hover:bg-[#EFE7DA] hover:text-[#1C1B19] md:inline-flex"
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
            <MobileNavMenu bookingHref={BOOKING_HREF} />
          </div>
        </div>
      </header>

      <main className="pb-24 sm:pb-0">
        <section className="relative overflow-hidden border-b border-[#E7DFD3]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#C59D4E]/10 blur-3xl"
          />

          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-12 lg:gap-10 lg:py-20">
            <div className="space-y-6 lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#DFC180]/60 bg-white/85 px-3.5 py-1.5 text-xs font-medium text-[#7A5B24]">
                <Star className="h-3.5 w-3.5 fill-[#C59D4E] text-[#C59D4E]" aria-hidden="true" />
                <span>Elegance, Care, and Sincerity · Kota Sukabumi</span>
              </div>

              <h1 className="font-serif text-4xl font-medium leading-[1.1] tracking-tight text-[#1C1B19] sm:text-5xl lg:text-[56px]">
                Perawatan gigi yang hangat, tenang, dan tanpa rasa cemas.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-[#5A554E] sm:text-lg">
                Nikmati suasana klinik gigi butik dengan coffee lounge nyaman, estimasi biaya
                transparan sejak awal, serta pemesanan jadwal dokter secara real-time tanpa antre
                manual.
              </p>

              <div className="pt-1">
                <HeroInlineBookingBar
                  clinicSlug={CLINIC_SLUG}
                  services={services.map((s) => ({
                    id: s.id,
                    name: s.name,
                    duration_minutes: s.duration_minutes,
                  }))}
                  doctors={doctors.map((d) => ({
                    id: d.id,
                    full_name: d.full_name,
                  }))}
                  doctorServices={doctorServices}
                />
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#6B655D]">
                <span className="inline-flex items-center gap-1 font-medium text-[#1C1B19]">
                  <Star className="h-3.5 w-3.5 fill-[#C59D4E] text-[#C59D4E]" aria-hidden="true" />
                  4,9 / 5 (636 ulasan)
                </span>
                <span>·</span>
                <span>Tanpa biaya di muka — bayar setelah pemeriksaan</span>
                <span>·</span>
                <a
                  href={`tel:${clinicPhoneHref}`}
                  className="inline-flex items-center gap-1 font-medium text-[#1C1B19] hover:text-[#9B7532] hover:underline"
                >
                  <Phone className="h-3 w-3 text-[#9B7532]" aria-hidden="true" />
                  Darurat: {clinicPhone}
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="grid grid-cols-12 items-end gap-3 sm:gap-4">
                <div className="col-span-7 space-y-2">
                  <div className="relative aspect-[3/4] overflow-hidden rounded-t-[140px] rounded-b-3xl border border-[#DFD5C5] bg-[#1C1B19] shadow-lg">
                    <Image
                      src="/images/rehani/reception-logo.jpg"
                      alt="Meja resepsionis dan logo bercahaya Rehani Dental Boutique Sukabumi"
                      fill
                      priority
                      sizes="(max-width: 1024px) 55vw, 280px"
                      className="object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                    />
                  </div>
                </div>

                <div className="col-span-5 space-y-3 sm:space-y-4">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-[#DFD5C5] bg-[#EDE6DA] shadow-md">
                    <Image
                      src="/images/rehani/lounge-globes.jpg"
                      alt="Suasana lounge hangat dengan lampu globe kuningan dan lengkungan LED Rehani Dental Boutique"
                      fill
                      priority
                      sizes="(max-width: 1024px) 40vw, 200px"
                      className="object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                    />
                  </div>
                  <div className="relative aspect-square overflow-hidden rounded-3xl border border-[#DFD5C5] bg-[#EDE6DA] shadow-md">
                    <Image
                      src="/images/rehani/coffee-lounge.jpg"
                      alt="Complimentary coffee dan sofa lounge berlogo Rehani Dental Boutique"
                      fill
                      sizes="(max-width: 1024px) 40vw, 200px"
                      className="object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-[#E7DFD3] bg-white/75">
          <div className="mx-auto grid max-w-6xl grid-cols-2 divide-y divide-[#E7DFD3] sm:divide-x sm:divide-y-0 lg:grid-cols-4">
            {trustMetrics.map((metric) => (
              <div key={metric.label} className="px-4 py-6 sm:px-6 sm:py-7">
                <p className="font-serif text-2xl font-medium text-[#1C1B19] tabular-nums sm:text-3xl">
                  {metric.value}
                </p>
                <p className="mt-1 text-xs text-[#6B655D] sm:text-sm">{metric.label}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="suasana" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <RevealOnScroll>
            <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                  Suasana Rehani Dental Boutique
                </p>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                  Lebih dari sekadar klinik—sebuah ruang jeda yang menenangkan.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-relaxed text-[#6B655D]">
                Klik foto untuk melihat detail suasana ruang tunggu, lengkungan hangat, dan ruang
                perawatan steril kami.
              </p>
            </div>
          </RevealOnScroll>

          <RevealOnScroll delayMs={90}>
            <BoutiqueGallery items={GALLERY_HIGHLIGHTS} />
          </RevealOnScroll>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E7DFD3] bg-white px-5 py-4">
            {HOSPITALITY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <span
                  key={item.label}
                  className="inline-flex items-center gap-2 text-xs font-medium text-[#3D3A35] sm:text-sm"
                >
                  <Icon className="h-4 w-4 shrink-0 text-[#9B7532]" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
              );
            })}
          </div>
        </section>

        <section id="perawatan" className="border-y border-[#E7DFD3] bg-[#F3ECE1]/70 py-16 sm:py-24">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-4">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                Perawatan &amp; Transparansi Biaya
              </p>
              <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                Menu perawatan jelas, tanpa kejutan biaya.
              </h2>
              <p className="text-sm leading-relaxed text-[#5A554E]">
                Pilih layanan di samping untuk langsung melihat ketersediaan jam dokter hari ini
                maupun minggu depan secara real-time.
              </p>
              <div className="pt-2">
                <Link
                  href={BOOKING_HREF}
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1C1B19] px-6 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
                >
                  <span>Pesan Slot Sekarang</span>
                  <ArrowRight className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="divide-y divide-[#DFD5C5] border-y border-[#DFD5C5] lg:col-span-8">
              {services.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="font-serif text-lg text-[#1C1B19]">
                    Daftar layanan sedang diperbarui.
                  </p>
                  <p className="mt-1 text-sm text-[#5A554E]">
                    Silakan lanjut ke halaman booking atau hubungi admin kami di 0811-1181-3052.
                  </p>
                </div>
              ) : (
                services.map((service) => {
                  const priceLabel = formatCurrencyAmount(
                    service.display_price_amount,
                    service.display_price_currency
                  );
                  return (
                    <div
                      key={service.id}
                      className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center sm:gap-6"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-serif text-xl font-medium text-[#1C1B19]">
                            {service.name}
                          </h3>
                          <span className="inline-flex items-center gap-1 text-xs text-[#726B62] tabular-nums">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {service.duration_minutes} mnt
                          </span>
                        </div>
                        {service.description ? (
                          <p className="text-sm leading-relaxed text-[#5A554E]">
                            {service.description}
                          </p>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center justify-between gap-4 sm:justify-end">
                        {priceLabel ? (
                          <span className="text-sm font-semibold text-[#1C1B19] tabular-nums">
                            {priceLabel}
                          </span>
                        ) : null}
                        <Link
                          href={`${BOOKING_HREF}?service=${service.id}`}
                          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#D4C7B4] bg-white px-4 text-xs font-medium text-[#1C1B19] transition-colors hover:border-[#1C1B19] hover:bg-[#1C1B19] hover:text-[#FAF7F2]"
                        >
                          <span>Pilih Jam</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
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

          {founderDoctor ? (() => {
            const founderPortrait = getRehaniDoctorPortrait(founderDoctor.full_name);
            return (
              <div className="mb-8 grid overflow-hidden rounded-3xl border border-[#E7DFD3] bg-white shadow-xs lg:grid-cols-12">
                <div className="relative aspect-[4/5] bg-[#EDE6DA] lg:col-span-5 lg:aspect-auto lg:min-h-[420px]">
                  {founderPortrait ? (
                    <Image
                      src={founderPortrait.src}
                      alt={`Potret ${founderDoctor.full_name} — Founder Rehani Dental Boutique`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 460px"
                      className={`object-cover ${founderPortrait.objectPosition}`}
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#1C1B19] font-serif text-4xl text-[#DFC180]">
                      {getDoctorInitials(founderDoctor.full_name)}
                    </div>
                  )}
                </div>

                <div className="flex flex-col justify-between gap-6 p-6 sm:p-10 lg:col-span-7">
                  <div className="space-y-4">
                    <span className="inline-flex items-center rounded-full border border-[#DFC180]/70 bg-[#FAF7F2] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9B7532]">
                      Founder &amp; Lead Dentist
                    </span>
                    <div>
                      <h3 className="font-serif text-3xl font-medium text-[#1C1B19] sm:text-4xl">
                        {founderDoctor.full_name}
                      </h3>
                      {founderDoctor.specialty ? (
                        <p className="mt-1 text-sm font-medium text-[#726B62]">
                          {founderDoctor.specialty}
                        </p>
                      ) : null}
                    </div>
                    {founderDoctor.bio ? (
                      <p className="max-w-xl text-sm leading-relaxed text-[#5A554E] sm:text-base">
                        {founderDoctor.bio}
                      </p>
                    ) : null}
                    <blockquote className="border-l-2 border-[#C59D4E] pl-4 font-serif text-base italic text-[#3D3A35]">
                      “Elegance, Care, and Sincerity — setiap pasien berhak mendapatkan penjelasan
                      yang tenang dan perawatan gigi tanpa rasa takut.”
                    </blockquote>
                  </div>

                  <div>
                    <Link
                      href={`${BOOKING_HREF}?doctor=${founderDoctor.id}`}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1C1B19] px-6 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#2F2D29]"
                    >
                      <span>Lihat Jadwal {founderDoctor.full_name}</span>
                      <ArrowRight className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })() : null}

          {teamDoctors.length > 0 ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {teamDoctors.map((doc) => {
                const portrait = getRehaniDoctorPortrait(doc.full_name);
                return (
                  <article
                    key={doc.id}
                    className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E7DFD3] bg-white transition-all duration-200 hover:border-[#C59D4E]/60 hover:shadow-md"
                  >
                    <div>
                      <div className="relative aspect-[4/5] overflow-hidden bg-[#EDE6DA]">
                        {portrait ? (
                          <Image
                            src={portrait.src}
                            alt={`Potret ${doc.full_name} — Rehani Dental Boutique`}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 270px"
                            className={`object-cover transition-transform duration-500 group-hover:scale-[1.03] ${portrait.objectPosition}`}
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#FAF7F2] font-serif text-2xl text-[#9B7532]">
                            {getDoctorInitials(doc.full_name)}
                          </div>
                        )}
                      </div>
                      <div className="space-y-1.5 p-5 pb-3">
                        <h3 className="font-serif text-xl font-medium leading-snug text-[#1C1B19]">
                          {doc.full_name}
                        </h3>
                        {doc.specialty ? (
                          <p className="text-xs font-medium text-[#9B7532]">{doc.specialty}</p>
                        ) : null}
                        {doc.bio ? (
                          <p className="line-clamp-3 pt-1 text-xs leading-relaxed text-[#5A554E]">
                            {doc.bio}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2">
                      <Link
                        href={`${BOOKING_HREF}?doctor=${doc.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1C1B19] transition-colors group-hover:text-[#9B7532]"
                      >
                        <span>Pilih jadwal dokter</span>
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DFC180]/60 bg-[#FFFDF8] px-5 py-4 text-xs text-[#5A554E]">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#9B7532]" aria-hidden="true" />
              <span>
                <strong className="text-[#1C1B19]">Jaminan Keamanan Pasien:</strong> Rehani Dental
                Boutique tidak memungut biaya di muka sebelum pemeriksaan. Pembayaran dilakukan di
                klinik setelah pemeriksaan &amp; tindakan selesai.
              </span>
            </div>
            <span className="font-medium text-[#1C1B19] tabular-nums">
              Admin Resmi: {clinicPhone}
            </span>
          </div>
        </section>

        <section id="ulasan" className="border-t border-[#E7DFD3] bg-white/75 py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                  Cerita Pasien
                </p>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19] sm:text-4xl">
                  Dipercaya oleh 636+ pasien di Kota Sukabumi.
                </h2>
              </div>
              <a
                href="https://maps.app.goo.gl/cnibyecztCWs2jS16"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1C1B19] underline decoration-[#C59D4E] underline-offset-4 transition-colors hover:text-[#9B7532]"
              >
                <span>Lihat 636 Ulasan di Google Maps</span>
                <ArrowUpRight className="h-4 w-4 text-[#9B7532]" aria-hidden="true" />
              </a>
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

            <RevealOnScroll delayMs={100}>
              <div className="mt-16 grid gap-10 border-t border-[#E7DFD3] pt-16 lg:grid-cols-12">
                <div className="space-y-4 lg:col-span-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9B7532]">
                    Pertanyaan Umum &amp; Lokasi
                  </p>
                  <h2 className="font-serif text-3xl font-medium tracking-tight text-[#1C1B19]">
                    Semua hal yang perlu Anda tahu sebelum berkunjung.
                  </h2>
                  <p className="text-sm leading-relaxed text-[#5A554E]">
                    Masih ada pertanyaan khusus seputar perawatan atau kondisi gigi Anda? Gunakan
                    asisten <strong>Tanya Rehani 24/7</strong> di pojok kanan bawah atau langsung
                    kunjungi klinik kami di Gunungpuyuh, Sukabumi.
                  </p>
                  <div className="pt-1">
                    <LocationMapPreview
                      clinicName={clinicName}
                      address={clinicAddress}
                      mapsShortUrl="https://maps.app.goo.gl/cnibyecztCWs2jS16"
                      embedQuery={`${clinicName}, ${clinicAddress}`}
                    />
                  </div>
                </div>
                <div className="lg:col-span-7">
                  <FaqAccordion items={FAQ_ITEMS} />
                </div>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={120}>
              <div className="mt-14 overflow-hidden rounded-[28px] bg-[#1C1B19] px-6 py-10 text-[#FAF7F2] sm:px-12 sm:py-14">
              <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-medium uppercase tracking-[0.18em] text-[#DFC180]">
                    Rehani Dental Boutique · Jl. Bhayangkara No. 24A, Sukabumi
                  </p>
                  <h2 className="font-serif text-3xl font-medium leading-tight sm:text-4xl">
                    Pesan slot kunjungan Anda secara real-time, tanpa antre manual.
                  </h2>
                  <p className="text-sm text-[#CFC8BC]">
                    Buka setiap hari Senin–Minggu. Pilih layanan dan dokter pilihan Anda dalam
                    hitungan detik.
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
            </RevealOnScroll>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E7DFD3] bg-[#1C1B19] py-12 text-[#CFC8BC]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 md:grid-cols-3">
          <div className="space-y-3">
            <RehaniLogo variant="light" />
            <p className="text-xs leading-relaxed text-[#A8A095]">
              Elegance, Care, and Sincerity. Klinik gigi butik dengan pengalaman hospitality hangat
              dan reservasi jadwal real-time di Kota Sukabumi.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#FAF7F2]">Lokasi &amp; Jam Operasional</p>
            <p className="inline-flex items-start gap-1.5">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DFC180]" aria-hidden="true" />
              <span>{clinicAddress}</span>
            </p>
            <p>Senin–Jumat 08.00–19.30 · Sabtu 08.00–20.00 · Minggu 12.00–16.00</p>
            <p>Telepon / WhatsApp Resmi: {clinicPhone}</p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-semibold text-[#FAF7F2]">Akses Cepat</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2">
              <Link href={BOOKING_HREF} className="hover:text-white hover:underline">
                Buat Janji Temu
              </Link>
              <Link href={CLINIC_HREF} className="hover:text-white hover:underline">
                Katalog Layanan
              </Link>
              <Link href="/portal" className="hover:text-white hover:underline">
                Jadwal Saya
              </Link>
              <Link href="/login" className="hover:text-white hover:underline">
                Masuk Staf Klinik
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <RehaniConciergeWidget
        clinicName={clinicName}
        clinicSlug={CLINIC_SLUG}
        clinicAddress={clinicAddress}
        whatsappPhone={clinicPhone}
        services={services}
        doctors={doctors}
      />

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E7DFD3] bg-[#FAF7F2]/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <Link
          href={BOOKING_HREF}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#1C1B19] text-sm font-medium text-[#FAF7F2] shadow-sm"
        >
          <CalendarCheck2 className="h-4 w-4 text-[#DFC180]" aria-hidden="true" />
          <span>Cek Slot Real-Time Sekarang</span>
        </Link>
      </div>
    </div>
  );
}
