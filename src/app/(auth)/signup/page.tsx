import type { Metadata } from "next";
import { SignupForm } from "@/features/auth/components/SignupForm";

export const metadata: Metadata = {
  title: "Daftar Akun Klinik",
  description:
    "Buat workspace klinik gigi Anda di dentist secara gratis. Kelola jadwal dokter, booking online 24/7, dan rekam medis digital.",
  alternates: {
    canonical: "/signup",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function SignupPage() {
  return <SignupForm />;
}
