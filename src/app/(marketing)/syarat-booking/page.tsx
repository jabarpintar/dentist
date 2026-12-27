import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";

export const metadata: Metadata = {
  title: "Syarat Booking",
  description: "Ketentuan pemesanan jadwal kunjungan online di Rehani Dental Boutique Sukabumi.",
};

export default function BookingTermsPage() {
  return (
    <div className="min-h-screen bg-[#FAF6EE] text-[#211A13]">
      <header className="sticky top-0 z-30 border-b border-[#E3D7C0] bg-[#FAF6EE]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" aria-label="Beranda Rehani Dental Boutique">
            <RehaniLogo variant="dark" compact />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#C9B896] bg-white px-4 text-xs font-semibold text-[#211A13] transition-colors hover:bg-[#F3ECDD]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-8 px-5 py-12 sm:py-16">
        <div className="space-y-3 border-b border-[#E3D7C0] pb-6">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-[#8A6420]">
            Ketentuan Kunjungan
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Syarat Booking
          </h1>
          <p className="text-sm leading-relaxed text-[#6B5D4C]">
            Ketentuan sederhana agar jadwal kunjungan Anda di Rehani Dental Boutique berjalan nyaman,
            transparan, dan tanpa kejutan biaya.
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            1. Tanpa biaya di muka
          </h2>
          <p>
            Pemesanan jadwal online tidak memungut uang muka atau biaya pendaftaran di awal. Seluruh
            pembayaran dilakukan langsung di klinik setelah pemeriksaan dan tindakan selesai.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            2. Estimasi harga mulai
          </h2>
          <p>
            Harga yang tercantum di situs adalah estimasi <em>harga mulai</em> berdasarkan layanan
            utama. Biaya akhir serta rincian tindakan yang termasuk atau belum termasuk selalu
            dijelaskan dokter setelah pemeriksaan sebelum tindakan dilakukan.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            3. Konfirmasi &amp; batas jadwal aktif
          </h2>
          <p>
            Setelah formulir dikirim, sistem menerbitkan kode booking unik dan tautan konfirmasi
            pribadi. Demi menjaga ketersediaan slot bagi seluruh pasien, setiap nomor WhatsApp
            dibatasi maksimal 3 jadwal aktif mendatang secara bersamaan.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            4. Perubahan, keterlambatan &amp; metode pembayaran
          </h2>
          <p>
            Perubahan atau pembatalan online mengikuti{" "}
            <Link
              href="/kebijakan-pembatalan"
              className="font-semibold text-[#211A13] underline underline-offset-2"
            >
              Kebijakan Reschedule &amp; Pembatalan
            </Link>
            . Untuk konfirmasi metode pembayaran, cicilan, asuransi, BPJS, atau pertanyaan kebijakan
            keterlambatan dan ketidakhadiran (no-show), silakan hubungi admin resmi di{" "}
            <a
              href="https://wa.me/6281111813052"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#211A13] underline underline-offset-2"
            >
              0811-1181-3052
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
