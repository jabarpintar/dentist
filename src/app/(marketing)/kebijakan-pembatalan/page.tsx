import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { RehaniLogo } from "@/components/shared/RehaniLogo";

export const metadata: Metadata = {
  title: "Kebijakan Reschedule & Pembatalan",
  description:
    "Panduan mengubah jadwal atau membatalkan kunjungan di Rehani Dental Boutique Sukabumi.",
};

export default function CancellationPolicyPage() {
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
            Fleksibilitas Jadwal
          </p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">
            Kebijakan Reschedule &amp; Pembatalan
          </h1>
          <p className="text-sm leading-relaxed text-[#6B5D4C]">
            Kami memahami rencana Anda bisa berubah. Berikut cara mengelola jadwal kunjungan yang
            sudah dibuat.
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            1. Reschedule &amp; pembatalan online
          </h2>
          <p>
            Jadwal berstatus <em>Menunggu Konfirmasi</em> atau <em>Terkonfirmasi</em> dapat diubah
            atau dibatalkan secara online melalui tautan konfirmasi Anda atau menu{" "}
            <Link
              href="/portal"
              className="font-semibold text-[#211A13] underline underline-offset-2"
            >
              Jadwal Saya
            </Link>{" "}
            paling lambat <strong>2 jam sebelum jam kunjungan</strong> dimulai (sesuai aturan sistem
            booking saat ini).
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            2. Perubahan mendadak di bawah 2 jam
          </h2>
          <p>
            Jika perubahan terjadi kurang dari 2 jam sebelum jadwal kunjungan, mohon langsung
            menghubungi admin klinik melalui WhatsApp atau telepon{" "}
            <a
              href="https://wa.me/6281111813052"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#211A13] underline underline-offset-2"
            >
              0811-1181-3052
            </a>{" "}
            pada jam layanan (Senin–Jumat 08.00–19.30, Sabtu 08.00–20.00, Minggu 12.00–16.00 WIB).
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-[#4B3F33]">
          <h2 className="font-serif text-xl font-semibold text-[#211A13]">
            3. Kebijakan keterlambatan &amp; tidak hadir (no-show)
          </h2>
          <p className="rounded-2xl border border-dashed border-[#D8C9A8] bg-[#FFFDF8] p-4 text-xs leading-relaxed text-[#5C4632]">
            Catatan transparansi: batas toleransi keterlambatan dan ketentuan ketidakhadiran
            (no-show) final menunggu konfirmasi tertulis manajemen klinik. Mohon informasikan ke
            admin bila Anda diperkirakan tiba terlambat agar tim kami dapat menyesuaikan antrean.
          </p>
        </section>
      </main>
    </div>
  );
}
