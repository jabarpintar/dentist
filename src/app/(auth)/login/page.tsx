import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { getSafeInternalRedirect } from "@/lib/utils/safe-redirect";

export const metadata: Metadata = {
  title: "Masuk Workspace Klinik",
  description:
    "Masuk ke dashboard klinik gigi dentist untuk mengelola jadwal dokter, booking pasien online, rekam medis odontogram, kasir, dan laporan analitik.",
  alternates: {
    canonical: "/login",
  },
  openGraph: {
    title: "Masuk Workspace Klinik | dentist",
    description:
      "Akses aman ke sistem manajemen jadwal dokter, rekam medis digital, dan booking online klinik gigi Anda.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

interface LoginPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = params.next ? getSafeInternalRedirect(params.next, "/dashboard") : undefined;
  const initialError =
    params.error === "auth_callback_failed"
      ? "Tautan autentikasi tidak valid atau sudah kedaluwarsa. Silakan masuk kembali."
      : undefined;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "Masuk Workspace Klinik | dentist",
    description:
      "Halaman masuk aman untuk admin klinik, dokter gigi, resepsionis, dan pasien di platform dentist.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LoginForm nextPath={nextPath} initialError={initialError} />
    </>
  );
}
