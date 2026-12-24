import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#178a80",
};

export const metadata: Metadata = {
  title: {
    default: "dentist — Platform Booking & Manajemen Klinik Gigi",
    template: "%s | dentist",
  },
  description:
    "Platform SaaS modern untuk klinik gigi: booking pasien online 24/7, jadwal dokter real-time, rekam medis odontogram, kasir digital, dan CRM.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
