import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Coffee, Heart, MapPin, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { BoutiqueGallery } from "@/components/shared/BoutiqueGallery";
import { FaqAccordion } from "@/components/shared/FaqAccordion";
import { LocationMapPreview } from "@/components/shared/LocationMapPreview";
import { MobileNavMenu } from "@/components/shared/MobileNavMenu";
import { RehaniLogo } from "@/components/shared/RehaniLogo";
import { RevealOnScroll } from "@/components/shared/RevealOnScroll";
import { BoutiqueBookingExperience } from "@/features/booking/components/BoutiqueBookingExperience";
import { BookingTriggerButton } from "@/features/booking/components/BookingTriggerButton";
import { getPublicClinicCatalog } from "@/features/booking/queries/booking-queries";
import { RehaniConciergeWidget } from "@/features/concierge/components/RehaniConciergeWidget";
import { getRehaniDoctorPortrait } from "@/lib/constants/rehani-doctors";
import { getRehaniServicePresentation } from "@/lib/constants/rehani-services";
import { getPublicClinicBySlug, type PublicClinicProfile } from "@/lib/tenant/resolve-slug";
import { formatCurrencyAmount, getTodayIsoInTimezone } from "@/lib/utils/date";
import { getSiteUrl } from "@/lib/utils/site-url";

export const revalidate = 300;

const CLINIC_SLUG = "rehani-dental-boutique";
const DEFAULT_CLINIC_NAME = "Rehani Dental Boutique";
const DEFAULT_CLINIC_ADDRESS =
  "Jl. Bhayangkara No. 24A, Gunungpuyuh, Kota Sukabumi, Jawa Barat 43123";
const DEFAULT_CLINIC_PHONE = "0811-1181-3052";
const OFFICIAL_MAPS_URL = "https://maps.app.goo.gl/cnibyecztCWs2jS16";

const FALLBACK_CLINIC: PublicClinicProfile = {
  id: "",
  name: DEFAULT_CLINIC_NAME,
  slug: CLINIC_SLUG,
  timezone: "Asia/Jakarta",
  phone: DEFAULT_CLINIC_PHONE,
  email: "hello@rehanidental.id",
  address: DEFAULT_CLINIC_ADDRESS,
  description:
    "Klinik gigi butik di Gunungpuyuh, Kota Sukabumi dengan coffee lounge, estimasi biaya jelas sejak awal, dan booking online tanpa antre manual.",
  logo_path: null,
  slot_interval_minutes: 30,
  min_booking_notice_minutes: 60,
  max_booking_advance_days: 60,
};

const GALLERY_HIGHLIGHTS = [
  {
    src: "/images/rehani/wide-lounge.jpg",
    alt: "Ruang tunggu lounge Rehani Dental Boutique dengan panel kayu dan lantai herringbone",
    eyebrow: "Warm Boutique Lounge",
    title: "Ruang tunggu & coffee lounge",
    description:
      "Complimentary coffee, minuman non-coffee, dan snack sambil menunggu giliran dengan tenang.",
  },
  {
    src: "/images/rehani/arch-hallway.jpg",
    alt: "Arsitektur lengkungan dinding bercahaya hangat di area lounge Rehani Dental Boutique",
    eyebrow: "Serene Architecture",
    title: "Mushola & sandal indoor",
    description:
      "Mushola bersih dengan tempat wudhu serta sandal indoor khusus Rehani demi kenyamanan dan higienitas.",
  },
  {
    src: "/images/rehani/dental-suite.jpg",
    alt: "Ruang perawatan gigi modern Rehani Dental Boutique",
    eyebrow: "Modern Care Suite",
    title: "Ruang perawatan modern",
    description:
      "Kursi dental modern, pencahayaan lembut, dan pendekatan ramah anak untuk kunjungan pertama yang nyaman.",
  },
] as const;

const HOSPITALITY_ITEMS = [
  { icon: Coffee, label: "Coffee lounge & snack" },
  { icon: Heart, label: "Ramah anak (kids friendly)" },
  { icon: Sparkles, label: "Mushola & sandal indoor" },
  { icon: ShieldCheck, label: "Ruang perawatan modern" },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "Tempatnya nyaman banget, kids friendly, perawat dan dokternya ramah semua. Dapat free minuman atau snack juga, tempatnya estetik banget!",
    author: "Nurul Fadillah",
    context: "Ulasan Google Maps",
  },
  {
    quote:
      "Cabut gigi dan pasang behel di sini dengan drg. Rehani. Dokternya ramah dan enak diajak konsultasi. Ruang tunggunya cantik, ada mushola bersih, dapat kopi dan sandal indoor juga.",
    author: "Fitri Yulianty",
    context: "Ulasan Google Maps",
  },
  {
    quote:
      "Staf luar biasa ramah, dokter sangat informatif menjelaskan kondisi gigi. Suasananya hangat seperti lounge, bukan klinik yang menegangkan.",
    author: "Rina Kusuma",
    context: "Ulasan Google Maps",
  },
] as const;

