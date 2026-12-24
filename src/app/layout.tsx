import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const playfairDisplay = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1C1B19",
};

export const metadata: Metadata = {
  title: {
    default: "Rehani Dental Boutique — Elegance, Care, and Sincerity",
    template: "%s | Rehani Dental Boutique",
  },
  description:
    "Klinik gigi butik modern di Kota Sukabumi dengan rating 4,9 dari 636 ulasan. Booking jadwal dokter gigi secara real-time, transparan, nyaman, dan bebas antre.",
  icons: {
    icon: "/rehani-logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakartaSans.variable} ${playfairDisplay.variable}`}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
