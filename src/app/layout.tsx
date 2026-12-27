import type { Metadata, Viewport } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { getSiteUrl } from "@/lib/utils/site-url";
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

const siteUrl = getSiteUrl();
const defaultTitle = "Rehani Dental Boutique — Elegance, Care, and Sincerity";
const defaultDescription =
  "Klinik gigi butik modern di Kota Sukabumi dengan rating 4,9 dari 636 ulasan. Booking jadwal dokter gigi secara real-time, transparan, nyaman, dan bebas antre.";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1C1B19",
};

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | Rehani Dental Boutique",
  },
  description: defaultDescription,
  keywords: [
    "Rehani Dental Boutique",
    "dokter gigi Sukabumi",
    "klinik gigi Sukabumi",
    "klinik gigi Gunungpuyuh",
    "scaling gigi Sukabumi",
    "pasang behel Sukabumi",
    "booking dokter gigi online",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: "/",
    siteName: "Rehani Dental Boutique",
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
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