const FAQ_ITEMS = [
  {
    question: "Apakah perlu membayar biaya di muka saat booking online?",
    answer:
      "Tidak perlu. Tidak ada biaya di muka sebelum pemeriksaan — pembayaran dilakukan di klinik setelah pemeriksaan dan tindakan selesai sesuai layanan yang diberikan.",
  },
  {
    question: "Hari Minggu buka jam berapa?",
    answer:
      "Hari Minggu kami buka pukul 12.00–16.00 WIB. Senin–Jumat 08.00–19.30 WIB dan Sabtu 08.00–20.00 WIB.",
  },
  {
    question: "Apakah scaling atau cabut gigi terasa sakit?",
    answer:
      "Tim dokter menggunakan pendekatan lembut, komunikatif, dan bertahap. Setiap langkah dijelaskan terlebih dahulu agar Anda merasa tenang dan minim rasa ngilu atau cemas.",
  },
  {
    question: "Apakah klinik ramah untuk anak-anak (kids friendly)?",
    answer:
      "Sangat ramah anak. Ruang tunggu hangat seperti lounge keluarga dilengkapi coffee lounge, dan dokter terbiasa mendampingi kunjungan pertama anak dengan sabar.",
  },
  {
    question: "Bagaimana cara reschedule atau membatalkan jadwal?",
    answer:
      "Gunakan kode booking dan nomor WhatsApp Anda melalui menu “Jadwal Saya” (tanpa wajib login Gmail) untuk mengubah atau membatalkan jadwal minimal 2 jam sebelum kunjungan. Untuk perubahan mendadak, hubungi admin di 0811-1181-3052.",
  },
  {
    question: "Bagaimana data pribadi saya dilindungi?",
    answer:
      "Data booking hanya digunakan untuk pengelolaan janji temu dan pengingat WhatsApp yang Anda setujui secara terpisah. Data pasien tidak dibagikan ke pihak ketiga untuk pemasaran.",
  },
] as const;

function sanitizePublicDescription(raw: string | null | undefined): string {
  if (!raw) {
    return "Klinik gigi butik di Gunungpuyuh dengan coffee lounge, estimasi biaya yang jelas sejak awal, dan booking online tanpa antre manual.";
  }
  return raw
    .replace(/\bbooking jadwal real-time\b/gi, "booking online")
    .replace(/\breal-time\b/gi, "online")
    .trim();
}

