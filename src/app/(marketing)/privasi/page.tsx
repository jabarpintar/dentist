import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";

export const metadata: Metadata = {
  title: "Kebijakan Privasi",
  description:
    "Kebijakan privasi dan pengelolaan data booking pasien Rehani Dental Boutique Sukabumi.",
};

export default function PrivacyPolicyPage() {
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
            Kepercayaan &amp; Privasi
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Kebijakan Privasi
          </h1>
          <p className="text-sm leading-relaxed text-[#6B5D4C]">
            Kami menghormati privasi data pasien sejak formulir booking pertama. Halaman ini
            menjelaskan secara jujur bagaimana data janji temu digunakan di situs Rehani Dental
            Boutique.
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            1. Data yang dikumpulkan saat booking online
          </h2>
          <p>
            Kami hanya meminta data yang diperlukan untuk mengatur janji temu: nama pasien, nomor
            WhatsApp aktif, pilihan layanan, dokter, tanggal dan jam kunjungan, serta keluhan
            singkat bila Anda mengisinya. Kami tidak meminta NIK, foto KTP, atau riwayat medis
            lengkap pada halaman booking publik.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            2. Tujuan penggunaan &amp; persetujuan terpisah
          </h2>
          <ul className="list-disc space-y-1.5 pl-5">
            <li>Mengelola jadwal kunjungan, konfirmasi, reschedule, dan pembatalan Anda.</li>
            <li>
              Mengirimkan pengingat jadwal via WhatsApp hanya jika Anda mencentang kotak persetujuan
              pengingat secara terpisah (opsional).
            </li>
            <li>Data pasien tidak dijual atau dibagikan ke pihak ketiga untuk keperluan pemasaran.</li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            3. Akses, keamanan &amp; pencatatan
          </h2>
          <p>
            Komunikasi situs dienkripsi menggunakan HTTPS. Data pasien dibatasi per klinik dan hanya
            dapat diakses oleh staf yang berwenang sesuai peran tugasnya. Nama, nomor WhatsApp, dan
            keluhan pasien tidak dikirim ke alat analitik pemasaran.
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            4. Masa simpan, hak pasien &amp; percakapan asisten
          </h2>
          <p>
            Anda berhak meminta akses, koreksi, atau penghapusan data janji temu Anda dengan
            menghubungi admin resmi klinik di{" "}
            <a
              href="tel:+6281111813052"
              className="font-semibold text-[#211A13] underline underline-offset-2"
            >
              0811-1181-3052
            </a>
            . Pertanyaan yang diketik pada asisten otomatis “Tanya Rehani” diproses untuk menjawab
            pertanyaan umum di peramban dan tidak menggantikan konsultasi atau rekam medis dokter.
          </p>
          <p className="rounded-2xl border border-dashed border-[#D8C9A8] bg-[#FFFDF8] p-4 text-xs text-[#5C4632]">
            Catatan transparansi: rincian masa simpan data resmi dan kontak penanggung jawab
            perlindungan data klinik akan diperbarui setelah konfirmasi tertulis dari manajemen
            Rehani Dental Boutique.
          </p>
        </section>
      </main>
    </div>
  );
}