function getDoctorInitials(fullName: string): string {
  const cleaned = fullName.replace(/^drg\.\s*/i, "").trim();
  const [first, second] = cleaned.split(/\s+/).filter(Boolean);
  if (!first) return "DR";
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${second.charAt(0)}`.toUpperCase();
}

function formatRupiahStart(amount: number | null, currency: string): string | null {
  const formatted = formatCurrencyAmount(amount, currency);
  if (!formatted) return null;
  return formatted.replace(/\s+/g, "");
}

export default async function MarketingHomePage() {
  const [liveClinic, catalog] = await Promise.all([
    getPublicClinicBySlug(CLINIC_SLUG),
    getPublicClinicCatalog(CLINIC_SLUG),
  ]);

  const clinic = liveClinic ?? FALLBACK_CLINIC;
  const services = catalog?.services ?? [];
  const doctors = catalog?.doctors ?? [];
  const siteUrl = getSiteUrl();

  const clinicName = clinic.name || DEFAULT_CLINIC_NAME;
  const clinicAddress = clinic.address || DEFAULT_CLINIC_ADDRESS;
  const clinicPhone = clinic.phone || DEFAULT_CLINIC_PHONE;
  const clinicPhoneDigits = clinicPhone.replace(/[^0-9]/g, "").replace(/^0/, "62");
  const clinicPhoneHref = `tel:+${clinicPhoneDigits}`;
  const waUrl = `https://wa.me/${clinicPhoneDigits}`;
  const minDate = getTodayIsoInTimezone(clinic.timezone || "Asia/Jakarta");

  const orderedServices = services
    .map((service, index) => ({
      service,
      presentation: getRehaniServicePresentation(service.name, index),
    }))
    .sort(
      (a, b) =>
        a.presentation.order - b.presentation.order ||
        a.service.name.localeCompare(b.service.name, "id")
    );

  const trustMetrics = [
    { value: "4,9 / 5", label: "Dari 636 ulasan Google Maps" },
    { value: `${doctors.length > 0 ? doctors.length : 5} Dokter`, label: "Tim dokter gigi Rehani" },
    { value: "7 Hari", label: "Buka Senin hingga Minggu" },
    { value: "Bayar di Klinik", label: "Tanpa biaya di muka" },
  ] as const;

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Dentist",
        "@id": `${siteUrl}/#dentist`,
        name: clinicName,
        url: siteUrl,
        image: `${siteUrl}/opengraph-image`,
        description: sanitizePublicDescription(clinic.description),
        telephone: `+${clinicPhoneDigits}`,
        hasMap: OFFICIAL_MAPS_URL,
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
        ...(orderedServices.length > 0
          ? {
              availableService: orderedServices.map(({ service }) => ({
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
    <div className="quiet-grain min-h-screen bg-[#FAF6EE] text-[#211A13] selection:bg-[#A87C2F]/25">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <header className="sticky top-0 z-40 border-b border-[#E3D7C0]/90 bg-[#FAF6EE]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1220px] items-center justify-between gap-4 px-5 py-3.5 sm:px-7 sm:py-4">
          <Link href="/" aria-label="Rehani Dental Boutique Beranda">
            <RehaniLogo variant="dark" compact />
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-6 text-sm font-semibold text-[#5C4632] md:flex"
          >
            <a href="#suasana" className="transition-colors hover:text-[#211A13]">
              Suasana
            </a>
            <a href="#layanan" className="transition-colors hover:text-[#211A13]">
              Layanan
            </a>
            <a href="#dokter" className="transition-colors hover:text-[#211A13]">
              Dokter
            </a>
            <a href="#ulasan" className="transition-colors hover:text-[#211A13]">
              Ulasan
            </a>
            <a href="#faq" className="transition-colors hover:text-[#211A13]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/portal"
              className="hidden min-h-[44px] items-center rounded-full px-3 text-xs font-bold text-[#5C4632] transition-colors hover:bg-[#F3ECDD] hover:text-[#211A13] sm:inline-flex"
            >
              Jadwal Saya
            </Link>
            <Link
              href="/login"
              className="hidden min-h-[44px] items-center rounded-full px-3 text-xs font-semibold text-[#6B5D4C] transition-colors hover:bg-[#F3ECDD] hover:text-[#211A13] lg:inline-flex"
            >
              Masuk Staf
            </Link>
            <a
              href="#booking"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#211A13] px-4 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#8A6420] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2 sm:px-5 sm:text-sm"
            >
              <span>Buat Janji</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[#E9C877]" aria-hidden="true" />
            </a>
            <MobileNavMenu bookingHref="#booking" />
          </div>
        </div>
      </header>

      <main className="relative z-10 pb-24 md:pb-0">
        {/* HERO — Quiet Luxury Editorial */}
        <section className="mx-auto max-w-[1220px] px-5 pb-14 pt-12 sm:px-7 sm:pb-20 sm:pt-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
            <div>
              <p className="mb-5 flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                <span>Klinik Gigi Sukabumi · Elegance, Care, and Sincerity</span>
              </p>

              <h1 className="font-serif text-[38px] font-semibold leading-[1.12] tracking-[-0.015em] text-[#211A13] sm:text-6xl lg:text-[68px]">
                Perawatan gigi yang hangat, tenang, dan{" "}
                <em className="italic text-[#8A6420]">tanpa rasa cemas.</em>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-[1.8] text-[#6B5D4C] sm:text-lg">
                Klinik gigi butik di Gunungpuyuh dengan coffee lounge, estimasi biaya yang jelas
                sejak awal, dan booking online tanpa antre manual.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#D9C9A6] py-4 text-sm font-semibold text-[#211A13]">
                <span>
                  <span className="mr-1.5 tracking-widest text-[#8A6420]" aria-hidden="true">
                    ★★★★★
                  </span>
                  4,9/5 dari 636 ulasan Google Maps
                </span>
                <span className="text-[#5C4632]">Jl. Bhayangkara No. 24A, Sukabumi</span>
              </div>

              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#booking"
                  className="inline-flex min-h-[50px] items-center justify-center rounded-full bg-[#211A13] px-7 text-sm font-bold text-[#FAF6EE] transition-colors hover:bg-[#8A6420] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2"
                >
                  Booking Online
                </a>
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[50px] items-center justify-center rounded-full border border-[#C9B896] bg-transparent px-7 text-sm font-bold text-[#211A13] transition-colors hover:border-[#211A13] hover:bg-[#211A13] hover:text-[#F3ECDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A87C2F] focus-visible:ring-offset-2"
                >
                  WhatsApp Admin
                </a>
              </div>

              <p className="mt-4 text-xs text-[#6B5D4C] sm:text-sm">
                Tanpa biaya di muka — pembayaran dilakukan di klinik setelah pemeriksaan.
              </p>
            </div>

            <div className="grid grid-cols-[1.25fr_1fr] items-stretch gap-3.5 sm:gap-4">
              <div className="relative min-h-[340px] overflow-hidden rounded-t-[200px] rounded-b-3xl bg-[#211A13] sm:min-h-[500px]">
                <Image
                  src="/images/rehani/reception-logo.jpg"
                  alt="Meja resepsionis dan logo bercahaya Rehani Dental Boutique Sukabumi"
                  fill
                  priority
                  sizes="(max-width: 1024px) 55vw, 310px"
                  className="object-cover object-center"
                />
              </div>

              <div className="grid gap-3.5 sm:gap-4">
                <div className="relative min-h-[164px] overflow-hidden rounded-t-[110px] rounded-b-[20px] bg-[#EDE6DA]">
                  <Image
                    src="/images/rehani/lounge-globes.jpg"
                    alt="Lounge hangat dengan lampu globe dan lengkungan bercahaya Rehani Dental Boutique"
                    fill
                    priority
                    sizes="(max-width: 1024px) 40vw, 230px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="relative min-h-[164px] overflow-hidden rounded-t-[110px] rounded-b-[20px] bg-[#EDE6DA]">
                  <Image
                    src="/images/rehani/coffee-lounge.jpg"
                    alt="Sofa lounge dan complimentary coffee Rehani Dental Boutique"
                    fill
                    sizes="(max-width: 1024px) 40vw, 230px"
                    className="object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TRUST STRIP */}
        <section className="border-y border-[#E3D7C0] bg-[#FFFDF8]">
          <div className="mx-auto grid max-w-[1220px] grid-cols-2 lg:grid-cols-4">
            {trustMetrics.map((metric, idx) => (
              <div
                key={metric.label}
                className={`px-5 py-7 sm:px-7 sm:py-9 ${
                  idx > 0 ? "border-[#E3D7C0] lg:border-l" : ""
                } ${idx >= 2 ? "border-t border-[#E3D7C0] lg:border-t-0" : ""} ${
                  idx % 2 === 1 ? "border-l border-[#E3D7C0]" : ""
                }`}
              >
                <p className="font-serif text-3xl font-semibold tracking-tight text-[#211A13] tabular-nums sm:text-[38px]">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-[11px] uppercase tracking-[0.06em] text-[#6B5D4C] sm:text-xs">
                  {metric.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* BOOKING SECTION */}
        <section id="booking" className="scroll-mt-20 py-14 sm:py-24">
          <div className="mx-auto max-w-[1220px] px-5 sm:px-7">
            <div className="mb-8 max-w-2xl space-y-3">
              <p className="flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                <span>Booking Online</span>
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#211A13] sm:text-5xl">
                Pilih jadwal Anda, lihat ringkasannya, baru isi data.
              </h2>
              <p className="text-base leading-[1.75] text-[#6B5D4C]">
                Pilihan layanan, dokter, dan tanggal selalu dipertahankan apa adanya — termasuk opsi
                “Semua dokter” untuk melihat slot tercepat.
              </p>
            </div>

            {catalog ? (
              <BoutiqueBookingExperience clinic={clinic} catalog={catalog} minDate={minDate} />
            ) : (
              <div className="rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-8 text-center">
                <p className="font-serif text-xl text-[#211A13]">
                  Formulir booking sedang dimuat ulang.
                </p>
                <p className="mt-2 text-sm text-[#6B5D4C]">
                  Silakan coba kembali atau hubungi admin WhatsApp di {clinicPhone}.
                </p>
              </div>
            )}

            {/* 3 Contact Channels */}
            <div className="mt-10">
              <h3 className="mb-4 font-serif text-2xl font-medium text-[#211A13]">
                Pilih jalur yang paling pas
              </h3>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="flex flex-col justify-between rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-6 sm:p-7">
                  <div>
                    <p className="mb-3 font-serif text-2xl italic text-[#8A6420]" aria-hidden="true">
                      I.
                    </p>
                    <h4 className="font-serif text-xl font-semibold text-[#211A13]">
                      Booking online
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B5D4C]">
                      Untuk memilih jadwal kunjungan sesuai layanan, dokter, dan jam yang tersedia.
                    </p>
                  </div>
                  <div className="mt-5">
                    <a
                      href="#booking"
                      className="inline-flex min-h-[44px] items-center rounded-full bg-[#211A13] px-5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#8A6420]"
                    >
                      Pilih Slot
                    </a>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-6 sm:p-7">
                  <div>
                    <p className="mb-3 font-serif text-2xl italic text-[#8A6420]" aria-hidden="true">
                      II.
                    </p>
                    <h4 className="font-serif text-xl font-semibold text-[#211A13]">
                      WhatsApp admin
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B5D4C]">
                      Untuk konsultasi estimasi biaya dan kondisi khusus sebelum menentukan jadwal.
                    </p>
                  </div>
                  <div className="mt-5">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center rounded-full bg-[#1E7A4F] px-5 text-xs font-bold text-white transition-colors hover:bg-[#175F3D]"
                    >
                      Chat {clinicPhone}
                    </a>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-6 sm:p-7">
                  <div>
                    <p className="mb-3 font-serif text-2xl italic text-[#8A6420]" aria-hidden="true">
                      III.
                    </p>
                    <h4 className="font-serif text-xl font-semibold text-[#211A13]">
                      Telepon klinik
                    </h4>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B5D4C]">
                      Untuk kebutuhan mendesak pada jam layanan. Di luar jam layanan, pesan WhatsApp
                      dibalas pada jam operasional berikutnya.
                    </p>
                  </div>
                  <div className="mt-5">
                    <a
                      href={clinicPhoneHref}
                      className="inline-flex min-h-[44px] items-center rounded-full border border-[#C9B896] bg-transparent px-5 text-xs font-bold text-[#211A13] transition-colors hover:border-[#211A13] hover:bg-[#211A13] hover:text-[#F3ECDD]"
                    >
                      Telepon Sekarang
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* EXPERIENCE */}
        <section
          id="suasana"
          className="scroll-mt-20 border-y border-[#E3D7C0] bg-[#F3ECDD] py-14 sm:py-24"
        >
          <div className="mx-auto max-w-[1220px] px-5 sm:px-7">
            <RevealOnScroll>
              <div className="mb-10 max-w-2xl space-y-3">
                <p className="flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                  <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                  <span>Suasana Rehani</span>
                </p>
                <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#211A13] sm:text-5xl">
                  Lebih dari sekadar klinik — ruang jeda yang menenangkan.
                </h2>
                <p className="text-base leading-[1.75] text-[#6B5D4C]">
                  Dirancang hangat seperti lounge butik, agar rasa cemas berkurang sejak Anda
                  melangkah masuk.
                </p>
              </div>
            </RevealOnScroll>

            <RevealOnScroll delayMs={80}>
              <BoutiqueGallery items={GALLERY_HIGHLIGHTS} />
            </RevealOnScroll>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 rounded-full border border-[#E3D7C0] bg-[#FFFDF8] px-6 py-4">
              {HOSPITALITY_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 text-xs font-semibold text-[#211A13] sm:text-sm"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#8A6420]" aria-hidden="true" />
                    <span>{item.label}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* SERVICES — Editorial 4:3 Photo Cards */}
        <section id="layanan" className="scroll-mt-20 py-14 sm:py-24">
          <div className="mx-auto max-w-[1220px] px-5 sm:px-7">
            <div className="mb-12 max-w-2xl space-y-3">
              <p className="flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                <span>Layanan &amp; Transparansi Biaya</span>
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#211A13] sm:text-5xl">
                Menu perawatan jelas, <em className="italic text-[#8A6420]">tanpa kejutan biaya.</em>
              </h2>
              <p className="text-base leading-[1.75] text-[#6B5D4C]">
                Harga di bawah adalah estimasi <em>harga mulai</em>. Biaya final serta rincian
                tindakan selalu dijelaskan dokter setelah pemeriksaan, sebelum tindakan dimulai.
              </p>
            </div>

            {orderedServices.length === 0 ? (
              <div className="rounded-3xl border border-[#E3D7C0] bg-[#FFFDF8] p-10 text-center">
                <p className="font-serif text-xl text-[#211A13]">
                  Daftar layanan sedang diperbarui.
                </p>
                <p className="mt-1 text-sm text-[#6B5D4C]">
                  Hubungi admin resmi kami di {clinicPhone} untuk informasi layanan.
                </p>
              </div>
            ) : (
              <div className="grid gap-7 md:grid-cols-2">
                {orderedServices.map(({ service, presentation }, index) => {
                  const price = formatRupiahStart(
                    service.display_price_amount,
                    service.display_price_currency
                  );
                  const isFeatured = index === 0;

                  return (
                    <article
                      key={service.id}
                      className={`group overflow-hidden rounded-[26px] border border-[#E3D7C0] bg-[#FFFDF8] ${
                        isFeatured ? "md:col-span-2 md:grid md:grid-cols-[1.08fr_0.92fr]" : "flex flex-col"
                      }`}
                    >
                      <figure
                        className={`relative overflow-hidden bg-[#F3ECDD] ${
                          isFeatured ? "aspect-[4/3] md:aspect-auto md:min-h-[430px]" : "aspect-[4/3]"
                        }`}
                      >
                        <Image
                          src={presentation.imageSrc}
                          alt={presentation.imageAlt}
                          fill
                          sizes={
                            isFeatured
                              ? "(max-width: 768px) 100vw, 640px"
                              : "(max-width: 768px) 100vw, 560px"
                          }
                          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#211A13]/20 via-transparent to-[#211A13]/45"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute left-6 top-5 font-serif text-2xl italic text-white drop-shadow"
                        >
                          {presentation.editorialNum}
                        </span>
                        <span className="absolute bottom-5 left-6 text-[11px] font-extrabold uppercase tracking-[0.24em] text-[#F3ECDD] drop-shadow">
                          <span
                            className="mb-2 block h-px w-8 bg-[#E9C877]"
                            aria-hidden="true"
                          />
                          {presentation.category}
                        </span>
                      </figure>

                      <div className="flex flex-1 flex-col p-6 sm:p-8">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <h3
                              className={`font-serif font-semibold leading-snug text-[#211A13] ${
                                isFeatured ? "text-2xl sm:text-3xl" : "text-2xl"
                              }`}
                            >
                              {service.name}
                            </h3>
                            <p className="mt-1 text-xs font-semibold text-[#6B5D4C] tabular-nums">
                              Durasi ±{service.duration_minutes} menit
                            </p>
                          </div>
                          {price ? (
                            <div className="shrink-0 text-right">
                              <span className="block text-[11px] text-[#6B5D4C]">mulai</span>
                              <span className="font-serif text-xl font-bold text-[#8A6420] tabular-nums sm:text-2xl">
                                {price}
                              </span>
                            </div>
                          ) : null}
                        </div>

                        {service.description ? (
                          <p className="mt-4 text-sm leading-[1.75] text-[#6B5D4C]">
                            {service.description}
                          </p>
                        ) : null}

                        <div className="mt-5 border-t border-dashed border-[#E3D7C0] pt-3.5 text-xs leading-relaxed text-[#5C4632]">
                          <strong className="mb-0.5 block text-[11px] uppercase tracking-[0.09em] text-[#211A13]">
                            Estimasi transparan
                          </strong>
                          Tanpa biaya di muka. Rincian tindakan yang termasuk, tambahan bila
                          diperlukan, serta estimasi final dijelaskan dokter saat pemeriksaan.
                        </div>

                        <div className="mt-auto pt-6">
                          <BookingTriggerButton
                            serviceId={service.id}
                            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#211A13] px-5 text-xs font-bold text-[#FAF6EE] transition-colors hover:bg-[#8A6420]"
                          >
                            Pilih &amp; Booking
                          </BookingTriggerButton>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            <p className="mt-6 text-xs italic text-[#6B5D4C]">
              Foto pada kartu layanan merupakan ilustrasi suasana perawatan dengan tone krem-emas
              yang disamakan — bukan foto fasilitas atau pasien Rehani Dental Boutique.
            </p>
          </div>
        </section>

        {/* DOCTORS */}
        <section
          id="dokter"
          className="scroll-mt-20 border-y border-[#E3D7C0] bg-[#F3ECDD] py-14 sm:py-24"
        >
          <div className="mx-auto max-w-[1220px] px-5 sm:px-7">
            <div className="mb-11 max-w-2xl space-y-3">
              <p className="flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                <span>Tim Dokter Kami</span>
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#211A13] sm:text-5xl">
                Ditangani dokter yang mendengarkan, bukan sekadar memeriksa.
              </h2>
              <p className="text-base leading-[1.75] text-[#6B5D4C]">
                Pilih dokter favorit Anda, atau pilih opsi “Semua dokter” di formulir booking untuk
                menemukan slot tercepat.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => {
                const portrait = getRehaniDoctorPortrait(doctor.full_name);
                return (
                  <article
                    key={doctor.id}
                    className="flex flex-col overflow-hidden rounded-[26px] border border-[#E3D7C0] bg-[#FFFDF8] p-4 pb-0"
                  >
                    <div className="relative h-[320px] overflow-hidden rounded-t-[150px] rounded-b-[18px] bg-[#EDE6DA]">
                      {portrait ? (
                        <Image
                          src={portrait.src}
                          alt={`Potret ${doctor.full_name} — Rehani Dental Boutique`}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 370px"
                          className={`object-cover ${portrait.objectPosition}`}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#211A13] font-serif text-3xl text-[#E9C877]">
                          {getDoctorInitials(doctor.full_name)}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-1 flex-col px-2.5 pb-6 pt-5">
                      <h3 className="font-serif text-xl font-semibold text-[#211A13]">
                        {doctor.full_name}
                      </h3>
                      {doctor.specialty ? (
                        <p className="mt-1 text-xs font-bold text-[#8A6420]">{doctor.specialty}</p>
                      ) : null}
                      {doctor.bio ? (
                        <p className="mt-2.5 text-sm leading-relaxed text-[#6B5D4C]">
                          {doctor.bio}
                        </p>
                      ) : null}

                      <div className="mt-auto pt-5">
                        <BookingTriggerButton
                          doctorId={doctor.id}
                          className="inline-flex min-h-[44px] items-center rounded-full border border-[#C9B896] bg-transparent px-4 text-xs font-bold text-[#211A13] transition-colors hover:border-[#211A13] hover:bg-[#211A13] hover:text-[#F3ECDD]"
                        >
                          Booking dengan Dokter Ini
                        </BookingTriggerButton>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* TESTIMONIALS — Dark Editorial Section */}
        <section id="ulasan" className="scroll-mt-20 bg-[#1C150F] py-14 text-[#F3ECDD] sm:py-24">
          <div className="mx-auto max-w-[1220px] px-5 sm:px-7">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div className="space-y-3">
                <p className="flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#E9C877]">
                  <span className="h-px w-10 shrink-0 bg-[#E9C877]" aria-hidden="true" />
                  <span>Ulasan Pasien</span>
                </p>
                <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#F3ECDD] sm:text-5xl">
                  4,9 dari 5 — kata 636 ulasan Google Maps.
                </h2>
              </div>

              <a
                href={OFFICIAL_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-[#E9C877] underline decoration-[#E9C877]/60 underline-offset-4 hover:text-white"
              >
                <span>Buka Google Maps</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="mt-11 grid gap-6 md:grid-cols-3">
              {TESTIMONIALS.map((item) => (
                <figure
                  key={item.author}
                  className="flex flex-col justify-between rounded-3xl border border-[#D9C9A6]/30 bg-[#F3ECDD]/[0.045] p-7 sm:p-8"
                >
                  <div>
                    <div className="mb-3 tracking-[0.14em] text-[#E9C877]" aria-label="5 dari 5 bintang">
                      ★★★★★
                    </div>
                    <blockquote className="font-serif text-lg leading-[1.65] text-[#FAF6EE]">
                      “{item.quote}”
                    </blockquote>
                  </div>
                  <figcaption className="mt-6 border-t border-[#D9C9A6]/20 pt-4">
                    <p className="text-sm font-extrabold text-[#FAF6EE]">{item.author}</p>
                    <p className="text-xs text-[#B7A888]">{item.context}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ + DARK LOCATION CARD */}
        <section id="faq" className="scroll-mt-20 py-14 sm:py-24">
          <div className="mx-auto grid max-w-[1220px] items-start gap-10 px-5 sm:px-7 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div>
              <p className="mb-4 flex items-center gap-3.5 text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
                <span className="h-px w-10 shrink-0 bg-[#A87C2F]" aria-hidden="true" />
                <span>Pertanyaan Umum</span>
              </p>
              <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[#211A13] sm:text-4xl">
                Semua yang perlu Anda tahu sebelum berkunjung.
              </h2>

              <div className="mt-7">
                <FaqAccordion items={FAQ_ITEMS} />
              </div>
            </div>

            <aside
              aria-label="Lokasi dan jam operasional"
              className="space-y-6 rounded-[28px] bg-[#211A13] p-7 text-[#F3ECDD] sm:p-9"
            >
              <div>
                <h3 className="font-serif text-2xl font-semibold text-[#FAF6EE]">{clinicName}</h3>
                <p className="mt-2 inline-flex items-start gap-2 text-sm leading-relaxed text-[#D8CBB2]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E9C877]" aria-hidden="true" />
                  <span>{clinicAddress}</span>
                </p>
              </div>

              <table className="w-full border-collapse text-sm">
                <tbody>
                  <tr className="border-b border-[#F3ECDD]/15">
                    <td className="py-2.5 text-[#D8CBB2]">Senin – Jumat</td>
                    <td className="py-2.5 text-right font-bold text-[#FAF6EE] tabular-nums">
                      08.00 – 19.30
                    </td>
                  </tr>
                  <tr className="border-b border-[#F3ECDD]/15">
                    <td className="py-2.5 text-[#D8CBB2]">Sabtu</td>
                    <td className="py-2.5 text-right font-bold text-[#FAF6EE] tabular-nums">
                      08.00 – 20.00
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#D8CBB2]">Minggu</td>
                    <td className="py-2.5 text-right font-bold text-[#FAF6EE] tabular-nums">
                      12.00 – 16.00
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#1E7A4F] px-5 text-xs font-bold text-white transition-colors hover:bg-[#175F3D]"
                >
                  WhatsApp Admin
                </a>
                <a
                  href={clinicPhoneHref}
                  className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-full border border-[#6B5D4C] px-5 text-xs font-bold text-[#F3ECDD] transition-colors hover:border-[#E9C877] hover:text-white"
                >
                  <Phone className="h-3.5 w-3.5 text-[#E9C877]" aria-hidden="true" />
                  <span className="tabular-nums">{clinicPhone}</span>
                </a>
              </div>

              <div className="pt-1 text-[#211A13]">
                <LocationMapPreview
                  clinicName={clinicName}
                  address={clinicAddress}
                  mapsShortUrl={OFFICIAL_MAPS_URL}
                  embedQuery={`${clinicName}, ${clinicAddress}`}
                />
              </div>
            </aside>
          </div>
        </section>
      </main>

      <footer className="relative z-10 bg-[#17120D] pb-28 pt-14 text-[#CBBFA9] md:pb-16">
        <div className="mx-auto grid max-w-[1220px] gap-10 px-5 sm:px-7 md:grid-cols-3">
          <div className="space-y-3">
            <RehaniLogo variant="light" />
            <p className="text-xs leading-relaxed text-[#B7A888]">
              {clinicAddress}
              <br />
              Admin: {clinicPhone} · Sen–Jum 08.00–19.30 · Sab 08.00–20.00 · Min 12.00–16.00 WIB
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-[#F3ECDD]">Informasi &amp; Kebijakan</p>
            <div className="flex flex-col items-start gap-2">
              <Link href="/privasi" className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline">
                Kebijakan Privasi
              </Link>
              <Link
                href="/syarat-booking"
                className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline"
              >
                Syarat Booking
              </Link>
              <Link
                href="/kebijakan-pembatalan"
                className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline"
              >
                Kebijakan Reschedule &amp; Pembatalan
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="font-bold text-[#F3ECDD]">Akses Cepat</p>
            <div className="flex flex-col items-start gap-2">
              <a href="#booking" className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline">
                Booking Online
              </a>
              <Link href="/portal" className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline">
                Jadwal Saya
              </Link>
              <Link href="/login" className="text-[#F3ECDD] hover:text-[#E9C877] hover:underline">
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

      {/* Sticky Mobile Dual CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2.5 border-t border-[#E3D7C0] bg-[#FFFDF8]/97 px-3.5 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden">
        <a
          href="#booking"
          className="flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-[#211A13] text-xs font-bold text-[#FAF6EE]"
        >
          Booking Online
        </a>
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[46px] flex-1 items-center justify-center rounded-full bg-[#1E7A4F] text-xs font-bold text-white"
        >
          WhatsApp
        </a>
      </div>
    </div>
  );
}
